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
  class={cn('svadmin-data-panel', className)}
  data-svadmin-data-panel
  data-padding={padding}
  data-collapsible={collapsible && title ? 'true' : undefined}
  data-open={collapsible && title ? (isOpen ? 'true' : 'false') : undefined}
  aria-labelledby={title ? headingId : undefined}
>
  {#if title}
    <header class="svadmin-data-panel__header" data-slot="data-panel-header">
      <div class="svadmin-data-panel__heading">
        <svelte:element this={headingLevel} id={headingId} class="svadmin-data-panel__title">
          {#if collapsible}
            <button
              type="button"
              class="svadmin-data-panel__toggle"
              aria-expanded={isOpen}
              aria-controls={bodyId}
              onclick={toggle}
            >
              <span>{title}</span>
              <ChevronDown
                aria-hidden="true"
                class={isOpen ? 'svadmin-data-panel__chevron svadmin-data-panel__chevron--open' : 'svadmin-data-panel__chevron'}
              />
            </button>
          {:else}
            {title}
          {/if}
        </svelte:element>
        {#if description}
          <p class="svadmin-data-panel__description">{description}</p>
        {/if}
      </div>
      {#if (summary && !isOpen) || actions}
        <div class="svadmin-data-panel__actions">
          {#if summary && !isOpen}
            <div class="svadmin-data-panel__summary" data-slot="data-panel-summary">{@render summary()}</div>
          {/if}
          {#if actions}{@render actions()}{/if}
        </div>
      {/if}
    </header>
  {/if}
  {#if isOpen}
    <div id={bodyId} class="svadmin-data-panel__body" data-slot="data-panel-body">{@render children()}</div>
    {#if footer}
      <footer class="svadmin-data-panel__footer" data-slot="data-panel-footer">{@render footer()}</footer>
    {/if}
  {/if}
</section>