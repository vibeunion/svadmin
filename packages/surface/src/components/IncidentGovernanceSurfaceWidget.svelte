<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    computeSloBurnSummary,
    type ApprovalGateWidgetProps,
    type MultiSelectFilterWidgetProps,
    type RunbookStepListWidgetProps,
    type SloBurnCardWidgetProps,
  } from '../incident-governance-definitions.js';

  let { widgetId, widgetType, props, onSelectRecord, onSubmitValues }: SurfaceWidgetRendererProps =
    $props();

  let selectedMultiValues = $state<string[]>(
    untrack(() => {
      const p = props as unknown as Partial<MultiSelectFilterWidgetProps>;
      return Array.isArray(p.defaultValues) ? [...p.defaultValues] : [];
    }),
  );

  let approvalDecision = $state<'pending' | 'approved' | 'rejected'>(
    untrack(() => {
      const p = props as unknown as Partial<ApprovalGateWidgetProps>;
      return p.defaultDecision ?? 'pending';
    }),
  );

  let selectedRunbookStepId = $state<string>(
    untrack(() => {
      const p = props as unknown as Partial<RunbookStepListWidgetProps>;
      const active = p.steps?.find((s) => s.status === 'active');
      return active?.id ?? '';
    }),
  );

  function cleanParamName(raw: string | undefined): string {
    return typeof raw === 'string' ? raw.trim().replace(/^\$/u, '') : '';
  }

  function toggleMultiOption(ms: MultiSelectFilterWidgetProps, optionValue: string): void {
    const exists = selectedMultiValues.includes(optionValue);
    const next = exists
      ? selectedMultiValues.filter((v) => v !== optionValue)
      : [...selectedMultiValues, optionValue];
    selectedMultiValues = next;
    const sep = ms.delimiter ?? ',';
    const joined = next.join(sep);
    const clean = cleanParamName(ms.param);
    if (clean) {
      onSubmitValues?.({ [clean]: joined });
    }
    onSelectRecord?.({ param: clean, values: next, serialized: joined });
  }

  function clearMultiOptions(ms: MultiSelectFilterWidgetProps): void {
    selectedMultiValues = [];
    const clean = cleanParamName(ms.param);
    if (clean) {
      onSubmitValues?.({ [clean]: '' });
    }
    onSelectRecord?.({ param: clean, values: [], serialized: '' });
  }

  function decideApprovalGate(ag: ApprovalGateWidgetProps, verdict: 'approved' | 'rejected'): void {
    if (approvalDecision !== 'pending') return;
    approvalDecision = verdict;
    const clean = cleanParamName(ag.param);
    const emitted =
      verdict === 'approved' ? (ag.approveValue ?? 'approved') : (ag.rejectValue ?? 'rejected');
    if (clean) {
      onSubmitValues?.({ [clean]: emitted });
    }
    onSelectRecord?.({ title: ag.title, decision: verdict, value: emitted });
  }

  function triggerSloAction(slo: SloBurnCardWidgetProps): void {
    const clean = cleanParamName(slo.actionParam);
    const nextVal = slo.actionValue ?? slo.service ?? slo.title;
    if (clean) {
      onSubmitValues?.({ [clean]: nextVal });
    }
    onSelectRecord?.({ title: slo.title, action: slo.actionLabel ?? 'inspect', value: nextVal });
  }

  function selectRunbookStep(
    rb: RunbookStepListWidgetProps,
    step: RunbookStepListWidgetProps['steps'][number],
  ): void {
    selectedRunbookStepId = step.id;
    const clean = cleanParamName(rb.param);
    if (clean) {
      onSubmitValues?.({ [clean]: step.id });
    }
    onSelectRecord?.({
      id: step.id,
      title: step.title,
      status: step.status,
      ...(step.command ? { command: step.command } : {}),
    });
  }

  function riskBadgeClass(risk: 'low' | 'medium' | 'high' | undefined): string {
    if (risk === 'high') return 'bg-destructive/15 text-destructive';
    if (risk === 'medium') return 'bg-warning/15 text-warning';
    return 'bg-primary/12 text-primary';
  }

  function sloToneClasses(tone: 'success' | 'warning' | 'danger'): {
    readonly badge: string;
    readonly bar: string;
  } {
    if (tone === 'danger') {
      return { badge: 'bg-destructive/15 text-destructive', bar: 'bg-destructive' };
    }
    if (tone === 'warning') {
      return { badge: 'bg-warning/15 text-warning', bar: 'bg-warning' };
    }
    return { badge: 'bg-success/15 text-success', bar: 'bg-success' };
  }

  function runbookStepBadgeClass(status: 'pending' | 'active' | 'done' | 'blocked'): string {
    switch (status) {
      case 'done':
        return 'bg-success/15 text-success';
      case 'active':
        return 'bg-primary/15 text-primary';
      case 'blocked':
        return 'bg-destructive/15 text-destructive';
      default:
        return 'bg-muted text-muted-foreground';
    }
  }
