<script module lang="ts">
  export type StrimziKafkaKraftNodepoolQuorumPosture =
    | 'kraft-dedicated-quorum-isr-cruisecontrol-hardened'
    | 'transient-urp-or-manual-rebalance-watch'
    | 'combined-role-or-single-voter-isr-loss-risk'
    | 'invalid';

  export interface StrimziKraftNodepoolPresetOption {
    readonly label: string;
    readonly strimziKraftPolicySpec: string;
  }

  export interface StrimziKraftNodepoolPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: StrimziKafkaKraftNodepoolQuorumPosture;
    readonly clusterNodepoolProfile: string;
    readonly kraftMode: 'enabled';
    readonly poolRoleSeparation: 'dedicated' | 'combined';
    readonly controllerVoterReplicas: number;
    readonly brokerReplicas: number;
    readonly defaultReplicationFactor: number;
    readonly minInsyncReplicas: number;
    readonly underReplicatedPartitions: number;
    readonly cruiseControlAutoRebalance: boolean;
    readonly drainCleanerEnabled: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_STRIMZI_KAFKA_KRAFT_NODEPOOL_QUORUM_PRESETS: readonly StrimziKraftNodepoolPresetOption[] =
    [
      {
        label:
          'Hardened CNCF Strimzi 0.45+/1.x KRaft (Dedicated 3-Voter Controller Pool + 6 Brokers RF=3/ISR=2 + CruiseControl AutoRebalance + DrainCleaner)',
        strimziKraftPolicySpec:
          'clusterNodepoolProfile=payments_kraft_prod; kraftMode=enabled; poolRoleSeparation=dedicated; controllerVoterReplicas=3; brokerReplicas=6; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=0; cruiseControlAutoRebalance=true; drainCleanerEnabled=true',
      },
      {
        label:
          'Planned Rolling Upgrade Transient URP & Manual CruiseControl Rebalance Watch',
        strimziKraftPolicySpec:
          'clusterNodepoolProfile=telemetry_kraft_rollout; kraftMode=enabled; poolRoleSeparation=dedicated; controllerVoterReplicas=3; brokerReplicas=4; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=2; cruiseControlAutoRebalance=false; drainCleanerEnabled=true',
      },
      {
        label:
          'Combined [controller,broker] Pool or min.insync.replicas=1 Quorum Starvation & Data Loss Risk',
        strimziKraftPolicySpec:
          'clusterNodepoolProfile=shared_pool_isr1_risk; kraftMode=enabled; poolRoleSeparation=combined; controllerVoterReplicas=1; brokerReplicas=3; defaultReplicationFactor=2; minInsyncReplicas=1; underReplicatedPartitions=5; cruiseControlAutoRebalance=false; drainCleanerEnabled=false',
      },
    ];

  export function inspectStrimziKafkaKraftNodepoolQuorumPolicySpec(
    raw: string | null | undefined,
  ): StrimziKraftNodepoolPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      clusterNodepoolProfile = '',
    ): StrimziKraftNodepoolPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      clusterNodepoolProfile,
      kraftMode: 'enabled',
      poolRoleSeparation: 'dedicated',
      controllerVoterReplicas: 3,
      brokerReplicas: 6,
      defaultReplicationFactor: 3,
      minInsyncReplicas: 2,
      underReplicatedPartitions: 0,
      cruiseControlAutoRebalance: true,
      drainCleanerEnabled: true,
      error,
    });

    if (!trimmed) {
      return invalidBase(
        'CNCF Strimzi 0.45+/1.x KafkaNodePool KRaft quorum & ISR durability policy specification is required.',
      );
    }
    const lower = trimmed.toLowerCase();
    for (const tok of FORBIDDEN_TOKENS) {
      if (lower.includes(tok)) {
        return invalidBase(`Forbidden prototype-pollution token "${tok}" rejected.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const seg of trimmed.split(';')) {
      const part = seg.trim();
      if (!part) continue;
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed policy segment "${part}" (expected key=value).`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!k || !v) {
        return invalidBase(`Empty key or value in segment "${part}".`);
      }
      kv[k] = v;
    }

    const profile = kv['clusterNodepoolProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase(
        'clusterNodepoolProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.',
      );
    }

    if (kv['kraftMode'] !== 'enabled') {
      return invalidBase(
        'Strimzi 0.46+/Kafka 4.0 removed ZooKeeper support; kraftMode must be enabled.',
        profile,
      );
    }

    const separation = kv['poolRoleSeparation'];
    if (separation !== 'dedicated' && separation !== 'combined') {
      return invalidBase('poolRoleSeparation must be dedicated or combined.', profile);
    }

    const voters = Number(kv['controllerVoterReplicas']);
    if (!Number.isInteger(voters) || voters < 1 || voters > 9 || voters % 2 === 0) {
      return invalidBase(
        'KRaft Raft majority quorum requires an odd controllerVoterReplicas count in {1,3,5,7,9} (even voter counts risk split-brain ties).',
        profile,
      );
    }

    const brokers = Number(kv['brokerReplicas']);
    const rf = Number(kv['defaultReplicationFactor']);
    const isr = Number(kv['minInsyncReplicas']);
    const urp = Number(kv['underReplicatedPartitions']);
    if (
      !Number.isInteger(brokers) ||
      brokers < 1 ||
      brokers > 500 ||
      !Number.isInteger(rf) ||
      rf < 1 ||
      rf > Math.min(7, brokers) ||
      !Number.isInteger(isr) ||
      isr < 1 ||
      isr > rf ||
      !Number.isInteger(urp) ||
      urp < 0 ||
      urp > 100000
    ) {
      return invalidBase(
        'Replication constraints require 1 <= minInsyncReplicas <= defaultReplicationFactor <= min(7, brokerReplicas) and underReplicatedPartitions >= 0.',
        profile,
      );
    }

    const ccRaw = kv['cruiseControlAutoRebalance'];
    const dcRaw = kv['drainCleanerEnabled'];
    if (
      (ccRaw !== 'true' && ccRaw !== 'false') ||
      (dcRaw !== 'true' && dcRaw !== 'false')
    ) {
      return invalidBase(
        'cruiseControlAutoRebalance and drainCleanerEnabled must be explicit booleans (true|false).',
        profile,
      );
    }
    const cruiseControlAutoRebalance = ccRaw === 'true';
    const drainCleanerEnabled = dcRaw === 'true';

    let posture: StrimziKafkaKraftNodepoolQuorumPosture =
      'kraft-dedicated-quorum-isr-cruisecontrol-hardened';
    if (separation === 'combined' || voters < 3 || rf < 3 || isr < 2 || urp > 3) {
      posture = 'combined-role-or-single-voter-isr-loss-risk';
    } else if (urp > 0 || !cruiseControlAutoRebalance || !drainCleanerEnabled) {
      posture = 'transient-urp-or-manual-rebalance-watch';
    }

    return {
      valid: true,
      posture,
      clusterNodepoolProfile: profile,
      kraftMode: 'enabled',
      poolRoleSeparation: separation,
      controllerVoterReplicas: voters,
      brokerReplicas: brokers,
      defaultReplicationFactor: rf,
      minInsyncReplicas: isr,
      underReplicatedPartitions: urp,
      cruiseControlAutoRebalance,
      drainCleanerEnabled,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface StrimziKafkaKraftNodepoolQuorumPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly StrimziKraftNodepoolPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((strimziKraftPolicySpec: string, analysis: StrimziKraftNodepoolPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_STRIMZI_SPEC =
    'clusterNodepoolProfile=payments_kraft_prod; kraftMode=enabled; poolRoleSeparation=dedicated; controllerVoterReplicas=3; brokerReplicas=6; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=0; cruiseControlAutoRebalance=true; drainCleanerEnabled=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_STRIMZI_SPEC),
    presets = DEFAULT_STRIMZI_KAFKA_KRAFT_NODEPOOL_QUORUM_PRESETS,
    placeholder = DEFAULT_STRIMZI_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: StrimziKafkaKraftNodepoolQuorumPolicyInputProps = $props();

  const analysis = $derived(inspectStrimziKafkaKraftNodepoolQuorumPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectStrimziKafkaKraftNodepoolQuorumPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: StrimziKafkaKraftNodepoolQuorumPosture): string {
    if (p === 'kraft-dedicated-quorum-isr-cruisecontrol-hardened') return 'bg-success/15 text-success';
    if (p === 'transient-urp-or-manual-rebalance-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: StrimziKafkaKraftNodepoolQuorumPosture): string {
    if (p === 'kraft-dedicated-quorum-isr-cruisecontrol-hardened') return 'STRIMZI KRAFT+ISR HARDENED';
    if (p === 'transient-urp-or-manual-rebalance-watch') return 'TRANSIENT URP / REBALANCE WATCH';
    if (p === 'combined-role-or-single-voter-isr-loss-risk') return 'COMBINED ROLE / ISR LOSS RISK';
    return 'INVALID STRIMZI KRAFT POLICY';
  }
</script>

<div
  class={cn('svadmin-strimzi-kraft-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="StrimziKafkaKraftNodepoolQuorumPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-strimzi-kraft-policy-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-hidden transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-strimzi-kraft-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF Strimzi KafkaNodePool KRaft quorum presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.strimziKraftPolicySpec)}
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
      pool={analysis.clusterNodepoolProfile} ({analysis.poolRoleSeparation}) · voters={analysis.controllerVoterReplicas} · brokers={analysis.brokerReplicas} · RF/ISR={analysis.defaultReplicationFactor}/{analysis.minInsyncReplicas} · URP={analysis.underReplicatedPartitions}
    </p>
  {/if}
</div>
