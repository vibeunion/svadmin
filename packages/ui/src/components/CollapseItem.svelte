<script lang="ts">
  import { getContext, untrack, type Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { COLLAPSE_CONTEXT_KEY, type CollapseContextValue } from './Collapse.svelte';

  interface Props {
    id?: string | number | undefined;
    key?: string | number | undefined;
    name?: string | number | undefined;
    header?: string | Snippet | undefined;
    title?: string | undefined;
    description?: string | undefined;
    disabled?: boolean | undefined;
    destroyOnHide?: boolean | undefined;
    showExpandIcon?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    open?: boolean | undefined;
    extra?: Snippet | undefined;
    expandIcon?: Snippet | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
    onchange?: ((open: boolean) => void) | undefined;
  }

  const uid = $props.id();

  let {
    id,
    key,
    name,
    header,
    title,
    description,
    disabled = false,
    destroyOnHide,
    showExpandIcon,
    defaultOpen = false,
    open = $bindable<boolean | undefined>(undefined),
    extra,
    expandIcon,
    class: className = '',
    children,
    onchange,
  }: Props = $props();

  const collapseCtx = getContext<CollapseContextValue | undefined>(COLLAPSE_CONTEXT_KEY);
  const itemId = $derived(String(id ?? key ?? name ?? uid));
  const panelDomId = $derived(`svadmin-collapse-${itemId}`);

  let standaloneOpen = $state(untrack(() => open ?? defaultOpen));
  $effect(() => {
    if (open !== undefined) standaloneOpen = open;
  });

  const isOpen = $derived(collapseCtx ? collapseCtx.isOpen(itemId) : standaloneOpen);
  const effectiveShowIcon = $derived(showExpandIcon ?? collapseCtx?.showExpandIcon ?? true);
  const effectiveIconPos = $derived(collapseCtx?.expandIconPosition ?? 'right');
  const effectiveExpandIcon = $derived(expandIcon ?? collapseCtx?.expandIcon);
  const shouldMount = $derived.by(() => {
    if (collapseCtx) return collapseCtx.shouldMount(itemId, destroyOnHide);
    if (isOpen) return true;
    return !(destroyOnHide ?? false);
  });

  function handleToggle(): void {
    if (disabled) return;
    if (collapseCtx) {
      collapseCtx.toggle(itemId, disabled);
    } else {
      const next = !standaloneOpen;
      standaloneOpen = next;
      open = next;
      onchange?.(next);
    }
  }
</script>

<section
  class={cn('svadmin-collapse__item', !collapseCtx && 'svadmin-collapse-item--standalone', className)}
  data-slot="collapse-item"
  data-collapse-item-id={itemId}
  data-state={isOpen ? 'open' : 'closed'}
>
  <button
    type="button"
    class={isOpen ? 'svadmin-collapse__trigger is-open' : 'svadmin-collapse__trigger'}
    aria-expanded={isOpen}
    aria-controls={panelDomId}
    {disabled}
    onclick={handleToggle}
  >
    {#if effectiveShowIcon && effectiveIconPos === 'left'}
      <span class="svadmin-collapse__icon" aria-hidden="true">
        {#if effectiveExpandIcon}{@render effectiveExpandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
      </span>
    {/if}
    <span class="svadmin-collapse__label">
      <strong>
        {#if typeof header === 'function'}{@render header()}{:else}{header ?? title ?? ''}{/if}
      </strong>
      {#if description}<small>{description}</small>{/if}
    </span>
    {#if extra}
      <span
        class="svadmin-collapse__extra"
        role="presentation"
        onclick={(e) => e.stopPropagation()}
        onkeydown={(e) => e.stopPropagation()}
      >
        {@render extra()}
      </span>
    {/if}
    {#if effectiveShowIcon && effectiveIconPos === 'right'}
      <span class="svadmin-collapse__icon" aria-hidden="true">
        {#if effectiveExpandIcon}{@render effectiveExpandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
      </span>
    {/if}
  </button>

  {#if shouldMount}
    <div
      id={panelDomId}
      class="svadmin-collapse__content"
      data-state={isOpen ? 'open' : 'closed'}
      inert={!isOpen}
      aria-hidden={!isOpen}
    >
      <div class="svadmin-collapse__content-inner">
        {@render children?.()}
      </div>
    </div>
  {/if}
</section>

<style>
  /* Standalone disclosure fallback styles when used outside <Collapse> */
  .svadmin-collapse-item--standalone {
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--card);
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__trigger {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-2, 0.5rem);
    width: 100%;
    padding: 0.5rem 0.8125rem;
    font-size: var(--svadmin-text-body);
    line-height: var(--svadmin-leading-body);
    border: 0;
    background: var(--card);
    color: var(--foreground);
    text-align: start;
    cursor: pointer;
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__trigger:hover,
  .svadmin-collapse-item--standalone .svadmin-collapse__trigger:focus-visible {
    background: var(--svadmin-fill-2, var(--muted));
    outline: none;
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__label {
    display: grid;
    flex: 1;
    gap: 0.1rem;
    min-width: 0;
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__icon {
    display: inline-flex;
    flex: 0 0 auto;
    color: var(--muted-foreground);
    transition: transform var(--svadmin-motion-fast, 120ms) var(--svadmin-motion-easing, ease);
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__trigger.is-open .svadmin-collapse__icon {
    transform: rotate(180deg);
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__content {
    display: grid;
    grid-template-rows: 0fr;
    border-block-start: 1px solid transparent;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-body);
    line-height: var(--svadmin-leading-body);
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__content[data-state='open'] {
    grid-template-rows: 1fr;
    border-block-start-color: var(--border);
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__content-inner {
    min-height: 0;
    overflow: hidden;
    padding-inline: var(--svadmin-space-4, 1rem);
  }
  .svadmin-collapse-item--standalone .svadmin-collapse__content[data-state='open'] .svadmin-collapse__content-inner {
    padding-block: var(--svadmin-space-3, 0.75rem) var(--svadmin-space-4, 1rem);
  }
</style>
