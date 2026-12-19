<script lang="ts">
  import { Portal, type PortalProps } from 'bits-ui';
  import { cn } from '../../utils.js';
  import { hasComponentConfig, resolvePopupContainer, useComponentConfig } from '../component-config.js';
  import { resolvePopupAnchor, type PopupAnchorKind } from './popup-anchor.js';
  import {
    buildWatermarkInheritCssVars,
    getWatermarkContext,
    setWatermarkContext,
  } from '../watermark-context.js';

  let {
    to,
    anchor = null,
    kind,
    children,
    ...restProps
  }: PortalProps & {
    /** 调用方已知的触发器或定位锚点。优先传给 getPopupContainer。 */
    anchor?: HTMLElement | null;
    /** 用来把打开的触发器配到这一层浮层，避免串到别的弹层。 */
    kind?: PopupAnchorKind;
  } = $props();

  const hasConfig = hasComponentConfig();
  const config = useComponentConfig();
  const watermarkGetter = getWatermarkContext();
  if (watermarkGetter) {
    setWatermarkContext(watermarkGetter);
  }
  const watermarkStyle = $derived(buildWatermarkInheritCssVars(watermarkGetter?.()));
  const watermarkInherit = $derived(Boolean(watermarkGetter?.()?.inherit));
  const shouldWrapScope = $derived(hasConfig || watermarkInherit);
  const scopeStyle = $derived(
    [hasConfig ? config.inlineCssOverrides : undefined, watermarkInherit ? watermarkStyle : undefined]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join('; ') || undefined,
  );
  // 留在源码树中的标记。触发器尚未绑定时，用它做 closest() 的回退节点。
  let marker = $state<HTMLElement | null>(null);
  const popupNode = $derived(resolvePopupAnchor(anchor, marker, kind));
  const portalReady = $derived(typeof document !== 'undefined' && (to !== undefined || popupNode !== undefined));
  const target = $derived.by(() => {
    if (to !== undefined) return to;
    if (!portalReady) return undefined;
    return resolvePopupContainer(config.getPopupContainer, popupNode);
  });
</script>

{#snippet portalContent()}
  {#if shouldWrapScope}
    <div
      class={cn(
        'svadmin-popup-scope svadmin-theme contents',
        hasConfig && config.resolvedScheme === 'dark' && 'dark',
      )}
      data-watermark-inherit={watermarkInherit ? 'true' : undefined}
      dir={hasConfig ? config.direction : undefined}
      lang={hasConfig ? config.locale : undefined}
      data-color-scheme={hasConfig ? config.resolvedScheme : undefined}
      data-theme={hasConfig ? (config.colorPreset || undefined) : undefined}
      data-theme-mode={hasConfig ? config.resolvedScheme : undefined}
      data-svadmin-density={hasConfig ? config.density : undefined}
      data-motion={hasConfig && config.motion === false ? 'reduced' : undefined}
      data-component-size={hasConfig ? config.componentSize : undefined}
      data-size={hasConfig ? config.size : undefined}
      data-control-variant={hasConfig ? config.variant : undefined}
      style={scopeStyle}
    >
      {@render children?.()}
    </div>
  {:else}
    {@render children?.()}
  {/if}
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