</script>

{#if widgetType === 'multi-select-filter'}
  {@const ms = props as unknown as MultiSelectFilterWidgetProps}
  <section
    class="flex flex-col gap-2 rounded-[4px] border border-border bg-card px-3.5 py-3 text-foreground"
    data-surface-widget="multi-select-filter"
    data-widget-id={widgetId}
    data-testid="surface-multi-select-filter-{widgetId}"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <span class="text-xs font-semibold text-foreground">{ms.label}</span>
        <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
          {selectedMultiValues.length}/{ms.options.length}
        </span>
        {#if ms.badge}
          <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 text-[11px] font-medium text-primary">
            {ms.badge}
          </span>
        {/if}
      </div>
      {#if ms.allowClear !== false && selectedMultiValues.length > 0}
        <button
          type="button"
          data-testid="surface-multi-select-clear-{widgetId}"
          class="cursor-pointer rounded-[2px] border-0 bg-transparent px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => clearMultiOptions(ms)}
        >
          Clear
        </button>
      {/if}
    </div>
    <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label={ms.label}>
      {#each ms.options as opt (`${opt.value}`)}
        {@const checked = selectedMultiValues.includes(opt.value)}
        <button
          type="button"
          aria-pressed={checked}
          data-testid="surface-multi-select-option-{widgetId}-{opt.value}"
          class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 text-xs transition-colors {checked
            ? 'border-primary bg-primary/12 font-medium text-primary'
            : 'border-transparent bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground'}"
          onclick={() => toggleMultiOption(ms, opt.value)}
        >
          <span>{opt.label}</span>
          {#if opt.count !== undefined}
            <span class="tabular-nums opacity-75">({opt.count})</span>
          {/if}
        </button>
      {/each}
    </div>
  </section>

{:else if widgetType === 'approval-gate'}
  {@const ag = props as unknown as ApprovalGateWidgetProps}
  {@const risk = ag.riskLevel ?? 'medium'}
  <section
    class="flex flex-col gap-3 rounded-[4px] border bg-card p-4 text-foreground {approvalDecision === 'pending' && risk === 'high'
      ? 'border-destructive/50'
      : approvalDecision === 'pending' && risk === 'medium'
        ? 'border-warning/50'
        : 'border-border'}"
    data-surface-widget="approval-gate"
    data-widget-id={widgetId}
    data-decision={approvalDecision}
    data-testid="surface-approval-gate-{widgetId}"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="m-0 text-sm font-semibold text-foreground">{ag.title}</h3>
          {#if ag.scope}
            <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {ag.scope}
            </code>
          {/if}
        </div>
        {#if ag.summary}
          <p class="m-0 text-xs text-muted-foreground">{ag.summary}</p>
        {/if}
        {#if ag.requester}
          <span class="block text-[11px] text-muted-foreground">Requested by {ag.requester}</span>
        {/if}
      </div>
      <span class="shrink-0 rounded-[2px] px-2 py-0.5 text-[11px] font-medium uppercase {riskBadgeClass(risk)}">
        {risk} risk
      </span>
    </header>

    {#if ag.impacts && ag.impacts.length > 0}
      <dl class="m-0 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {#each ag.impacts as imp (imp.label)}
          <div class="rounded-[2px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/40 px-2.5 py-1.5">
            <dt class="text-[11px] text-muted-foreground">{imp.label}</dt>
            <dd class="m-0 mt-0.5 truncate text-xs font-medium text-foreground {imp.mono ? 'font-mono tabular-nums' : ''}">
              {imp.value}
            </dd>
          </div>
        {/each}
      </dl>
    {/if}

    <div class="flex items-center justify-end gap-2 border-t border-border pt-2.5">
      {#if approvalDecision === 'pending'}
        <button
          type="button"
          data-testid="surface-approval-reject-{widgetId}"
          class="inline-flex h-7 cursor-pointer items-center rounded-[2px] border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={() => decideApprovalGate(ag, 'rejected')}
        >
          {ag.rejectLabel ?? 'Reject'}
        </button>
        <button
          type="button"
          data-testid="surface-approval-approve-{widgetId}"
          class="inline-flex h-7 cursor-pointer items-center rounded-[2px] border-0 px-3 text-xs font-medium transition-opacity hover:opacity-90 {risk === 'high'
            ? 'bg-destructive text-destructive-foreground'
            : 'bg-primary text-primary-foreground'}"
          onclick={() => decideApprovalGate(ag, 'approved')}
        >
          {ag.approveLabel ?? 'Approve'}
        </button>
      {:else}
        <span
          data-testid="surface-approval-verdict-{widgetId}"
          class="inline-flex items-center rounded-[2px] px-2.5 py-1 text-xs font-medium {approvalDecision === 'approved'
            ? 'bg-success/15 text-success'
            : 'bg-destructive/15 text-destructive'}"
        >
          {approvalDecision === 'approved' ? 'Approved' : 'Rejected'}
        </span>
      {/if}
    </div>
  </section>

{:else if widgetType === 'slo-burn-card'}
  {@const slo = props as unknown as SloBurnCardWidgetProps}
  {@const burn = computeSloBurnSummary(slo)}
  {@const toneCls = sloToneClasses(burn.tone)}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="slo-burn-card"
    data-widget-id={widgetId}
    data-slo-status={burn.status}
    data-testid="surface-slo-burn-card-{widgetId}"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0 space-y-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h3 class="m-0 text-sm font-semibold text-foreground">{slo.title}</h3>
          {#if slo.service}
            <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {slo.service}
            </code>
          {/if}
        </div>
        <span class="block text-xs text-muted-foreground">
          Target {slo.sloTargetPercent}%{slo.windowLabel ? ` · ${slo.windowLabel}` : ''}
        </span>
      </div>
      <span class="rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase {toneCls.badge}">
        {burn.status}
      </span>
    </header>

    <div class="space-y-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="text-muted-foreground">Error Budget Remaining</span>
        <strong class="font-mono tabular-nums text-foreground" data-testid="surface-slo-budget-{widgetId}">
          {burn.clampedBudgetPercent}%
        </strong>
      </div>
      <div class="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={burn.clampedBudgetPercent} aria-valuemin={0} aria-valuemax={100}>
        <div class="h-full rounded-full transition-[width] duration-150 {toneCls.bar}" style="width: {burn.clampedBudgetPercent}%"></div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div class="rounded-[2px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/40 px-2.5 py-1.5">
        <span class="block text-[11px] text-muted-foreground">1h Burn Rate</span>
        <strong class="font-mono text-xs font-semibold tabular-nums text-foreground">{slo.burnRate1h}x</strong>
      </div>
      <div class="rounded-[2px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/40 px-2.5 py-1.5">
        <span class="block text-[11px] text-muted-foreground">6h Burn Rate</span>
        <strong class="font-mono text-xs font-semibold tabular-nums text-foreground">{slo.burnRate6h}x</strong>
      </div>
    </div>

    {#if slo.actionLabel}
      <div class="flex justify-end border-t border-border pt-2.5">
        <button
          type="button"
          data-testid="surface-slo-action-{widgetId}"
          class="cursor-pointer rounded-[2px] border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={() => triggerSloAction(slo)}
        >
          {slo.actionLabel}
        </button>
      </div>
    {/if}
  </section>

{:else if widgetType === 'runbook-step-list'}
  {@const rb = props as unknown as RunbookStepListWidgetProps}
  {@const doneCount = rb.steps.filter((s) => s.status === 'done').length}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="runbook-step-list"
    data-widget-id={widgetId}
    data-testid="surface-runbook-step-list-{widgetId}"
  >
    <header class="flex items-start justify-between gap-2">
      <div class="min-w-0 space-y-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{rb.title}</h3>
        {#if rb.subtitle}
          <p class="m-0 text-xs text-muted-foreground">{rb.subtitle}</p>
        {/if}
      </div>
      <span class="shrink-0 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
        {doneCount}/{rb.steps.length}
      </span>
    </header>

    <ol class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rb.steps as step, idx (step.id)}
        {@const isCurrent = selectedRunbookStepId === step.id}
        <li>
          <button
            type="button"
            data-testid="surface-runbook-step-{widgetId}-{step.id}"
            data-step-status={step.status}
            class="flex w-full cursor-pointer flex-col gap-1.5 rounded-[2px] border p-2.5 text-start transition-colors {isCurrent
              ? 'border-primary bg-primary/8'
              : 'border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 hover:bg-[var(--svadmin-fill-2,var(--muted))]/60'}"
            onclick={() => selectRunbookStep(rb, step)}
          >
            <div class="flex w-full flex-wrap items-center justify-between gap-2 text-xs">
              <span class="flex min-w-0 items-center gap-2">
                <span class="inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
                  {idx + 1}
                </span>
                <span class="font-medium text-foreground {step.status === 'done' ? 'line-through opacity-75' : ''}">
                  {step.title}
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-1.5">
                {#if step.owner}
                  <span class="text-[11px] text-muted-foreground">@{step.owner}</span>
                {/if}
                {#if step.eta}
                  <span class="font-mono text-[11px] tabular-nums text-muted-foreground">{step.eta}</span>
                {/if}
                <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {runbookStepBadgeClass(step.status)}">
                  {step.status}
                </span>
              </span>
            </div>
            {#if step.command}
              <code class="block w-full overflow-x-auto rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1 font-mono text-[11px] text-foreground">
                {step.command}
              </code>
            {/if}
          </button>
        </li>
      {/each}
    </ol>
  </section>
{/if}
