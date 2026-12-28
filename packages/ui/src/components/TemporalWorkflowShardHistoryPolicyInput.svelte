<script module lang="ts">
  export type TemporalWorkflowShardHistoryPosture =
    | 'sharded-continueasnew-sticky-hardened'
    | 'high-event-ceiling-or-long-sticky-watch'
    | 'unbounded-history-or-low-shard-contention-risk'
    | 'invalid';

  export interface TemporalWorkflowShardHistoryPresetOption {
    readonly label: string;
    readonly temporalSpec: string;
  }

  export interface TemporalWorkflowShardHistoryInspectResult {
    readonly valid: boolean;
    readonly posture: TemporalWorkflowShardHistoryPosture;
    readonly namespacePool: string;
    readonly numHistoryShards: number;
    readonly maxHistoryEvents: number;
    readonly retentionDays: number;
    readonly stickyScheduleToStartTimeoutSec: number;
    readonly continueAsNewEnforced: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const VALID_SHARD_COUNTS = [256, 512, 1024, 2048, 4096, 8192, 16384] as const;

  export const DEFAULT_TEMPORAL_WORKFLOW_SHARD_HISTORY_PRESETS: readonly TemporalWorkflowShardHistoryPresetOption[] =
    [
      {
        label: 'Hardened 4096-Shard Continue-As-New & 5s Sticky Failover',
        temporalSpec:
          'namespacePool=payments-saga-prod; numHistoryShards=4096; maxHistoryEvents=10000; retentionDays=30; stickyScheduleToStartTimeoutSec=5; continueAsNewEnforced=true',
      },
      {
        label: 'High 25k Event Ceiling & 25s Sticky Cache Watch',
        temporalSpec:
          'namespacePool=fulfillment-batch-warm; numHistoryShards=2048; maxHistoryEvents=25000; retentionDays=90; stickyScheduleToStartTimeoutSec=25; continueAsNewEnforced=true',
      },
      {
        label: 'Low-Shard Lock Contention & Unbounded 50k Event Blob Risk',
        temporalSpec:
          'namespacePool=legacy-monolith-wf; numHistoryShards=256; maxHistoryEvents=50000; retentionDays=365; stickyScheduleToStartTimeoutSec=90; continueAsNewEnforced=false',
      },
    ];

  export function inspectTemporalWorkflowShardHistoryPolicySpec(
    raw: string | null | undefined,
  ): TemporalWorkflowShardHistoryInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      namespacePool = '',
    ): TemporalWorkflowShardHistoryInspectResult => ({
      valid: false,
      posture: 'invalid',
      namespacePool,
      numHistoryShards: 0,
      maxHistoryEvents: 0,
      retentionDays: 0,
      stickyScheduleToStartTimeoutSec: 0,
      continueAsNewEnforced: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Temporal shard & history policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Temporal shard & history policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Temporal shard & history policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Temporal directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,42}$/u.test(key) || !val) {
        return invalidBase(`Invalid Temporal directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const namespacePool = kv['namespacePool'] ?? '';
    const numHistoryShards = Number(kv['numHistoryShards'] ?? NaN);
    const maxHistoryEvents = Number(kv['maxHistoryEvents'] ?? NaN);
    const retentionDays = Number(kv['retentionDays'] ?? NaN);
    const stickyScheduleToStartTimeoutSec = Number(
      kv['stickyScheduleToStartTimeoutSec'] ?? NaN,
    );
    const continueRaw = kv['continueAsNewEnforced'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(namespacePool) ||
      !(VALID_SHARD_COUNTS as readonly number[]).includes(numHistoryShards) ||
      !Number.isInteger(maxHistoryEvents) ||
      maxHistoryEvents < 1000 ||
      maxHistoryEvents > 50000 ||
      !Number.isInteger(retentionDays) ||
      retentionDays < 1 ||
      retentionDays > 365 ||
      !Number.isInteger(stickyScheduleToStartTimeoutSec) ||
      stickyScheduleToStartTimeoutSec < 1 ||
      stickyScheduleToStartTimeoutSec > 120 ||
      (continueRaw !== 'true' && continueRaw !== 'false')
    ) {
      return invalidBase(
        'Temporal spec requires namespacePool, numHistoryShards (256..16384 power-of-2), maxHistoryEvents (1000..50000), retentionDays (1..365), stickyScheduleToStartTimeoutSec (1..120), and continueAsNewEnforced=true|false.',
        namespacePool,
      );
    }

    const continueAsNewEnforced = continueRaw === 'true';

    if (
      !continueAsNewEnforced ||
      numHistoryShards < 1024 ||
      maxHistoryEvents > 35000 ||
      stickyScheduleToStartTimeoutSec > 45
    ) {
      return {
        valid: true,
        posture: 'unbounded-history-or-low-shard-contention-risk',
        namespacePool,
        numHistoryShards,
        maxHistoryEvents,
        retentionDays,
        stickyScheduleToStartTimeoutSec,
        continueAsNewEnforced,
      };
    }

    if (
      numHistoryShards < 4096 ||
      maxHistoryEvents > 15000 ||
      retentionDays > 60 ||
      stickyScheduleToStartTimeoutSec > 10
    ) {
      return {
        valid: true,
        posture: 'high-event-ceiling-or-long-sticky-watch',
        namespacePool,
        numHistoryShards,
        maxHistoryEvents,
        retentionDays,
        stickyScheduleToStartTimeoutSec,
        continueAsNewEnforced,
      };
    }

    return {
      valid: true,
      posture: 'sharded-continueasnew-sticky-hardened',
      namespacePool,
      numHistoryShards,
      maxHistoryEvents,
      retentionDays,
      stickyScheduleToStartTimeoutSec,
      continueAsNewEnforced,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface TemporalWorkflowShardHistoryPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly TemporalWorkflowShardHistoryPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((temporalSpec: string, analysis: TemporalWorkflowShardHistoryInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'namespacePool=payments-saga-prod; numHistoryShards=4096; maxHistoryEvents=10000; retentionDays=30; stickyScheduleToStartTimeoutSec=5; continueAsNewEnforced=true',
    ),
    presets = DEFAULT_TEMPORAL_WORKFLOW_SHARD_HISTORY_PRESETS,
    placeholder = 'namespacePool=payments-saga-prod; numHistoryShards=4096; maxHistoryEvents=10000; retentionDays=30; stickyScheduleToStartTimeoutSec=5; continueAsNewEnforced=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: TemporalWorkflowShardHistoryPolicyInputProps = $props();

  const analysis = $derived(inspectTemporalWorkflowShardHistoryPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectTemporalWorkflowShardHistoryPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: TemporalWorkflowShardHistoryPosture): string {
    if (p === 'sharded-continueasnew-sticky-hardened') return 'bg-success/15 text-success';
    if (p === 'high-event-ceiling-or-long-sticky-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: TemporalWorkflowShardHistoryPosture): string {
    if (p === 'sharded-continueasnew-sticky-hardened') return 'TEMPORAL SHARD HARDENED';
    if (p === 'high-event-ceiling-or-long-sticky-watch') return 'EVENT CEILING / STICKY WATCH';
    if (p === 'unbounded-history-or-low-shard-contention-risk') return 'HISTORY BLOB / SHARD RISK';
    return 'INVALID TEMPORAL SPEC';
  }
</script>

<div
  class={cn('svadmin-temporal-workflow-shard-history-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="TemporalWorkflowShardHistoryPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-temporal-workflow-shard-history-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-none transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-temporal-workflow-shard-history-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-temporal-workflow-shard-history-meta">
      {#if analysis.valid}
        {analysis.namespacePool} · shards={analysis.numHistoryShards} · maxEvents={analysis.maxHistoryEvents} · retention={analysis.retentionDays}d · sticky={analysis.stickyScheduleToStartTimeoutSec}s · continueAsNew={analysis.continueAsNewEnforced}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-temporal-workflow-shard-history-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.temporalSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
