<script module lang="ts">
  export type NatsJetstreamRaftMirrorAckPosture =
    | 'nats-jetstream-raft-quorum-explicit-ack-dedup-hardened'
    | 'memory-backend-or-high-ack-pending-redelivery-watch'
    | 'single-replica-noack-or-domain-colocation-loss-risk'
    | 'invalid';

  export interface NatsJetstreamRaftPresetOption {
    readonly label: string;
    readonly natsSpec: string;
  }

  export interface NatsJetstreamRaftInspectResult {
    readonly valid: boolean;
    readonly posture: NatsJetstreamRaftMirrorAckPosture;
    readonly streamProfile: string;
    readonly storageBackend: 'file' | 'memory';
    readonly raftReplicas: 1 | 3 | 5;
    readonly ackPolicy: 'explicit' | 'all' | 'none';
    readonly dedupWindowSec: number;
    readonly maxAckPending: number;
    readonly enforcePlacementDomainAntiAffinity: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_STORAGE = new Set(['file', 'memory']);
  const ALLOWED_ACK = new Set(['explicit', 'all', 'none']);
  const ALLOWED_REPLICAS = new Set([1, 3, 5]);

  export const DEFAULT_NATS_JETSTREAM_RAFT_MIRROR_ACK_PRESETS: readonly NatsJetstreamRaftPresetOption[] =
    [
      {
        label: 'Hardened NATS JetStream (File R3 Raft Quorum + Explicit Ack + 120s Msg-Id Dedup + Domain Anti-Affinity)',
        natsSpec:
          'streamProfile=js-orders-ledger-prod; storageBackend=file; raftReplicas=3; ackPolicy=explicit; dedupWindowSec=120; maxAckPending=2048; enforcePlacementDomainAntiAffinity=true',
      },
      {
        label: 'Memory Backend Volatility or High MaxAckPending Redelivery Storm Watch',
        natsSpec:
          'streamProfile=js-telemetry-fanout-stage; storageBackend=memory; raftReplicas=3; ackPolicy=all; dedupWindowSec=60; maxAckPending=16384; enforcePlacementDomainAntiAffinity=true',
      },
      {
        label: 'R1 Single-Replica / AckNone Data Loss & Colocated Domain Split-Brain Risk',
        natsSpec:
          'streamProfile=js-ephemeral-unsafe; storageBackend=memory; raftReplicas=1; ackPolicy=none; dedupWindowSec=30; maxAckPending=32768; enforcePlacementDomainAntiAffinity=false',
      },
    ];

  export function inspectNatsJetstreamRaftMirrorAckPolicySpec(
    raw: string | null | undefined,
  ): NatsJetstreamRaftInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      streamProfile = '',
    ): NatsJetstreamRaftInspectResult => ({
      valid: false,
      posture: 'invalid',
      streamProfile,
      storageBackend: 'file',
      raftReplicas: 3,
      ackPolicy: 'explicit',
      dedupWindowSec: 120,
      maxAckPending: 2048,
      enforcePlacementDomainAntiAffinity: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('NATS JetStream Raft & consumer ack policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('NATS JetStream policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in NATS JetStream policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed NATS JetStream directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid NATS JetStream directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const streamProfile = kv['streamProfile'] ?? '';
    const storageRaw = kv['storageBackend'] ?? '';
    const replicasNum = Number(kv['raftReplicas'] ?? NaN);
    const ackRaw = kv['ackPolicy'] ?? '';
    const dedupSec = Number(kv['dedupWindowSec'] ?? NaN);
    const maxPending = Number(kv['maxAckPending'] ?? NaN);
    const domainRaw = kv['enforcePlacementDomainAntiAffinity'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(streamProfile) ||
      !ALLOWED_STORAGE.has(storageRaw) ||
      !Number.isInteger(replicasNum) ||
      !ALLOWED_REPLICAS.has(replicasNum) ||
      !ALLOWED_ACK.has(ackRaw) ||
      !Number.isInteger(dedupSec) ||
      dedupSec < 30 ||
      dedupSec > 3600 ||
      !Number.isInteger(maxPending) ||
      maxPending < 64 ||
      maxPending > 65536 ||
      (domainRaw !== 'true' && domainRaw !== 'false')
    ) {
      return invalidBase(
        'NATS JetStream spec requires streamProfile, storageBackend=file|memory, raftReplicas=1|3|5, ackPolicy=explicit|all|none, dedupWindowSec (30..3600), maxAckPending (64..65536), and enforcePlacementDomainAntiAffinity=true|false.',
        streamProfile,
      );
    }

    const storageBackend = storageRaw as 'file' | 'memory';
    const raftReplicas = replicasNum as 1 | 3 | 5;
    const ackPolicy = ackRaw as 'explicit' | 'all' | 'none';
    const enforcePlacementDomainAntiAffinity = domainRaw === 'true';

    if (
      raftReplicas === 1 ||
      ackPolicy === 'none' ||
      !enforcePlacementDomainAntiAffinity
    ) {
      return {
        valid: true,
        posture: 'single-replica-noack-or-domain-colocation-loss-risk',
        streamProfile,
        storageBackend,
        raftReplicas,
        ackPolicy,
        dedupWindowSec: dedupSec,
        maxAckPending: maxPending,
        enforcePlacementDomainAntiAffinity,
      };
    }

    if (
      storageBackend === 'memory' ||
      ackPolicy === 'all' ||
      maxPending > 8192 ||
      dedupSec < 60
    ) {
      return {
        valid: true,
        posture: 'memory-backend-or-high-ack-pending-redelivery-watch',
        streamProfile,
        storageBackend,
        raftReplicas,
        ackPolicy,
        dedupWindowSec: dedupSec,
        maxAckPending: maxPending,
        enforcePlacementDomainAntiAffinity,
      };
    }

    return {
      valid: true,
      posture: 'nats-jetstream-raft-quorum-explicit-ack-dedup-hardened',
      streamProfile,
      storageBackend,
      raftReplicas,
      ackPolicy,
      dedupWindowSec: dedupSec,
      maxAckPending: maxPending,
      enforcePlacementDomainAntiAffinity,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface NatsJetstreamRaftMirrorAckPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly NatsJetstreamRaftPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((natsSpec: string, analysis: NatsJetstreamRaftInspectResult) => void)
      | undefined;
  }

  const DEFAULT_NATS_SPEC =
    'streamProfile=js-orders-ledger-prod; storageBackend=file; raftReplicas=3; ackPolicy=explicit; dedupWindowSec=120; maxAckPending=2048; enforcePlacementDomainAntiAffinity=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_NATS_SPEC),
    presets = DEFAULT_NATS_JETSTREAM_RAFT_MIRROR_ACK_PRESETS,
    placeholder = DEFAULT_NATS_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: NatsJetstreamRaftMirrorAckPolicyInputProps = $props();

  const analysis = $derived(inspectNatsJetstreamRaftMirrorAckPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectNatsJetstreamRaftMirrorAckPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: NatsJetstreamRaftMirrorAckPosture): string {
    if (p === 'nats-jetstream-raft-quorum-explicit-ack-dedup-hardened') return 'bg-success/15 text-success';
    if (p === 'memory-backend-or-high-ack-pending-redelivery-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: NatsJetstreamRaftMirrorAckPosture): string {
    if (p === 'nats-jetstream-raft-quorum-explicit-ack-dedup-hardened') return 'JETSTREAM RAFT HARDENED';
    if (p === 'memory-backend-or-high-ack-pending-redelivery-watch') return 'MEM / ACK-PENDING WATCH';
    if (p === 'single-replica-noack-or-domain-colocation-loss-risk') return 'R1 / NO-ACK LOSS RISK';
    return 'INVALID JETSTREAM SPEC';
  }
</script>

<div
  class={cn('svadmin-nats-jetstream-raft-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="NatsJetstreamRaftMirrorAckPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-nats-jetstream-raft-input-field"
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
      data-testid="svadmin-nats-jetstream-raft-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="NATS JetStream presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.natsSpec)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  {#if !analysis.valid && analysis.error}
    <p class="m-0 text-xs text-destructive" role="alert">{analysis.error}</p>
  {:else if analysis.valid}
    <p class="m-0 font-mono text-[11px] text-muted-foreground">
      stream={analysis.streamProfile} · storage={analysis.storageBackend} · R={analysis.raftReplicas} · ack={analysis.ackPolicy} · dedup={analysis.dedupWindowSec}s
    </p>
  {/if}
</div>
