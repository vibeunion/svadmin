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
  const panelDomId = $derived(`svadmin-collapse-${uid}-${itemId}`);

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
  class={cn('svadmin-collapse__item', collapseCtx?.anatomy?.classes.item, !collapseCtx && 'svadmin-collapse-item--standalone overflow-hidden rounded-[4px] border border-border bg-card', className)}
  style={collapseCtx?.anatomy?.styles.item}
  data-slot="collapse-item"
  data-collapse-item-id={itemId}
  data-state={isOpen ? 'open' : 'closed'}
>
  <div class={cn("svadmin-collapse-item__header", !collapseCtx && "flex w-full items-center bg-[var(--svadmin-fill-1,var(--card))]", collapseCtx?.anatomy?.classes.header)} style={collapseCtx?.anatomy?.styles.header} data-state={isOpen ? 'open' : 'closed'}>
    <button
      type="button"
      class={cn('svadmin-collapse__trigger', !collapseCtx && 'flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-0 bg-transparent px-3.25 py-2 text-start text-foreground [font-size:var(--svadmin-text-body)] [line-height:var(--svadmin-leading-body)] transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50', collapseCtx?.anatomy?.classes.trigger, isOpen && 'is-open')}
      style={collapseCtx?.anatomy?.styles.trigger}
      aria-expanded={isOpen}
      aria-controls={panelDomId}
      {disabled}
      onclick={handleToggle}
    >
      {#if effectiveShowIcon && effectiveIconPos === 'left'}
        <span class={cn("svadmin-collapse__icon", !collapseCtx && cn("inline-flex shrink-0 text-muted-foreground transition-transform duration-150", isOpen && "rotate-180"), collapseCtx?.anatomy?.classes.icon)} style={collapseCtx?.anatomy?.styles.icon} aria-hidden="true">
          {#if effectiveExpandIcon}{@render effectiveExpandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
        </span>
      {/if}
      <span class={cn("svadmin-collapse__label", !collapseCtx && "grid min-w-0 flex-1 gap-0.5")}>
        <strong>
          {#if typeof header === 'function'}{@render header()}{:else}{header ?? title ?? ''}{/if}
        </strong>
        {#if description}<small>{description}</small>{/if}
      </span>
      {#if effectiveShowIcon && effectiveIconPos === 'right'}
        <span class={cn("svadmin-collapse__icon", !collapseCtx && cn("inline-flex shrink-0 text-muted-foreground transition-transform duration-150", isOpen && "rotate-180"), collapseCtx?.anatomy?.classes.icon)} style={collapseCtx?.anatomy?.styles.icon} aria-hidden="true">
          {#if effectiveExpandIcon}{@render effectiveExpandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
        </span>
      {/if}
    </button>
    {#if extra}
      <div class={cn("svadmin-collapse__extra", !collapseCtx && "me-3 inline-flex shrink-0 items-center text-xs text-muted-foreground")}>
        {@render extra()}
      </div>
    {/if}
  </div>

  {#if shouldMount}
    <div
      id={panelDomId}
      class={cn("svadmin-collapse__content", !collapseCtx && cn("grid border-t text-muted-foreground [font-size:var(--svadmin-text-body)] [line-height:var(--svadmin-leading-body)]", isOpen ? "grid-rows-[1fr] border-border" : "grid-rows-[0fr] border-transparent"), collapseCtx?.anatomy?.classes.content)}
      style={collapseCtx?.anatomy?.styles.content}
      data-state={isOpen ? 'open' : 'closed'}
      inert={!isOpen}
      aria-hidden={!isOpen}
    >
      <div class={cn("svadmin-collapse__content-inner", !collapseCtx && cn("min-h-0 overflow-hidden px-4", isOpen && "pt-3 pb-4"), collapseCtx?.anatomy?.classes.body)} style={collapseCtx?.anatomy?.styles.body}>
        {@render children?.()}
      </div>
    </div>
  {/if}
</section>
