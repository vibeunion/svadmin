<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { ChevronLeft } from '@lucide/svelte';
  import { hasComponentConfig, useComponentConfig } from '../../component-config.js';
  import { componentText, resolveComponentLocale } from '../../component-messages.js';

  let { class: className, children, 'aria-label': ariaLabel, ...restProps }: HTMLButtonAttributes & { children?: Snippet } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const resolvedLabel = $derived(
    ariaLabel ?? componentText(i18n, effectiveLocale, 'pagination.previous', config.localeMessages),
  );
</script>

<button
  type="button"
  aria-label={resolvedLabel}
  data-slot="pagination-previous"
  class={cn('svadmin-pagination-item box-border inline-flex size-8 min-w-8 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent p-0 text-[length:var(--svadmin-text-body)] leading-8 font-normal text-muted-foreground shadow-none touch-manipulation [-webkit-tap-highlight-color:transparent] svadmin-pagination-control gap-1 text-xs hover:enabled:border-transparent hover:enabled:bg-[var(--svadmin-fill-1,var(--muted))] hover:enabled:text-primary disabled:cursor-not-allowed disabled:bg-transparent disabled:text-[var(--svadmin-text-4)] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] focus-visible:outline-offset-[var(--svadmin-focus-offset)]', className)}
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <ChevronLeft class="svadmin-pagination-icon size-4 rtl:rotate-180" />
  {/if}
</button>
