<script lang="ts">
  interface FunnelStage {
    name: string;
    value: number;
  }

  let {
    title = 'Conversion Funnel',
    stages = [],
    class: className = '',
  }: {
    title?: string;
    stages?: FunnelStage[];
    class?: string;
  } = $props();

  const peak = $derived(Math.max(1, ...stages.map((s) => s.value)));
</script>

<section class="lite-card lite-conversion-funnel {className}" data-svadmin-component="LiteConversionFunnel" style="padding: 16px;">
  <h3 style="margin:0 0 12px;font-size:14px;">{title}</h3>
  <ol style="margin:0;padding:0;list-style:none;">
    {#each stages as stage (stage.name)}
      {@const rate = Math.round((stage.value / peak) * 100)}
      <li style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #F2F3F5;padding-bottom:6px;margin-bottom:8px;">
        <span>{stage.name}</span>
        <span><strong>{stage.value}</strong> ({rate}%)</span>
      </li>
    {/each}
  </ol>
</section>
