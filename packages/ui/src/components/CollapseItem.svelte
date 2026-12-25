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
  const effectiveSize = $derived(collapseCtx?.size ?? 'default');
  const isTransparentHeader = $derived(collapseCtx ? (!collapseCtx.bordered || collapseCtx.ghost) : false);
  const isSplit = $derived(collapseCtx?.split ?? false);
  const shouldMount = $derived.by(() => {
    if (collapseCtx) return collapseCtx.shouldMount(itemId, destroyOnHide);
    if (isOpen) return true;
    return !(destroyOnHide ?? false);
  });

  const triggerSizeClass = $derived(
    effectiveSize === 'mini'
      ? 'px-2 py-1 text-[length:var(--svadmin-text-caption,0.75rem)]'
      : effectiveSize === 'small'
        ? 'px-2.5 py-1.5 text-[length:var(--svadmin-text-caption,0.75rem)]'
        : effectiveSize === 'large'
          ? 'px-4 py-3 text-[length:var(--svadmin-text-section,1rem)]'
          : 'px-[13px] py-2 text-[length:var(--svadmin-text-body)]',
  );

  const bodyPadInline = $derived(
    effectiveSize === 'mini'
      ? 'px-[var(--svadmin-space-2,0.5rem)]'
      : effectiveSize === 'small'
        ? 'px-[var(--svadmin-space-3,0.75rem)]'
        : effectiveSize === 'large'
          ? 'px-[var(--svadmin-space-5,1.25rem)]'
          : 'px-[var(--svadmin-space-4)]',
  );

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
  class={cn(
    'svadmin-collapse__item',
    collapseCtx?.anatomy?.classes.item,
    isSplit && 'overflow-hidden rounded-[var(--radius-md)] border border-[var(--svadmin-collapse-border-color,var(--border))] bg-[var(--svadmin-collapse-bg,var(--card))]',
    !collapseCtx && 'svadmin-collapse-item--standalone overflow-hidden rounded-[4px] border border-border bg-card',
    className,
  )}
  style={collapseCtx?.anatomy?.styles.item}
  data-slot="collapse-item"
  data-collapse-item-id={itemId}
  data-state={isOpen ? 'open' : 'closed'}
>
  <div
    class={cn(
      'svadmin-collapse-item__header flex w-full items-center',
      isTransparentHeader
        ? 'bg-transparent'
        : collapseCtx
          ? 'bg-[var(--svadmin-collapse-header-bg,var(--svadmin-fill-1,var(--muted)))]'
          : 'bg-[var(--svadmin-fill-1,var(--card))]',
      collapseCtx?.anatomy?.classes.header,
    )}
    style={collapseCtx?.anatomy?.styles.header}
    data-state={isOpen ? 'open' : 'closed'}
  >
    <button
      type="button"
      class={cn(
        'svadmin-collapse__trigger flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-0 text-start text-foreground [line-height:var(--svadmin-leading-body)] transition-colors hover:bg-[var(--svadmin-collapse-header-hover-bg,var(--svadmin-fill-2,var(--muted)))] focus-visible:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        isTransparentHeader || !collapseCtx
          ? 'bg-transparent'
          : 'bg-[var(--svadmin-collapse-header-bg,var(--svadmin-fill-1,var(--muted)))]',
        triggerSizeClass,
        collapseCtx?.anatomy?.classes.trigger,
        isOpen && 'is-open',
      )}
      style={collapseCtx?.anatomy?.styles.trigger}
      aria-expanded={isOpen}
      aria-controls={panelDomId}
      {disabled}
      onclick={handleToggle}
    >
      {#if effectiveShowIcon && effectiveIconPos === 'left'}
        <span
          class={cn(
            'svadmin-collapse__icon inline-flex shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none',
            isOpen && 'rotate-180',
            collapseCtx?.anatomy?.classes.icon,
          )}
          style={collapseCtx?.anatomy?.styles.icon}
          aria-hidden="true"
        >
          {#if effectiveExpandIcon}{@render effectiveExpandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
        </span>
      {/if}
      <span class="svadmin-collapse__label grid min-w-0 flex-1 gap-0.5">
        <strong class={cn('text-[length:var(--svadmin-text-body)]', isOpen ? 'font-medium' : 'font-normal')}>
          {#if typeof header === 'function'}{@render header()}{:else}{header ?? title ?? ''}{/if}
        </strong>
        {#if description}<small class="text-[length:var(--svadmin-text-caption)] text-muted-foreground">{description}</small>{/if}
      </span>
      {#if effectiveShowIcon && effectiveIconPos === 'right'}
        <span
          class={cn(
            'svadmin-collapse__icon inline-flex shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none',
            isOpen && 'rotate-180',
            collapseCtx?.anatomy?.classes.icon,
          )}
          style={collapseCtx?.anatomy?.styles.icon}
          aria-hidden="true"
        >
          {#if effectiveExpandIcon}{@render effectiveExpandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
        </span>
      {/if}
    </button>
    {#if extra}
      <div class="svadmin-collapse__extra me-3 inline-flex shrink-0 items-center text-xs text-muted-foreground">
        {@render extra()}
      </div>
    {/if}
  </div>

  {#if shouldMount}
    <div
      id={panelDomId}
      class={cn(
        'svadmin-collapse__content grid border-t bg-card text-muted-foreground [font-size:var(--svadmin-text-body)] [line-height:var(--svadmin-leading-body)] transition-[grid-template-rows,border-color] duration-[var(--svadmin-motion-standard)] ease-[var(--svadmin-motion-easing)] motion-reduce:transition-none',
        isOpen ? 'grid-rows-[1fr] border-border' : 'grid-rows-[0fr] border-transparent',
        collapseCtx?.anatomy?.classes.content,
      )}
      style={collapseCtx?.anatomy?.styles.content}
      data-state={isOpen ? 'open' : 'closed'}
      inert={!isOpen}
      aria-hidden={!isOpen}
    >
      <div
        class={cn(
          'svadmin-collapse__content-inner min-h-0 overflow-hidden',
          bodyPadInline,
          isOpen && 'pt-3 pb-4',
          collapseCtx?.anatomy?.classes.body,
        )}
        style={collapseCtx?.anatomy?.styles.body}
      >
        {@render children?.()}
      </div>
    </div>
  {/if}
</section>
