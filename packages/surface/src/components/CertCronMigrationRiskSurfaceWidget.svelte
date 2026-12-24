<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    classifyRiskSeverityBand,
    computeCertificateExpirySummary,
    computeCronJobScheduleSummary,
    computeMigrationHistorySummary,
    computeRiskMatrixSummary,
  } from '../cert-cron-migration-risk-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCertId = $state('');
  let certFilter = $state<'all' | 'valid' | 'expiring-soon' | 'expired'>('all');
  let selectedMigrationVersion = $state('');
  let migrationFilter = $state<'all' | 'applied' | 'pending' | 'drifted'>('all');
  let selectedRiskId = $state('');
  let riskFilter = $state<'all' | 'critical' | 'high'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function certStatusBadgeClass(status: string): string {
    if (status === 'valid') return 'bg-success/15 text-success';
    if (status === 'expiring-soon') return 'bg-warning/15 text-warning';
    if (status === 'expired' || status === 'revoked') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function cronStatusBadgeClass(status: string): string {
    if (status === 'succeeded') return 'bg-success/15 text-success';
    if (status === 'running') return 'bg-info/15 text-info';
    if (status === 'failed' || status === 'missed') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function migrationStatusBadgeClass(status: string): string {
    if (status === 'applied') return 'bg-success/15 text-success';
    if (status === 'running' || status === 'pending') return 'bg-info/15 text-info';
    if (status === 'drifted') return 'bg-warning/15 text-warning';
    if (status === 'failed') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function riskBandBadgeClass(band: string): string {
    if (band === 'critical') return 'bg-destructive/15 text-destructive';
    if (band === 'high') return 'bg-warning/15 text-warning';
    if (band === 'medium') return 'bg-info/15 text-info';
    return 'bg-success/15 text-success';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'certificate-expiry-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawCertificates = Array.isArray(props['certificates'])
    ? props['certificates'].filter(
        (
          c,
        ): c is {
          id: string;
          domain: string;
          issuer: string;
          protocol: 'tls' | 'mtls' | 'saml' | 'codesign';
          daysRemaining: number;
          autoRenew?: boolean;
          status: 'valid' | 'expiring-soon' | 'expired' | 'revoked';
        } =>
          Boolean(
            c &&
              typeof c === 'object' &&
              typeof (c as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeCertificateExpirySummary(rawCertificates)}
  {@const visibleCertificates =
    certFilter === 'all'
      ? rawCertificates
      : certFilter === 'expired'
        ? rawCertificates.filter((c) => c.status === 'expired' || c.status === 'revoked')
        : rawCertificates.filter((c) => c.status === certFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="certificate-expiry-table"
    data-widget-id={widgetId}
    data-testid="surface-certificate-expiry-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Certificate status filter">
        {#each [['all', 'ALL'], ['valid', 'VALID'], ['expiring-soon', 'EXPIRING'], ['expired', 'EXPIRED']] as [fKey, fLabel] (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={certFilter === fKey}
            data-testid="surface-cert-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors {certFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              certFilter = fKey as 'all' | 'valid' | 'expiring-soon' | 'expired';
            }}
          >
            {fLabel}
          </button>
        {/each}
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
      <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.validCount}/{summary.totalCertificates} valid</span>
      {#if summary.expiringSoonCount > 0}
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.expiringSoonCount} expiring</span>
      {/if}
      {#if summary.expiredOrRevokedCount > 0}
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.expiredOrRevokedCount} expired/revoked</span>
      {/if}
      {#if summary.manualRenewRiskCount > 0}
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.manualRenewRiskCount} manual renew</span>
      {/if}
    </div>

    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Domain / Issuer</th>
            <th class="px-2.5 py-2 text-start font-medium">Protocol</th>
            <th class="px-2.5 py-2 text-start font-medium">Status</th>
            <th class="px-2.5 py-2 text-end font-medium">Days / Renewal</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each visibleCertificates as cert (cert.id)}
            {@const isSelected = selectedCertId === cert.id}
            <tr class={isSelected ? 'bg-primary/6' : 'bg-background'}>
              <td class="px-2.5 py-2">
                <button
                  type="button"
                  disabled={!hasParam}
                  data-testid="surface-cert-row-{widgetId}-{cert.id}"
                  class="flex flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-start {hasParam ? 'cursor-pointer hover:text-primary' : 'cursor-default'}"
                  onclick={() => {
                    if (!hasParam) return;
                    selectedCertId = cert.id;
                    emitParam(props['param'], cert.id);
                  }}
                >
                  <span class="font-mono text-xs font-semibold text-foreground">{cert.domain}</span>
                  <span class="text-[10px] text-muted-foreground">{cert.issuer}</span>
                </button>
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-foreground">{cert.protocol}</span>
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase {certStatusBadgeClass(cert.status)}">
                  {cert.status}
                </span>
              </td>
              <td class="px-2.5 py-2 text-end font-mono text-[11px] tabular-nums">
                <span class={cert.daysRemaining <= 14 ? 'font-semibold text-destructive' : 'text-foreground'}>{cert.daysRemaining}d</span>
                <span class="ms-1.5 text-[10px] text-muted-foreground">{cert.autoRenew === false ? 'manual' : 'auto'}</span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'cron-job-schedule-card'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawJobs = Array.isArray(props['jobs'])
    ? props['jobs'].filter(
        (
          j,
        ): j is {
          id: string;
          name: string;
          schedule: string;
          status: 'succeeded' | 'running' | 'failed' | 'missed' | 'paused';
          lastDurationMs?: number;
          nextRun?: string;
          consecutiveFailures?: number;
        } =>
          Boolean(
            j &&
              typeof j === 'object' &&
              typeof (j as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeCronJobScheduleSummary(rawJobs)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="cron-job-schedule-card"
    data-widget-id={widgetId}
    data-testid="surface-cron-job-schedule-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.succeededCount}/{summary.totalJobs} ok</span>
        {#if summary.runningCount > 0}
          <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-info">{summary.runningCount} running</span>
        {/if}
        {#if summary.failedOrMissedCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.failedOrMissedCount} failed/missed</span>
        {/if}
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-cron-replay-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'replay_failed')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rawJobs as job (job.id)}
        <li
          data-testid="surface-cron-item-{widgetId}-{job.id}"
          class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-background p-2.5 text-xs"
        >
          <div class="flex flex-col gap-0.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-medium text-foreground">{job.name}</span>
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">{job.schedule}</code>
            </div>
            {#if job.nextRun || typeof job.lastDurationMs === 'number'}
              <span class="font-mono text-[10px] tabular-nums text-muted-foreground">
                {#if typeof job.lastDurationMs === 'number'}last {job.lastDurationMs}ms{/if}
                {#if job.nextRun} · next {job.nextRun}{/if}
              </span>
            {/if}
          </div>
          <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
            {#if typeof job.consecutiveFailures === 'number' && job.consecutiveFailures > 0}
              <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[10px] text-destructive">
                streak ×{job.consecutiveFailures}
              </span>
            {/if}
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {cronStatusBadgeClass(job.status)}">
              {job.status}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'migration-history-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawMigrations = Array.isArray(props['migrations'])
    ? props['migrations'].filter(
        (
          m,
        ): m is {
          version: string;
          name: string;
          checksum: string;
          status: 'applied' | 'pending' | 'running' | 'failed' | 'drifted';
          durationMs?: number;
          reversible?: boolean;
        } =>
          Boolean(
            m &&
              typeof m === 'object' &&
              typeof (m as Record<string, unknown>)['version'] === 'string',
          ),
      )
    : []}
  {@const summary = computeMigrationHistorySummary(rawMigrations)}
  {@const visibleMigrations =
    migrationFilter === 'all'
      ? rawMigrations
      : migrationFilter === 'pending'
        ? rawMigrations.filter((m) => m.status === 'pending' || m.status === 'running')
        : rawMigrations.filter((m) => m.status === migrationFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="migration-history-table"
    data-widget-id={widgetId}
    data-testid="surface-migration-history-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-success">
          {summary.appliedCount}/{summary.totalMigrations} applied
        </span>
        {#if summary.driftedCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-warning">
            {summary.driftedCount} drifted
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Migration status filter">
        {#each ['all', 'applied', 'pending', 'drifted'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={migrationFilter === st}
            data-testid="surface-migration-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {migrationFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              migrationFilter = st as 'all' | 'applied' | 'pending' | 'drifted';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleMigrations as mig (mig.version)}
        {@const isSelected = selectedMigrationVersion === mig.version}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-migration-row-{widgetId}-{mig.version}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedMigrationVersion = mig.version;
              emitParam(props['param'], mig.version);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">{mig.version}</code>
              <span class="font-medium text-foreground">{mig.name}</span>
              <code class="font-mono text-[10px] text-muted-foreground">{mig.checksum.slice(0, 15)}</code>
            </div>
            <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
              {#if mig.reversible === false}
                <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[10px] text-warning">one-way</span>
              {/if}
              {#if typeof mig.durationMs === 'number'}
                <span class="text-muted-foreground">{mig.durationMs}ms</span>
              {/if}
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {migrationStatusBadgeClass(mig.status)}">
                {mig.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'risk-matrix-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawRisks = Array.isArray(props['risks'])
    ? props['risks'].filter(
        (
          r,
        ): r is {
          id: string;
          title: string;
          category?: string;
          likelihood: number;
          impact: number;
          mitigationStatus: 'mitigated' | 'active' | 'accepted';
          owner?: string;
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeRiskMatrixSummary(rawRisks)}
  {@const visibleRisks =
    riskFilter === 'all'
      ? rawRisks
      : rawRisks.filter((r) => classifyRiskSeverityBand(r.likelihood, r.impact) === riskFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="risk-matrix-card"
    data-widget-id={widgetId}
    data-testid="surface-risk-matrix-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if summary.criticalCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-destructive">
            {summary.criticalCount} critical
          </span>
        {/if}
        {#if summary.highCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-warning">
            {summary.highCount} high
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Risk severity filter">
        {#each ['all', 'critical', 'high'] as band (band)}
          <button
            type="button"
            role="tab"
            aria-selected={riskFilter === band}
            data-testid="surface-risk-filter-{widgetId}-{band}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {riskFilter === band ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              riskFilter = band as 'all' | 'critical' | 'high';
            }}
          >
            {band}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRisks as risk (risk.id)}
        {@const score = risk.likelihood * risk.impact}
        {@const band = classifyRiskSeverityBand(risk.likelihood, risk.impact)}
        {@const isSelected = selectedRiskId === risk.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-risk-row-{widgetId}-{risk.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedRiskId = risk.id;
              emitParam(props['param'], risk.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              {#if risk.category}
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{risk.category}</span>
              {/if}
              <span class="font-medium text-foreground">{risk.title}</span>
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">L{risk.likelihood}×I{risk.impact}={score}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px] uppercase text-foreground">{risk.mitigationStatus}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {riskBandBadgeClass(band)}">
                {band}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
