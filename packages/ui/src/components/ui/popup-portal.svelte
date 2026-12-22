<script lang="ts">
  import { untrack } from 'svelte';
  import { Portal, type PortalProps } from 'bits-ui';
  import { cn } from '../../utils.js';
  import { provideStackedOverlayZIndex, type OverlayLayerKind } from '../../z-index-context.js';
  import { hasComponentConfig, resolvePopupContainer, useComponentConfig } from '../component-config.js';
  import { resolvePopupAnchor, type PopupAnchorKind } from './popup-anchor.js';
  import {
    buildWatermarkInheritCssVars,
    getWatermarkContext,
    setWatermarkContext,
  } from '../watermark-context.js';

  interface InheritedDomThemeScope {
    readonly scheme?: 'light' | 'dark';
    readonly theme?: string;
    readonly density?: string;
    readonly scopedCustomVars?: string;
  }

  function extractScopedInlineCssVariables(origin: HTMLElement): string | undefined {
    const vars = new Map<string, string>();
    let cur: HTMLElement | null = origin;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const inlineStyle = cur.getAttribute('style');
      if (inlineStyle && inlineStyle.includes('--')) {
        for (const decl of inlineStyle.split(';')) {
          const colonIdx = decl.indexOf(':');
          if (colonIdx <= 0) continue;
          const prop = decl.slice(0, colonIdx).trim();
          const val = decl.slice(colonIdx + 1).trim();
          if (prop.startsWith('--') && val && !vars.has(prop)) {
            vars.set(prop, val);
          }
        }
      }
      cur = cur.parentElement;
    }
    if (vars.size === 0) return undefined;
    return [...vars.entries()].map(([k, v]) => `${k}:${v}`).join(';');
  }

  function closestLocalScope(origin: HTMLElement, selector: string): HTMLElement | null {
    const match = origin.closest<HTMLElement>(selector);
    if (!match) return null;
    const doc = origin.ownerDocument;
    if (match === doc?.documentElement || match === doc?.body) return null;
    return match;
  }

  function detectDomSubtreeThemeScope(origin: HTMLElement | null | undefined): InheritedDomThemeScope {
    if (!origin || typeof Element === 'undefined') return {};
    const schemeHost = closestLocalScope(origin, '[data-color-scheme], .dark, .svadmin-theme-dark');
    let scheme: 'light' | 'dark' | undefined;
    if (schemeHost) {
      const explicit = schemeHost.getAttribute('data-color-scheme');
      if (explicit === 'dark' || explicit === 'light') {
        scheme = explicit;
      } else if (
        schemeHost.classList.contains('dark') ||
        schemeHost.classList.contains('svadmin-theme-dark')
      ) {
        scheme = 'dark';
      }
    }
    const theme = closestLocalScope(origin, '[data-theme]')?.getAttribute('data-theme') ?? undefined;
    const density =
      closestLocalScope(origin, '[data-svadmin-density]')?.getAttribute('data-svadmin-density') ?? undefined;
    const scopedCustomVars = extractScopedInlineCssVariables(origin);
    return {
      ...(scheme ? { scheme } : {}),
      ...(theme ? { theme } : {}),
      ...(density ? { density } : {}),
      ...(scopedCustomVars ? { scopedCustomVars } : {}),
    };
  }

  function mapAnchorKindToLayerKind(kind?: string): OverlayLayerKind {
    if (kind === 'dialog') return 'modal';
    if (kind === 'sheet') return 'drawer';
    if (kind === 'tooltip') return 'tooltip';
    if (kind === 'dropdown-menu' || kind === 'context-menu') return 'dropdown';
    return 'popover';
  }

  let {
    to,
    anchor = null,
    kind,
    zIndex: explicitZIndex,
    children,
    ...restProps
  }: PortalProps & {
    /** 调用方已知的触发器或定位锚点。优先传给 getPopupContainer。 */
    anchor?: HTMLElement | null;
    /** 用来把打开的触发器配到这一层浮层，避免串到别的弹层。 */
    kind?: PopupAnchorKind;
    /** 显式覆盖当前浮层的层级基数。 */
    zIndex?: number | undefined;
  } = $props();

  const hasConfig = hasComponentConfig();
  const config = useComponentConfig();
  const resolveStackedZIndex = provideStackedOverlayZIndex({
    getExplicitZIndex: () => explicitZIndex,
    getConfigBaseZIndex: () => (hasConfig && Number.isFinite(config.zIndex) ? config.zIndex : undefined),
    kind: untrack(() => mapAnchorKindToLayerKind(kind)),
  });
  const stackedZIndex = $derived(resolveStackedZIndex());

  const watermarkGetter = getWatermarkContext();
  if (watermarkGetter) {
    setWatermarkContext(watermarkGetter);
  }
  const watermarkStyle = $derived(buildWatermarkInheritCssVars(watermarkGetter?.()));
  const watermarkInherit = $derived(Boolean(watermarkGetter?.()?.inherit));
  let marker = $state<HTMLElement | null>(null);
  const popupNode = $derived(resolvePopupAnchor(anchor, marker, kind));
  const domInherited = $derived(detectDomSubtreeThemeScope(popupNode ?? anchor ?? marker));
  const effectiveScheme = $derived<'light' | 'dark' | undefined>(
    domInherited.scheme ?? (hasConfig ? config.resolvedScheme : undefined),
  );
  const effectiveTheme = $derived<string | undefined>(
    domInherited.theme ?? (hasConfig ? config.colorPreset || undefined : undefined),
  );
  const effectiveDensity = $derived<string | undefined>(
    domInherited.density ?? (hasConfig ? config.density : undefined),
  );
  const scopeStyle = $derived(
    [
      `--svadmin-z-index-popup:${stackedZIndex};--svadmin-z-index-modal:${stackedZIndex}`,
      domInherited.scopedCustomVars,
      hasConfig ? config.inlineCssOverrides : undefined,
      watermarkInherit ? watermarkStyle : undefined,
    ]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join('; ') || undefined,
  );
  const portalReady = $derived(typeof document !== 'undefined' && (to !== undefined || popupNode !== undefined));
  const target = $derived.by(() => {
    if (to !== undefined) return to;
    if (!portalReady) return undefined;
    return resolvePopupContainer(config.getPopupContainer, popupNode);
  });
