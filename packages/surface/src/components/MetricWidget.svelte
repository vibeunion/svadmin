<script lang="ts">
  import { formatAdminCurrency, formatAdminNumber, formatAdminPercent } from '@svadmin/core/copy-format';
  import { Value } from 'typebox/value';
  import { surfaceMetric } from '../recipes.js';
  import '../styles.css';
  import StatsCard from '@svadmin/ui/components/StatsCard.svelte';
  import { styledMetricPropsSchema as metricPropsSchema } from '../builtin-schemas.js';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import { resolveSurfaceMessages, surfaceErrorMessage } from '../localization.js';

  let { widgetId, props, data, locale = 'en-US', messages }: SurfaceWidgetRendererProps = $props();
  const activeMessages = $derived(resolveSurfaceMessages(locale, messages));

  const metricProps = $derived(Value.Decode(metricPropsSchema, props));
  const metricClasses = $derived(
    metricProps.tone !== undefined ? surfaceMetric({ tone: metricProps.tone }) : undefined,
  );
  const formattedValue = $derived.by(() => {
    if (data.status !== 'ready') return '—';
    const value = data.value;
    if (typeof value !== 'number') return '—';
    if (metricProps.format === 'currency') {
      return formatAdminCurrency(value, { locale, currency: metricProps.currency });
    }
    if (metricProps.format === 'percent') {
      return formatAdminPercent(value, { locale, maximumFractionDigits: 1 });
    }
    return formatAdminNumber(value, { locale, maximumFractionDigits: 2 });
  });
</script>

<article
  class={metricClasses?.root}
  data-surface-tone={metricProps.tone}
  aria-labelledby="{widgetId}-label"
  aria-busy={data.status === 'loading'}
>
  <span id="{widgetId}-label" class="visually-hidden sr-only">{metricProps.label}</span>
  {#if data.status === 'loading'}
    <StatsCard class={metricClasses?.card ?? ''} label={metricProps.label} value="" loading />
  {:else if data.status === 'ready' && typeof data.value === 'number'}
    <StatsCard class={metricClasses?.card ?? ''} label={metricProps.label} value={formattedValue} />
    {#if metricProps.description}
      <p class={"metric-description mt-2 mb-0 text-[13px] text-muted-foreground " + (metricClasses?.description ?? '')}>
        {metricProps.description}
      </p>
    {/if}
  {:else}
    <div
      class={"metric-state grid min-h-[var(--svadmin-metric-state-height,6rem)] gap-1.5 rounded-[4px] border border-border bg-card p-[var(--svadmin-metric-state-padding,1.25rem)] text-muted-foreground [border-inline-start:var(--svadmin-metric-state-border-width,1px)_solid_var(--svadmin-metric-state-accent,var(--border))] " + (metricClasses?.state ?? '')}
      role={data.status === 'error' ? 'alert' : 'status'}
    >
      <strong>{metricProps.label}</strong>
      <span>
        {data.status === 'error'
          ? surfaceErrorMessage(data.error, activeMessages, activeMessages.providerUnavailable, activeMessages.metricInvalidData)
          : data.status === 'empty'
            ? activeMessages.metricNoData
            : activeMessages.metricInvalidData}
      </span>
    </div>
  {/if}
</article>
