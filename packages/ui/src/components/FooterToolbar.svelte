<script lang="ts">
  import type { Snippet } from 'svelte';
  import { AlertCircle } from '@lucide/svelte';
  import * as Popover from './ui/popover/index.js';
  import { cn } from '../utils.js';

  export interface FooterToolbarErrorItem {
    field: string;
    label?: string | undefined;
    message: string;
  }

  export interface FooterToolbarProps {
    extra?: Snippet;
    children?: Snippet;
    renderContent?: Snippet<[{ left: Snippet | undefined; right: Snippet | undefined; errors: FooterToolbarErrorItem[] }]>;
    fixed?: boolean;
    errors?: FooterToolbarErrorItem[] | undefined;
    onErrorClick?: ((field: string) => void) | undefined;
    class?: string;
  }

  let {
    extra,
    children,
    renderContent,
    fixed = true,
    errors = [],
    onErrorClick,
    class: className = '',
  }: FooterToolbarProps = $props();

  let errorOpen = $state(false);

  function focusField(field: string): void {
    errorOpen = false;
    if (onErrorClick) {
      onErrorClick(field);
      return;
    }
    if (typeof document !== 'undefined') {
      const target =
        document.querySelector<HTMLElement>(`[data-svadmin-field-key="${CSS.escape(field)}"]`) ??
        document.getElementById(field);
      target?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      const focusable = target?.querySelector<HTMLElement>('input, select, textarea, button, [tabindex]') ?? target;
      focusable?.focus?.();
    }
  }
</script>

<div
  data-svadmin-component="FooterToolbar"
  data-slot="footer-toolbar"
  data-fixed={fixed ? 'true' : undefined}
  class={cn(
    'svadmin-footer-toolbar z-[25] flex items-center justify-between gap-3 border-t border-border bg-[var(--svadmin-pro-form-footer-bar-bg,var(--card))] px-5 py-3 shadow-[var(--svadmin-page-container-footer-toolbar-shadow,var(--shadow-overlay))]',
    fixed && 'svadmin-footer-toolbar--fixed fixed inset-x-0 bottom-0 start-[var(--svadmin-sidebar-width,0px)]',
    className,
  )}
>
  {#if renderContent}
    {@render renderContent({ left: extra, right: children, errors: errors ?? [] })}
  {:else}
  <div class="svadmin-footer-toolbar__left flex items-center gap-3">
    {@render extra?.()}
    {#if errors && errors.length > 0}
      <Popover.Root bind:open={errorOpen}>
        <Popover.Trigger>
          {#snippet child({ props })}
            <button
              {...props}
              type="button"
              data-footer-error-trigger
              class="inline-flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/15"
            >
              <AlertCircle class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{errors.length}</span>
            </button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content align="start" class="w-80 p-2">
          <ul class="max-h-60 divide-y divide-border/60 overflow-y-auto text-xs" data-footer-error-list>
            {#each errors as err (err.field)}
              <li>
                <button
                  type="button"
                  class="flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-start hover:bg-muted"
                  onclick={() => focusField(err.field)}
                >
                  <AlertCircle class="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                  <div class="min-w-0 flex-1">
                    <div class="truncate font-medium text-foreground">{err.message}</div>
                    <div class="truncate text-muted-foreground">{err.label ?? err.field}</div>
                  </div>
                </button>
              </li>
            {/each}
          </ul>
        </Popover.Content>
      </Popover.Root>
    {/if}
  </div>
  <div class="svadmin-footer-toolbar__right ms-auto flex items-center gap-2">
    {@render children?.()}
  </div>
  {/if}
</div>
