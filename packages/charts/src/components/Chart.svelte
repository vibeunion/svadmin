<script lang="ts">
  import BarChart from './BarChart.svelte';
  import DualAxesChart, { type DualAxesDatum } from './DualAxesChart.svelte';
  import FunnelChart from './FunnelChart.svelte';
  import GaugeChart, { type GaugeType } from './GaugeChart.svelte';
  import LineChart from './LineChart.svelte';
  import PieChart from './PieChart.svelte';
  import RadarChart from './RadarChart.svelte';
  import type { ChartConfig } from './chart-config.js';
  import type { ChartDir } from './chart-core-helpers.js';

  export type UnifiedChartKind =
    | 'bar'
    | 'line'
    | 'pie'
    | 'funnel'
    | 'radar'
    | 'gauge'
    | 'dual-axes';

  export interface UnifiedChartProps {
    type: UnifiedChartKind;
    data?: readonly Record<string, unknown>[] | undefined;
    value?: number | string | null | undefined;
    config?: ChartConfig | undefined;
    labelField?: string | undefined;
    categoryField?: string | undefined;
    xField?: string | undefined;
    valueField?: string | undefined;
    yField?: string | undefined;
    stageField?: string | undefined;
    indicatorField?: string | undefined;
    valueFields?: readonly string[] | undefined;
    maxValue?: number | undefined;
    barField?: string | undefined;
    lineField?: string | undefined;
    barLabel?: string | undefined;
    lineLabel?: string | undefined;
    donut?: boolean | number | undefined;
    showValues?: boolean | undefined;
    showValue?: boolean | undefined;
    showDots?: boolean | undefined;
    fill?: boolean | undefined;
    showLegend?: boolean | undefined;
    min?: number | undefined;
    max?: number | undefined;
    unit?: string | undefined;
    target?: number | undefined;
    shape?: GaugeType | undefined;
    height?: number | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    class?: string | undefined;
  }

  let {
    type,
    data = [],
    value = undefined,
    config,
    labelField,
    categoryField,
    xField,
    valueField,
    yField,
    stageField,
    indicatorField,
    valueFields,
    maxValue,
    barField,
    lineField,
    barLabel,
    lineLabel,
    donut,
    showValues,
    showValue,
    showLegend,
    min = 0,
    max = 100,
    unit,
    target,
    shape,
    height,
    locale,
    dir,
    class: className,
  }: UnifiedChartProps = $props();

  function toNumber(raw: unknown): number {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'string' && raw.trim().length > 0) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }

  function toLabel(raw: unknown): string {
    return raw === null || raw === undefined ? '—' : String(raw);
  }

  const effectiveLabelKey = $derived(
    labelField ?? categoryField ?? xField ?? stageField ?? 'label',
  );
  const effectiveValueKey = $derived(valueField ?? yField ?? 'value');

  const simplePoints = $derived(
    data.map((row) => ({
      label: toLabel(row[effectiveLabelKey]),
      value: toNumber(row[effectiveValueKey]),
    })),
  );

  const radarIndicators = $derived(
    data.map((row) => {
      const name = toLabel(row[indicatorField ?? effectiveLabelKey]);
      return maxValue !== undefined ? { name, max: maxValue } : { name };
    }),
  );

  const radarSeries = $derived(
    (valueFields && valueFields.length > 0 ? valueFields : [effectiveValueKey]).map((field) => ({
      name: field,
      values: data.map((row) => toNumber(row[field])),
    })),
  );

  const dualData = $derived<DualAxesDatum[]>(
    data.map((row) => ({
      label: toLabel(row[xField ?? effectiveLabelKey]),
      barValue: toNumber(row[barField ?? 'barValue']),
      lineValue: toNumber(row[lineField ?? 'lineValue']),
    })),
  );

  const gaugeScalar = $derived.by(() => {
    if (value !== undefined && value !== null) return toNumber(value);
    const first = data[0];
    if (first) return toNumber(first[effectiveValueKey]);
    return 0;
  });

  const resolvedDonut = $derived(
    typeof donut === 'number' ? donut : donut === true ? 0.6 : undefined,
  );
</script>

{#if type === 'bar'}
  <BarChart
    data={simplePoints}
    {...(config !== undefined ? { config } : {})}
    {...(height !== undefined ? { height } : {})}
    {...(showValues !== undefined ? { showValues } : {})}
    {...(showLegend !== undefined ? { showLegend } : {})}
    {...(locale !== undefined ? { locale } : {})}
    {...(dir !== undefined ? { dir } : {})}
    {...(className !== undefined ? { class: className } : {})}
  />
{:else if type === 'line'}
  <LineChart
    data={simplePoints}
    {...(config !== undefined ? { config } : {})}
    {...(height !== undefined ? { height } : {})}
    {...(showLegend !== undefined ? { showLegend } : {})}
    {...(locale !== undefined ? { locale } : {})}
    {...(dir !== undefined ? { dir } : {})}
    {...(className !== undefined ? { class: className } : {})}
  />
{:else if type === 'pie'}
  <PieChart
    data={simplePoints}
    {...(config !== undefined ? { config } : {})}
    {...(resolvedDonut !== undefined ? { donut: resolvedDonut } : {})}
    {...(showLegend !== undefined ? { showLegend } : {})}
    {...(locale !== undefined ? { locale } : {})}
    {...(dir !== undefined ? { dir } : {})}
    {...(className !== undefined ? { class: className } : {})}
  />
{:else if type === 'funnel'}
  <FunnelChart
    data={simplePoints}
    {...(config !== undefined ? { config } : {})}
    {...(showValue !== undefined ? { showValue } : {})}
    {...(locale !== undefined ? { locale } : {})}
    {...(dir !== undefined ? { dir } : {})}
    {...(className !== undefined ? { class: className } : {})}
  />
{:else if type === 'radar'}
  <RadarChart
    indicators={radarIndicators}
    series={radarSeries}
    {...(config !== undefined ? { config } : {})}
    {...(maxValue !== undefined ? { max: maxValue } : {})}
    {...(showLegend !== undefined ? { showLegend } : {})}
  />
{:else if type === 'gauge'}
  <GaugeChart
    value={gaugeScalar}
    {min}
    {max}
    {...(unit !== undefined ? { unit } : {})}
    {...(target !== undefined ? { target } : {})}
    {...(shape !== undefined ? { type: shape } : {})}
  />
{:else if type === 'dual-axes'}
  <DualAxesChart
    data={dualData}
    {...(config !== undefined ? { config } : {})}
    {...(height !== undefined ? { height } : {})}
    {...(barLabel !== undefined ? { barLabel } : {})}
    {...(lineLabel !== undefined ? { lineLabel } : {})}
    {...(locale !== undefined ? { locale } : {})}
    {...(dir !== undefined ? { dir } : {})}
  />
{/if}
