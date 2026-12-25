<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { hasComponentConfig, useComponentConfig } from '../../component-config.js';
  import { componentText, resolveComponentLocale } from '../../component-messages.js';

  let { class: className, children, 'aria-label': ariaLabel, ...restProps }: HTMLAttributes<HTMLElement> & { children?: Snippet } = $props();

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
    ariaLabel ?? componentText(i18n, effectiveLocale, 'pagination.navLabel', config.localeMessages),
  );
</script>

<nav aria-label={resolvedLabel} data-slot="pagination" class={cn("svadmin-pagination mx-auto flex w-full justify-center", className)} {...restProps}>
  {@render children?.()}
</nav>
