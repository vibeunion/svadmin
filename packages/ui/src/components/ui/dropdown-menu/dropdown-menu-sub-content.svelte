<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import PopupPortal from '../popup-portal.svelte';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from '../../component-config.js';
  import { buildWatermarkOverlayStyle, getWatermarkContext } from '../../watermark-context.js';
  import { cn } from '../../../utils.js';

  let {
    portal = false,
    class: className = '',
    children,
  }: {
    portal?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();

  const sub = getContext<{
    open: boolean;
    setOpen: (next: boolean) => void;
    cancelClose?: () => void;
    scheduleClose?: () => void;
    getSubElement?: () => HTMLElement | null;
    setSubContent?: (el: HTMLElement | null) => void;
  } | undefined>('svadmin-dropdown-sub');
  const setRootOpen = getContext<((next: boolean) => void) | undefined>('svadmin-dropdown-set-open');
  const subNodesCtx = getContext<{ register: (node: HTMLElement) => () => void } | undefined>('svadmin-dropdown-sub-nodes');
  const getTriggerMode = getContext<(() => 'click' | 'hover' | 'contextMenu') | undefined>('svadmin-dropdown-trigger-mode');
  const hoverCtrl = getContext<{ cancelClose: () => void; scheduleClose: () => void } | undefined>('svadmin-dropdown-hover');
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const watermarkGetter = getWatermarkContext();
  const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));

  let subMenuEl = $state<HTMLDivElement | null>(null);
  let flipLeft = $state(false);
  const parentSubEl = $derived(sub?.getSubElement?.() ?? null);

  function getDirectItems(container: HTMLElement): HTMLElement[] {
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]:not([disabled]), [data-slot="dropdown-menu-item"]:not([disabled]), [data-slot="dropdown-menu-sub-trigger"]:not([disabled])',
      ),
    ).filter((el) => el.closest('[role="menu"]') === container);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!subMenuEl) return;
    const items = getDirectItems(subMenuEl);
    const active = document.activeElement as HTMLElement | null;
    const idx = active ? items.indexOf(active) : -1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      if (items.length > 0) items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (items.length > 0) items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      items[items.length - 1]?.focus();
    } else {
      const rtl = isRtlDirection(subMenuEl, config.direction);
      const openKey = rtl ? 'ArrowLeft' : 'ArrowRight';
      const closeKey = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === openKey && active?.dataset['slot'] === 'dropdown-menu-sub-trigger') {
        e.preventDefault();
        e.stopPropagation();
        active.click();
        const nestedWrap = active.closest('[data-slot="dropdown-menu-sub"]');
        queueMicrotask(() => {
          const nested = nestedWrap?.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
          if (nested) getDirectItems(nested)[0]?.focus();
        });
      } else if (e.key === closeKey) {
        e.preventDefault();
        e.stopPropagation();
        sub?.setOpen(false);
        sub?.getSubElement?.()?.querySelector<HTMLElement>(':scope > [data-slot="dropdown-menu-sub-trigger"]')?.focus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        sub?.setOpen(false);
        setRootOpen?.(false);
      }
    }
  }

  function positionSubLayer(node: HTMLElement) {
    sub?.setSubContent?.(node);
    const unregisterSubNode = subNodesCtx?.register(node);
    if (typeof window === 'undefined') {
      return {
        destroy() {
          unregisterSubNode?.();
          sub?.setSubContent?.(null);
        },
      };
    }

    const parentSub = sub?.getSubElement?.();
    if (portal && typeof document !== 'undefined' && parentSub) {
      const rtl = isRtlDirection(parentSub, config.direction);
      if (configProvided) {
        node.classList.add('svadmin-theme');
        node.setAttribute('dir', config.direction);
        node.setAttribute('lang', config.locale);
        if (config.resolvedScheme) {
          node.setAttribute('data-color-scheme', config.resolvedScheme);
          node.setAttribute('data-theme-mode', config.resolvedScheme);
        }
        if (config.colorPreset) node.setAttribute('data-theme', config.colorPreset);
        node.setAttribute('data-svadmin-density', config.density);
        node.setAttribute('data-component-size', config.componentSize);
        node.setAttribute('data-size', config.size);
        if (config.variant) node.setAttribute('data-control-variant', config.variant);
        if (config.inlineCssOverrides) {
          for (const decl of config.inlineCssOverrides.split(';')) {
            const colonIdx = decl.indexOf(':');
            if (colonIdx <= 0) continue;
            const prop = decl.slice(0, colonIdx).trim();
            const val = decl.slice(colonIdx + 1).trim();
            if (prop.startsWith('--') && val) node.style.setProperty(prop, val);
          }
        }
      } else {
        node.setAttribute('dir', rtl ? 'rtl' : 'ltr');
      }

      const updatePortalPos = () => {
        const rect = parentSub.getBoundingClientRect();
        const width = node.offsetWidth || 160;
        const height = node.offsetHeight || 120;
        const rightCandidate = rect.right + 4;
        const leftCandidate = rect.left - width - 4;
        const fitsRight = rightCandidate + width <= window.innerWidth - 8;
        const fitsLeft = leftCandidate >= 8;
        const openLeft = rtl
          ? (fitsLeft || (!fitsRight && rect.left >= window.innerWidth - rect.right))
          : (!fitsRight && (fitsLeft || rect.left > window.innerWidth - rect.right));
        const rawLeft = openLeft ? leftCandidate : rightCandidate;
        const left = Math.max(8, Math.min(rawLeft, Math.max(8, window.innerWidth - width - 8)));
        const top = Math.min(rect.top, Math.max(8, window.innerHeight - height - 8));
        node.style.position = 'fixed';
        node.style.left = `${Math.round(left)}px`;
        node.style.top = `${Math.round(top)}px`;
        node.style.margin = '0';
        if (configProvided) {
          node.style.zIndex = String((Number.isFinite(config.zIndex) ? config.zIndex : 1000) + 51);
        }
      };

      updatePortalPos();
      const frame = requestAnimationFrame(updatePortalPos);
      window.addEventListener('scroll', updatePortalPos, true);
      window.addEventListener('resize', updatePortalPos);
      return {
        destroy() {
          cancelAnimationFrame(frame);
          window.removeEventListener('scroll', updatePortalPos, true);
          window.removeEventListener('resize', updatePortalPos);
          unregisterSubNode?.();
          sub?.setSubContent?.(null);
        },
      };
    }

    const rect = node.getBoundingClientRect();
    const rtl = isRtlDirection(parentSub ?? node, config.direction);
    const parentRect = parentSub?.getBoundingClientRect();
    if (rtl) {
      const overflowsLeft = rect.left < 8;
      const roomRight = parentRect ? window.innerWidth - parentRect.right - 8 : 0;
      const roomLeft = parentRect ? parentRect.left - 8 : 0;
      flipLeft = overflowsLeft && (!parentRect || roomRight >= roomLeft);
    } else {
      const overflowsRight = rect.right > window.innerWidth - 8;
      const roomLeft = parentRect ? parentRect.left - 8 : 0;
      const roomRight = parentRect ? window.innerWidth - parentRect.right - 8 : 0;
      flipLeft = overflowsRight && (!parentRect || roomLeft >= roomRight);
    }
    return {
      destroy() {
        unregisterSubNode?.();
        sub?.setSubContent?.(null);
      },
    };
  }