</script>

{#snippet portalContent()}
  <div
    class={cn(
      'svadmin-popup-scope svadmin-theme contents',
      effectiveScheme === 'dark' && 'dark',
    )}
    data-svadmin-z-index={stackedZIndex}
    data-watermark-inherit={watermarkInherit ? 'true' : undefined}
    dir={hasConfig ? config.direction : undefined}
    lang={hasConfig ? config.locale : undefined}
    data-color-scheme={effectiveScheme}
    data-theme={effectiveTheme}
    data-theme-mode={effectiveScheme}
    data-svadmin-density={effectiveDensity}
    data-motion={hasConfig && config.motion === false ? 'reduced' : undefined}
    data-component-size={hasConfig ? config.componentSize : undefined}
    data-size={hasConfig ? config.size : undefined}
    data-control-variant={hasConfig ? config.variant : undefined}
    style={scopeStyle}
  >
    {@render children?.()}
  </div>
{/snippet}

<span bind:this={marker} class="svadmin-popup-anchor" data-svadmin-popup-anchor={kind ?? ''} aria-hidden="true"></span>
{#if portalReady}
  {#if target}
    <Portal to={target} {...restProps}>
      {@render portalContent()}
    </Portal>
  {:else}
    <Portal {...restProps}>
      {@render portalContent()}
    </Portal>
  {/if}
{/if}

<style>
  .svadmin-popup-anchor { display: contents; }
</style>
