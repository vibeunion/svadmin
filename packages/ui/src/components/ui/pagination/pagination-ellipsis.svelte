<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../../utils.js';
  import type { HTMLAttributes } from 'svelte/elements';
  import { Ellipsis } from '@lucide/svelte';
  import { hasComponentConfig, useComponentConfig } from '../../component-config.js';
  import { componentText, resolveComponentLocale } from '../../component-messages.js';

  let { class: className, ...restProps }: HTMLAttributes<HTMLSpanElement> = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const morePagesLabel = $derived(
    componentText(i18n, effectiveLocale, 'pagination.morePages', config.localeMessages),
  );
</script>

<span aria-hidden="true" data-slot="pagination-ellipsis" class={cn("svadmin-pagination-ellipsis flex size-8 items-center justify-center", className)} {...restProps}>
  <Ellipsis class="svadmin-pagination-icon size-4" />
  <span class="svadmin-sr-only sr-only">{morePagesLabel}</span>
</span>
