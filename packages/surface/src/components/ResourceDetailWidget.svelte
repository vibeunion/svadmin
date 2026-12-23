<script lang="ts">
  import { Value } from 'typebox/value';
  import Card from '@svadmin/ui/components/ui/card/card.svelte';
  import CardHeader from '@svadmin/ui/components/ui/card/card-header.svelte';
  import CardTitle from '@svadmin/ui/components/ui/card/card-title.svelte';
  import CardContent from '@svadmin/ui/components/ui/card/card-content.svelte';
  import { resourceDetailPropsSchema } from '../business-definitions.js';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { JsonObject } from '../types.js';
  import { surfaceMetric } from '../recipes.js';
  import { resolveSurfaceMessages, surfaceErrorMessage } from '../localization.js';
  import { displayTableValue } from '../widget-data.js';

  let { props, data, locale = 'en-US', messages }: SurfaceWidgetRendererProps = $props();
  const baseProps = $derived(Object.fromEntries(Object.entries(props).filter(([key]) => key !== 'appearance')));
  const p = $derived(Value.Decode(resourceDetailPropsSchema, baseProps));
  const appearance = $derived(
    typeof props['appearance'] === 'object' && props['appearance'] !== null
      ? (props['appearance'] as { tone?: typeof p.tone })
      : undefined,
  );
  const tone = $derived(appearance?.tone ?? p.tone ?? 'neutral');
  const classes = $derived(surfaceMetric({ tone }));
  const text = $derived(resolveSurfaceMessages(locale, messages));
  const record = $derived(
    data.status === 'ready' && data.value !== null && typeof data.value === 'object' && !Array.isArray(data.value)
      ? (data.value as JsonObject)
      : null,
  );
</script>

<Card class={classes.root + ' ' + classes.card} data-surface-business="resource-detail">
  <CardHeader><CardTitle>{p.title}</CardTitle></CardHeader>
  <CardContent>
    {#if data.status === 'loading'}
      <p role="status">{text.detailLoading}</p>
    {:else if data.status === 'empty'}
      <p role="status">{text.detailEmpty}</p>
    {:else if data.status === 'error'}
      <p role="alert">{surfaceErrorMessage(data.error, text, text.detailUnavailable, text.detailInvalidData)}</p>
    {:else if record}
      <dl class="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4" aria-label={p.title}>
        {#each p.fields as item, index (`${index}:${item.field}`)}
          <div class="min-w-0">
            <dt class="text-[13px] text-muted-foreground">{item.label}</dt>
            <dd class="mt-1 mb-0 tabular-nums text-foreground [overflow-wrap:anywhere]">
              {displayTableValue(record[item.field], { format: item.format, locale, messages: text })}
            </dd>
          </div>
        {/each}
      </dl>
    {:else}
      <p role="alert">{text.detailInvalidData}</p>
    {/if}
  </CardContent>
</Card>
