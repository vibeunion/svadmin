<script module lang="ts">
  export type KafkaTopicRetentionAclPosture =
    | 'quorum-acks-all-clean-election-scoped-acl-hardened'
    | 'single-broker-margin-or-extended-retention-watch'
    | 'data-loss-unclean-election-or-wildcard-acl-risk'
    | 'invalid';

  export interface KafkaTopicRetentionAclPresetOption {
    readonly label: string;
    readonly kafkaSpec: string;
  }

  export interface KafkaTopicRetentionAclInspectResult {
    readonly valid: boolean;
    readonly posture: KafkaTopicRetentionAclPosture;
    readonly topic: string;
    readonly replicationFactor: number;
    readonly minInsyncReplicas: number;
    readonly acks: 'all' | '1' | '0';
    readonly uncleanLeaderElection: boolean;
    readonly retentionHours: number;
    readonly principal: string;
    readonly error?: string | undefined;
  }

  export const DEFAULT_KAFKA_TOPIC_RETENTION_ACL_PRESETS: readonly KafkaTopicRetentionAclPresetOption[] =
    [
      {
        label: 'RF=3 ISR=2 acks=all Clean Election Scoped ACL Hardened',
        kafkaSpec:
          'topic=orders.settlement.v1; replicationFactor=3; minInsyncReplicas=2; acks=all; uncleanLeaderElection=false; retentionHours=168; principal=User:svc-settlement',
      },
      {
        label: 'RF==ISR Zero Broker Fault Margin / 60d Retention Watch',
        kafkaSpec:
          'topic=audit.events.archive; replicationFactor=3; minInsyncReplicas=3; acks=all; uncleanLeaderElection=false; retentionHours=1440; principal=User:svc-audit-sink',
      },
      {
        label: 'Unclean Election + Wildcard User:* ACL Data-Loss Risk',
        kafkaSpec:
          'topic=telemetry.raw; replicationFactor=1; minInsyncReplicas=1; acks=1; uncleanLeaderElection=true; retentionHours=-1; principal=User:*',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectKafkaTopicRetentionAclPolicySpec(
    rawInput: string,
  ): KafkaTopicRetentionAclInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        topic: '',
        replicationFactor: 0,
        minInsyncReplicas: 0,
        acks: 'all',
        uncleanLeaderElection: false,
        retentionHours: 0,
        principal: '',
        error:
          'Kafka topic durability & ACL spec is required (topic, replicationFactor, minInsyncReplicas, acks, uncleanLeaderElection, retentionHours, principal).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        topic: '',
        replicationFactor: 0,
        minInsyncReplicas: 0,
        acks: 'all',
        uncleanLeaderElection: false,
        retentionHours: 0,
        principal: '',
        error: 'Kafka topic policy rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          topic: '',
          replicationFactor: 0,
          minInsyncReplicas: 0,
          acks: 'all',
          uncleanLeaderElection: false,
          retentionHours: 0,
          principal: '',
          error: `Unsafe prototype token "${bad}" rejected in Kafka topic policy.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          topic: '',
          replicationFactor: 0,
          minInsyncReplicas: 0,
          acks: 'all',
          uncleanLeaderElection: false,
          retentionHours: 0,
          principal: '',
          error: `Malformed Kafka directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          topic: '',
          replicationFactor: 0,
          minInsyncReplicas: 0,
          acks: 'all',
          uncleanLeaderElection: false,
          retentionHours: 0,
          principal: '',
          error: `Invalid Kafka directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const topic = kv.get('topic') ?? '';
    const replicationFactor = Number(kv.get('replicationFactor') ?? NaN);
    const minInsyncReplicas = Number(kv.get('minInsyncReplicas') ?? NaN);
    const acks = kv.get('acks') ?? '';
    const uncleanRaw = kv.get('uncleanLeaderElection') ?? '';
    const retentionHours = Number(kv.get('retentionHours') ?? NaN);
    const principal = kv.get('principal') ?? '';

    if (
      !/^[A-Za-z0-9._-]{1,249}$/u.test(topic) ||
      topic === '.' ||
      topic === '..' ||
      !Number.isInteger(replicationFactor) ||
      replicationFactor < 1 ||
      replicationFactor > 15 ||
      !Number.isInteger(minInsyncReplicas) ||
      minInsyncReplicas < 1 ||
      minInsyncReplicas > replicationFactor ||
      (acks !== 'all' && acks !== '1' && acks !== '0') ||
      (uncleanRaw !== 'true' && uncleanRaw !== 'false') ||
      !Number.isInteger(retentionHours) ||
      (retentionHours !== -1 && (retentionHours < 1 || retentionHours > 87_600)) ||
      !principal.startsWith('User:') ||
      principal.length <= 5 ||
      /\s/u.test(principal)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        topic,
        replicationFactor: 0,
        minInsyncReplicas: 0,
        acks: 'all',
        uncleanLeaderElection: false,
        retentionHours: 0,
        principal,
        error:
          'Kafka spec requires valid topic, replicationFactor (1..15), minInsyncReplicas (1..RF), acks=all|1|0, uncleanLeaderElection=true|false, retentionHours (-1 or 1..87600), and User:<name> principal.',
      };
    }

    const uncleanLeaderElection = uncleanRaw === 'true';
    const wildcardPrincipal =
      principal === 'User:*' ||
      principal.toUpperCase() === 'USER:ANONYMOUS' ||
      principal.endsWith('*');

    if (
      uncleanLeaderElection ||
      acks !== 'all' ||
      minInsyncReplicas < 2 ||
      replicationFactor < 3 ||
      retentionHours === -1 ||
      wildcardPrincipal
    ) {
      return {
        valid: true,
        posture: 'data-loss-unclean-election-or-wildcard-acl-risk',
        topic,
        replicationFactor,
        minInsyncReplicas,
        acks,
        uncleanLeaderElection,
        retentionHours,
        principal,
      };
    }

    if (replicationFactor - minInsyncReplicas < 1 || retentionHours > 720) {
      return {
        valid: true,
        posture: 'single-broker-margin-or-extended-retention-watch',
        topic,
        replicationFactor,
        minInsyncReplicas,
        acks,
        uncleanLeaderElection,
        retentionHours,
        principal,
      };
    }

    return {
      valid: true,
      posture: 'quorum-acks-all-clean-election-scoped-acl-hardened',
      topic,
      replicationFactor,
      minInsyncReplicas,
      acks,
      uncleanLeaderElection,
      retentionHours,
      principal,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KafkaTopicRetentionAclPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KafkaTopicRetentionAclPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((kafkaSpec: string, analysis: KafkaTopicRetentionAclInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'topic=orders.settlement.v1; replicationFactor=3; minInsyncReplicas=2; acks=all; uncleanLeaderElection=false; retentionHours=168; principal=User:svc-settlement',
    ),
    presets = DEFAULT_KAFKA_TOPIC_RETENTION_ACL_PRESETS,
    placeholder = 'topic=orders.v1; replicationFactor=3; minInsyncReplicas=2; acks=all; uncleanLeaderElection=false; retentionHours=168; principal=User:svc-orders',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KafkaTopicRetentionAclPolicyInputProps = $props();

  const analysis = $derived(inspectKafkaTopicRetentionAclPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKafkaTopicRetentionAclPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KafkaTopicRetentionAclPosture): string {
    if (p === 'quorum-acks-all-clean-election-scoped-acl-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'single-broker-margin-or-extended-retention-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KafkaTopicRetentionAclPosture): string {
    if (p === 'quorum-acks-all-clean-election-scoped-acl-hardened') {
      return 'KAFKA QUORUM HARDENED';
    }
    if (p === 'single-broker-margin-or-extended-retention-watch') {
      return 'ISR MARGIN / RETENTION WATCH';
    }
    if (p === 'data-loss-unclean-election-or-wildcard-acl-risk') {
      return 'DATA LOSS / WILDCARD ACL RISK';
    }
    return 'INVALID KAFKA SPEC';
  }
</script>

<div
  class={cn('svadmin-kafka-topic-acl-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KafkaTopicRetentionAclPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kafka-topic-acl-input-field"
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
      data-testid="svadmin-kafka-topic-acl-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-kafka-topic-acl-meta">
      {#if analysis.valid}
        {analysis.topic} · RF {analysis.replicationFactor}/ISR {analysis.minInsyncReplicas} · acks={analysis.acks} · {analysis.retentionHours}h · {analysis.principal}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-kafka-topic-acl-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.kafkaSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
