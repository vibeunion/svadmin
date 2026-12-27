<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  interface Props {
    /** Panel heading. Omit it for an untitled surface. */
    title?: string;
    description?: string;
    actions?: Snippet;
    summary?: Snippet;
    children: Snippet;
    footer?: Snippet;
    /** `none` removes body padding so a table or list can meet the panel edge. */
    padding?: 'default' | 'compact' | 'none';
    headingLevel?: 'h2' | 'h3' | 'h4';
    collapsible?: boolean;
    defaultOpen?: boolean;
    open?: boolean;
    class?: string;
  }

  let {
    title,
    description,
    actions,
    summary,
    children,
    footer,
    padding = 'default',
    headingLevel = 'h2',
    collapsible = false,
    defaultOpen = true,
    open = $bindable<boolean | undefined>(undefined),
    class: className = '',
  }: Props = $props();

  const uid = $props.id();
  const headingId = `svadmin-data-panel-${uid}`;
  const bodyId = `svadmin-data-panel-body-${uid}`;
  let uncontrolledOpen = $state(true);
  let initializedDefault = false;

  $effect(() => {
    if (!initializedDefault) {
      uncontrolledOpen = defaultOpen;
      initializedDefault = true;
    }
  });

  const isOpen = $derived(collapsible ? (open ?? uncontrolledOpen) : true);

  function toggle() {
    if (!collapsible) return;
    const next = !isOpen;
    uncontrolledOpen = next;
    if (open !== undefined) open = next;
  }
</script>

<section
  class={cn(
    'svadmin-data-panel grid min-w-0 grid-cols-[minmax(0,1fr)] content-start overflow-hidden rounded-lg border border-border bg-card text-card-foreground [--svadmin-panel-padding:var(--svadmin-space-5)] data-[padding=compact]:[--svadmin-panel-padding:var(--svadmin-space-4)] data-[padding=none]:[--svadmin-panel-padding:0px]',
    className,
  )}
  data-svadmin-data-panel
  data-padding={padding}
  data-collapsible={collapsible && title ? 'true' : undefined}
  data-open={collapsible && title ? (isOpen ? 'true' : 'false') : undefined}
  aria-labelledby={title ? headingId : undefined}
>
  {#if title}
    <header
      class={cn(
        'flex min-w-0 flex-wrap items-start justify-between gap-sv-3',
        padding === 'none'
          ? cn('px-sv-5 py-sv-4', (!collapsible || isOpen) && 'border-b border-border')
          : cn('p-[var(--svadmin-panel-padding)]', (!collapsible || isOpen) && 'pb-0'),
      )}
      data-slot="data-panel-header"
    >
      <div class="grid min-w-0 flex-1 gap-sv-1">
        <svelte:element
          this={headingLevel}
          id={headingId}
          class="m-0 text-sv-section leading-sv-tight font-semibold text-foreground [overflow-wrap:anywhere]"
        >
          {#if collapsible}
            <button
              type="button"
              class="inline-flex max-w-full cursor-pointer items-center gap-sv-2 rounded-sm border-0 bg-transparent p-0 text-start font-inherit text-inherit focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
              aria-expanded={isOpen}
              aria-controls={bodyId}
              onclick={toggle}
            >
              <span>{title}</span>
              <ChevronDown
                aria-hidden="true"
                class={cn(
                  'size-[var(--svadmin-space-4)] shrink-0 text-muted-foreground transition-transform duration-150 ease-out',
                  isOpen && 'rotate-180',
                )}
              />
            </button>
          {:else}
            {title}
          {/if}
        </svelte:element>
        {#if description}
          <p class="m-0 max-w-sv-measure text-sv-body leading-sv-body text-muted-foreground [overflow-wrap:anywhere]">
            {description}
          </p>
        {/if}
      </div>
      {#if (summary && !isOpen) || actions}
        <div class="flex shrink-0 flex-wrap items-center gap-sv-2">
          {#if summary && !isOpen}
            <div class="text-sv-caption text-muted-foreground" data-slot="data-panel-summary">{@render summary()}</div>
          {/if}
          {#if actions}{@render actions()}{/if}
        </div>
      {/if}
    </header>
  {/if}
  {#if isOpen}
    <div
      id={bodyId}
      class={cn('grid min-w-0 p-[var(--svadmin-panel-padding)]', padding === 'none' ? 'gap-0' : 'gap-sv-4')}
      data-slot="data-panel-body"
    >
      {@render children?.()}
    </div>
    {#if footer}
      <footer
        class="flex flex-wrap items-center justify-end gap-sv-2 border-t border-border px-sv-5 py-sv-3 text-sv-caption text-muted-foreground"
        data-slot="data-panel-footer"
      >
        {@render footer()}
      </footer>
    {/if}
  {/if}
</section>
