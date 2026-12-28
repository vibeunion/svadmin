<script module lang="ts">
  export type PulsarTopicBookkeeperQuorumPosture =
    | 'bookie-quorum-dedup-hold-hardened'
    | 'striped-quorum-or-no-dedup-watch'
    | 'ack1-dataloss-or-evict-backlog-risk'
    | 'invalid';

  export interface PulsarTopicBookkeeperQuorumPresetOption {
    readonly label: string;
    readonly pulsarSpec: string;
  }

  export interface PulsarTopicBookkeeperQuorumInspectResult {
    readonly valid: boolean;
    readonly posture: PulsarTopicBookkeeperQuorumPosture;
    readonly topicNamespace: string;
    readonly ensembleSize: number;
    readonly writeQuorum: number;
    readonly ackQuorum: number;
    readonly deduplicationEnabled: boolean;
    readonly backlogQuotaRetentionPolicy:
      | 'producer_request_hold'
      | 'producer_exception'
      | 'consumer_backlog_eviction';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_PULSAR_TOPIC_BOOKKEEPER_QUORUM_PRESETS: readonly PulsarTopicBookkeeperQuorumPresetOption[] =
    [
      {
        label: 'Hardened BookKeeper 3/3/2 Quorum (Broker Dedup + Producer Hold)',
        pulsarSpec:
          'topicNamespace=persistent.payments/ledger-events; ensembleSize=3; writeQuorum=3; ackQuorum=2; deduplicationEnabled=true; backlogQuotaRetentionPolicy=producer_request_hold',
      },
      {
        label: 'Striped 5/3/2 Ensemble Without Broker Deduplication Watch',
        pulsarSpec:
          'topicNamespace=persistent.telemetry/metrics-bus; ensembleSize=5; writeQuorum=3; ackQuorum=2; deduplicationEnabled=false; backlogQuotaRetentionPolicy=producer_exception',
      },
      {
        label: 'AckQuorum=1 Ledger Loss & Consumer Backlog Eviction Risk',
        pulsarSpec:
          'topicNamespace=persistent.legacy/firehose; ensembleSize=2; writeQuorum=2; ackQuorum=1; deduplicationEnabled=false; backlogQuotaRetentionPolicy=consumer_backlog_eviction',
      },
    ];

  export function inspectPulsarTopicBookkeeperQuorumPolicySpec(
    raw: string | null | undefined,
  ): PulsarTopicBookkeeperQuorumInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      topicNamespace = '',
    ): PulsarTopicBookkeeperQuorumInspectResult => ({
      valid: false,
      posture: 'invalid',
      topicNamespace,
      ensembleSize: 0,
      writeQuorum: 0,
      ackQuorum: 0,
      deduplicationEnabled: true,
      backlogQuotaRetentionPolicy: 'producer_request_hold',
      error,
    });
    if (!trimmed) {
      return invalidBase('Apache Pulsar BookKeeper quorum policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Pulsar BookKeeper quorum policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Pulsar BookKeeper quorum policy spec.`,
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
        return invalidBase(`Malformed Pulsar directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return invalidBase(`Invalid Pulsar directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const topicNamespace = kv['topicNamespace'] ?? '';
    const ensembleSize = Number(kv['ensembleSize'] ?? NaN);
    const writeQuorum = Number(kv['writeQuorum'] ?? NaN);
    const ackQuorum = Number(kv['ackQuorum'] ?? NaN);
    const dedupRaw = kv['deduplicationEnabled'] ?? '';
    const retentionRaw = kv['backlogQuotaRetentionPolicy'] ?? '';

    const validRetention = [
      'producer_request_hold',
      'producer_exception',
      'consumer_backlog_eviction',
    ] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9._/-]{0,125}[a-z0-9])?$/u.test(topicNamespace) ||
      !Number.isInteger(ensembleSize) ||
      ensembleSize < 1 ||
      ensembleSize > 9 ||
      !Number.isInteger(writeQuorum) ||
      writeQuorum < 1 ||
      writeQuorum > ensembleSize ||
      !Number.isInteger(ackQuorum) ||
      ackQuorum < 1 ||
      ackQuorum > writeQuorum ||
      (dedupRaw !== 'true' && dedupRaw !== 'false') ||
      !(validRetention as readonly string[]).includes(retentionRaw)
    ) {
      return invalidBase(
        'Pulsar BookKeeper spec requires topicNamespace, ensembleSize>=writeQuorum>=ackQuorum (1..9), deduplicationEnabled=true|false, and backlogQuotaRetentionPolicy=producer_request_hold|producer_exception|consumer_backlog_eviction.',
        topicNamespace,
      );
    }

    const deduplicationEnabled = dedupRaw === 'true';
    const backlogQuotaRetentionPolicy =
      retentionRaw as PulsarTopicBookkeeperQuorumInspectResult['backlogQuotaRetentionPolicy'];

    if (
      ensembleSize < 3 ||
      writeQuorum < 2 ||
      ackQuorum < 2 ||
      backlogQuotaRetentionPolicy === 'consumer_backlog_eviction'
    ) {
      return {
        valid: true,
        posture: 'ack1-dataloss-or-evict-backlog-risk',
        topicNamespace,
        ensembleSize,
        writeQuorum,
        ackQuorum,
        deduplicationEnabled,
        backlogQuotaRetentionPolicy,
      };
    }

    if (
      !deduplicationEnabled ||
      ensembleSize > writeQuorum ||
      ackQuorum < Math.ceil((writeQuorum + 1) / 2)
    ) {
      return {
        valid: true,
        posture: 'striped-quorum-or-no-dedup-watch',
        topicNamespace,
        ensembleSize,
        writeQuorum,
        ackQuorum,
        deduplicationEnabled,
        backlogQuotaRetentionPolicy,
      };
    }

    return {
      valid: true,
      posture: 'bookie-quorum-dedup-hold-hardened',
      topicNamespace,
      ensembleSize,
      writeQuorum,
      ackQuorum,
      deduplicationEnabled,
      backlogQuotaRetentionPolicy,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PulsarTopicBookkeeperQuorumPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PulsarTopicBookkeeperQuorumPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((pulsarSpec: string, analysis: PulsarTopicBookkeeperQuorumInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'topicNamespace=persistent.payments/ledger-events; ensembleSize=3; writeQuorum=3; ackQuorum=2; deduplicationEnabled=true; backlogQuotaRetentionPolicy=producer_request_hold',
    ),
    presets = DEFAULT_PULSAR_TOPIC_BOOKKEEPER_QUORUM_PRESETS,
    placeholder = 'topicNamespace=persistent.payments/ledger-events; ensembleSize=3; writeQuorum=3; ackQuorum=2; deduplicationEnabled=true; backlogQuotaRetentionPolicy=producer_request_hold',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PulsarTopicBookkeeperQuorumPolicyInputProps = $props();

  const analysis = $derived(inspectPulsarTopicBookkeeperQuorumPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectPulsarTopicBookkeeperQuorumPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: PulsarTopicBookkeeperQuorumPosture): string {
    if (p === 'bookie-quorum-dedup-hold-hardened') return 'bg-success/15 text-success';
    if (p === 'striped-quorum-or-no-dedup-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PulsarTopicBookkeeperQuorumPosture): string {
    if (p === 'bookie-quorum-dedup-hold-hardened') return 'PULSAR BOOKIE QUORUM HARDENED';
    if (p === 'striped-quorum-or-no-dedup-watch') return 'STRIPED / NO-DEDUP WATCH';
    if (p === 'ack1-dataloss-or-evict-backlog-risk') return 'ACK=1 / BACKLOG EVICT RISK';
    return 'INVALID PULSAR SPEC';
  }
</script>

<div
  class={cn('svadmin-pulsar-bookkeeper-quorum-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PulsarTopicBookkeeperQuorumPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-pulsar-bookkeeper-quorum-input-field"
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
      data-testid="svadmin-pulsar-bookkeeper-quorum-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-pulsar-bookkeeper-quorum-meta">
      {#if analysis.valid}
        {analysis.topicNamespace} · E/Qw/Qa={analysis.ensembleSize}/{analysis.writeQuorum}/{analysis.ackQuorum} · dedup={analysis.deduplicationEnabled} · quota={analysis.backlogQuotaRetentionPolicy}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-pulsar-bookkeeper-quorum-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.pulsarSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
