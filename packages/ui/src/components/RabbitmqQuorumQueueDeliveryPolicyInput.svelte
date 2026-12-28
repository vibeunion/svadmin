<script module lang="ts">
  export type RabbitmqQuorumQueueDeliveryPosture =
    | 'quorum-at-least-once-dlx-hardened'
    | 'at-most-once-or-high-retry-watch'
    | 'drop-head-dataloss-or-even-quorum-risk'
    | 'invalid';

  export interface RabbitmqQuorumQueueDeliveryPresetOption {
    readonly label: string;
    readonly rabbitmqSpec: string;
  }

  export interface RabbitmqQuorumQueueDeliveryInspectResult {
    readonly valid: boolean;
    readonly posture: RabbitmqQuorumQueueDeliveryPosture;
    readonly queueName: string;
    readonly initialGroupSize: number;
    readonly deliveryLimit: number;
    readonly deadLetterStrategy: 'at_least_once' | 'at_most_once';
    readonly overflowBehavior: 'reject_publish' | 'drop_head';
    readonly consumerTimeoutMs: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_RABBITMQ_QUORUM_QUEUE_DELIVERY_PRESETS: readonly RabbitmqQuorumQueueDeliveryPresetOption[] =
    [
      {
        label: 'Hardened Raft Quorum (5-Replica + At-Least-Once DLX + Reject-Publish)',
        rabbitmqSpec:
          'queueName=orders.settlement.quorum; initialGroupSize=5; deliveryLimit=10; deadLetterStrategy=at_least_once; overflowBehavior=reject_publish; consumerTimeoutMs=900000',
      },
      {
        label: 'At-Most-Once DLX & High Poison-Message Retry Watch',
        rabbitmqSpec:
          'queueName=telemetry.ingest.quorum; initialGroupSize=3; deliveryLimit=45; deadLetterStrategy=at_most_once; overflowBehavior=reject_publish; consumerTimeoutMs=1800000',
      },
      {
        label: 'Even-Node Raft Split-Brain & Drop-Head Silent Data-Loss Risk',
        rabbitmqSpec:
          'queueName=legacy.events.quorum; initialGroupSize=4; deliveryLimit=50; deadLetterStrategy=at_most_once; overflowBehavior=drop_head; consumerTimeoutMs=45000',
      },
    ];

  export function inspectRabbitmqQuorumQueueDeliveryPolicySpec(
    raw: string | null | undefined,
  ): RabbitmqQuorumQueueDeliveryInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        queueName: '',
        initialGroupSize: 0,
        deliveryLimit: 0,
        deadLetterStrategy: 'at_least_once',
        overflowBehavior: 'reject_publish',
        consumerTimeoutMs: 0,
        error: 'RabbitMQ quorum queue delivery policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        queueName: '',
        initialGroupSize: 0,
        deliveryLimit: 0,
        deadLetterStrategy: 'at_least_once',
        overflowBehavior: 'reject_publish',
        consumerTimeoutMs: 0,
        error: 'RabbitMQ quorum queue policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          queueName: '',
          initialGroupSize: 0,
          deliveryLimit: 0,
          deadLetterStrategy: 'at_least_once',
          overflowBehavior: 'reject_publish',
          consumerTimeoutMs: 0,
          error: `Unsafe prototype token "${bad}" rejected in RabbitMQ quorum queue policy spec.`,
        };
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          queueName: '',
          initialGroupSize: 0,
          deliveryLimit: 0,
          deadLetterStrategy: 'at_least_once',
          overflowBehavior: 'reject_publish',
          consumerTimeoutMs: 0,
          error: `Malformed RabbitMQ quorum queue directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          queueName: '',
          initialGroupSize: 0,
          deliveryLimit: 0,
          deadLetterStrategy: 'at_least_once',
          overflowBehavior: 'reject_publish',
          consumerTimeoutMs: 0,
          error: `Invalid RabbitMQ quorum queue directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const queueName = kv['queueName'] ?? '';
    const initialGroupSize = Number(kv['initialGroupSize'] ?? NaN);
    const deliveryLimit = Number(kv['deliveryLimit'] ?? NaN);
    const dlxRaw = kv['deadLetterStrategy'] ?? '';
    const overflowRaw = kv['overflowBehavior'] ?? '';
    const consumerTimeoutMs = Number(kv['consumerTimeoutMs'] ?? NaN);

    const validDlx = ['at_least_once', 'at_most_once'] as const;
    const validOverflow = ['reject_publish', 'drop_head'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(queueName) ||
      !Number.isInteger(initialGroupSize) ||
      initialGroupSize < 2 ||
      initialGroupSize > 9 ||
      !Number.isInteger(deliveryLimit) ||
      deliveryLimit < 1 ||
      deliveryLimit > 100 ||
      !(validDlx as readonly string[]).includes(dlxRaw) ||
      !(validOverflow as readonly string[]).includes(overflowRaw) ||
      !Number.isInteger(consumerTimeoutMs) ||
      consumerTimeoutMs < 30_000 ||
      consumerTimeoutMs > 7_200_000
    ) {
      return {
        valid: false,
        posture: 'invalid',
        queueName,
        initialGroupSize: 0,
        deliveryLimit: 0,
        deadLetterStrategy: 'at_least_once',
        overflowBehavior: 'reject_publish',
        consumerTimeoutMs: 0,
        error:
          'RabbitMQ quorum spec requires queueName, initialGroupSize (2..9), deliveryLimit (1..100), deadLetterStrategy=at_least_once|at_most_once, overflowBehavior=reject_publish|drop_head, and consumerTimeoutMs (30000..7200000).',
      };
    }

    const deadLetterStrategy =
      dlxRaw as RabbitmqQuorumQueueDeliveryInspectResult['deadLetterStrategy'];
    const overflowBehavior =
      overflowRaw as RabbitmqQuorumQueueDeliveryInspectResult['overflowBehavior'];

    if (
      initialGroupSize % 2 === 0 ||
      overflowBehavior === 'drop_head' ||
      consumerTimeoutMs < 60_000
    ) {
      return {
        valid: true,
        posture: 'drop-head-dataloss-or-even-quorum-risk',
        queueName,
        initialGroupSize,
        deliveryLimit,
        deadLetterStrategy,
        overflowBehavior,
        consumerTimeoutMs,
      };
    }

    if (
      deadLetterStrategy === 'at_most_once' ||
      deliveryLimit > 20 ||
      consumerTimeoutMs > 3_600_000
    ) {
      return {
        valid: true,
        posture: 'at-most-once-or-high-retry-watch',
        queueName,
        initialGroupSize,
        deliveryLimit,
        deadLetterStrategy,
        overflowBehavior,
        consumerTimeoutMs,
      };
    }

    return {
      valid: true,
      posture: 'quorum-at-least-once-dlx-hardened',
      queueName,
      initialGroupSize,
      deliveryLimit,
      deadLetterStrategy,
      overflowBehavior,
      consumerTimeoutMs,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface RabbitmqQuorumQueueDeliveryPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly RabbitmqQuorumQueueDeliveryPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((rabbitmqSpec: string, analysis: RabbitmqQuorumQueueDeliveryInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'queueName=orders.settlement.quorum; initialGroupSize=5; deliveryLimit=10; deadLetterStrategy=at_least_once; overflowBehavior=reject_publish; consumerTimeoutMs=900000',
    ),
    presets = DEFAULT_RABBITMQ_QUORUM_QUEUE_DELIVERY_PRESETS,
    placeholder = 'queueName=orders.settlement.quorum; initialGroupSize=5; deliveryLimit=10; deadLetterStrategy=at_least_once; overflowBehavior=reject_publish; consumerTimeoutMs=900000',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: RabbitmqQuorumQueueDeliveryPolicyInputProps = $props();

  const analysis = $derived(inspectRabbitmqQuorumQueueDeliveryPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectRabbitmqQuorumQueueDeliveryPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: RabbitmqQuorumQueueDeliveryPosture): string {
    if (p === 'quorum-at-least-once-dlx-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'at-most-once-or-high-retry-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: RabbitmqQuorumQueueDeliveryPosture): string {
    if (p === 'quorum-at-least-once-dlx-hardened') {
      return 'RABBITMQ QUORUM DLX HARDENED';
    }
    if (p === 'at-most-once-or-high-retry-watch') {
      return 'AT-MOST-ONCE / RETRY WATCH';
    }
    if (p === 'drop-head-dataloss-or-even-quorum-risk') {
      return 'DROP-HEAD / EVEN QUORUM RISK';
    }
    return 'INVALID RABBITMQ SPEC';
  }
</script>

<div
  class={cn('svadmin-rabbitmq-quorum-queue-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="RabbitmqQuorumQueueDeliveryPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-rabbitmq-quorum-queue-input-field"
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
      data-testid="svadmin-rabbitmq-quorum-queue-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-rabbitmq-quorum-queue-meta">
      {#if analysis.valid}
        {analysis.queueName} · raft={analysis.initialGroupSize} · limit={analysis.deliveryLimit} · dlx={analysis.deadLetterStrategy} · overflow={analysis.overflowBehavior} · timeout={analysis.consumerTimeoutMs}ms
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-rabbitmq-quorum-queue-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.rabbitmqSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