</script>

{#snippet subMenuMarkup()}
  <div
    bind:this={subMenuEl}
    use:positionSubLayer
    role="menu"
    tabindex="-1"
    data-slot="dropdown-menu-sub-content"
    data-watermark-inherit={watermarkOverlayStyle ? 'true' : undefined}
    class={cn(
      'absolute top-0 z-50 min-w-40 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md',
      !portal && (flipLeft ? 'end-full me-1' : 'start-full ms-1'),
      className,
    )}
    onkeydown={handleKeydown}
    onmouseenter={() => {
      sub?.cancelClose?.();
      if ((getTriggerMode?.() ?? 'click') === 'hover') hoverCtrl?.cancelClose();
    }}
    onmouseleave={() => {
      sub?.scheduleClose?.();
      if ((getTriggerMode?.() ?? 'click') === 'hover') hoverCtrl?.scheduleClose();
    }}
  >
    {@render children?.()}
    {#if watermarkOverlayStyle}
      <div
        data-svadmin-watermark
        data-svadmin-watermark-overlay="true"
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 select-none"
        style={watermarkOverlayStyle}
      ></div>
    {/if}
  </div>
{/snippet}

{#if sub?.open}
  {#if portal}
    <PopupPortal anchor={parentSubEl}>
      {@render subMenuMarkup()}
    </PopupPortal>
  {:else}
    {@render subMenuMarkup()}
  {/if}
{/if}
