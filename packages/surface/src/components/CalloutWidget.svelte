<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { CalloutWidgetProps } from '../rich-definitions.js';

  let { widgetId, props }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as CalloutWidgetProps);
  const tone = $derived(String(typed.tone ?? 'neutral'));

  const toneBorderClass = $derived(
    tone === 'info'
      ? 'border-s-primary'
      : tone === 'success' || tone === 'positive'
        ? 'border-s-success'
        : tone === 'warning'
          ? 'border-s-warning'
          : tone === 'danger' || tone === 'negative'
            ? 'border-s-destructive'
            : 'border-s-border',
  );
</script>

<aside
  class="svadmin-surface-callout svadmin-surface-callout--{tone} flex flex-col gap-1.5 rounded-[4px] border border-border border-s-4 bg-card px-4 py-3.5 text-foreground {toneBorderClass}"
  data-surface-widget="callout"
  data-widget-id={widgetId}
  data-tone={tone}
>
  <div class="svadmin-surface-callout__head flex items-center justify-between gap-2">
    <strong class="svadmin-surface-callout__title text-sm font-semibold">{typed.title}</strong>
    {#if typed.badge}
      <span class="svadmin-surface-callout__badge rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
        {typed.badge}
      </span>
    {/if}
  </div>
  <p class="svadmin-surface-callout__body m-0 text-[13px] leading-normal text-muted-foreground">
    {typed.body}
  </p>
</aside>
