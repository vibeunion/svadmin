<script lang="ts">
  interface Props {
    title?: string;
    label?: string;
    used?: number;
    total?: number;
    unit?: string;
    warningThreshold?: number;
    criticalThreshold?: number;
    showPercent?: boolean;
    description?: string;
    class?: string;
  }

  let {
    title = 'Quota usage',
    label = '',
    used = 0,
    total = 0,
    unit = '',
    warningThreshold = 80,
    criticalThreshold = 100,
    showPercent = true,
    description = '',
    class: className = '',
  }: Props = $props();

  const percent = $derived(total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0);
  const state = $derived(percent >= criticalThreshold ? 'critical' : percent >= warningThreshold ? 'warning' : 'normal');
</script>

<section class="lite-card {className}" aria-label={label || title} data-kind="quota-progress" data-state={state}>
  <div class="lite-card-body">
    <div class="lite-quota-head">
      <strong>{label || title}</strong>
      <span class="lite-muted">{used} / {total}{unit ? ` ${unit}` : ''}{showPercent ? ` · ${percent}%` : ''}</span>
    </div>
    <div class="lite-quota-track" role="progressbar" aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
      <div class="lite-quota-bar" data-state={state} style:width={`${percent}%`}></div>
    </div>
    {#if description}<p class="lite-muted">{description}</p>{/if}
  </div>
</section>