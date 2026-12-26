<script module lang="ts">
  export type KafkaTopicPartitionUriPosture =
    | 'pinned-partition-offset'
    | 'latest-tail-consumer-watch'
    | 'earliest-replay-or-internal-risk'
    | 'invalid';

  export interface KafkaTopicPartitionUriPresetOption {
    readonly label: string;
    readonly uri: string;
  }

  export interface KafkaTopicPartitionUriParseResult {
    readonly valid: boolean;
    readonly posture: KafkaTopicPartitionUriPosture;
    readonly scheme?: 'kafka' | 'redpanda' | undefined;
    readonly cluster?: string | undefined;
    readonly topic?: string | undefined;
    readonly partition?: number | undefined;
    readonly offsetSpec: string;
    readonly error?: string | undefined;
  }

  export const DEFAULT_KAFKA_TOPIC_PARTITION_URI_PRESETS: readonly KafkaTopicPartitionUriPresetOption[] =
    [
      {
        label: 'Pinned Partition Offset',
        uri: 'kafka://prod-events-eu1/ledger.settlement.v2/12@849201',
      },
      {
        label: 'Latest Tail Consumer Watch',
        uri: 'redpanda://streaming-core/telemetry.spans.v1@latest',
      },
      {
        label: 'Internal Offsets Replay Risk',
        uri: 'kafka://prod-events-eu1/__consumer_offsets/0@earliest',
      },
    ];

  const CLUSTER_RE = /^[a-z0-9](?:[a-z0-9.-]{1,61}[a-z0-9])$/u;
  const TOPIC_RE = /^[A-Za-z0-9._-]{1,249}$/u;
  const FORBIDDEN_TOPICS = new Set([
    '.',
    '..',
    '__proto__',
    'constructor',
    'prototype',
  ]);

  export function parseKafkaTopicPartitionUriSpec(
    rawInput: string,
  ): KafkaTopicPartitionUriParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed || /\s/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        offsetSpec: '',
        error:
          'Kafka/Redpanda topic URI is required without whitespace (e.g. kafka://cluster/topic/0@1024).',
      };
    }

    const match =
      /^(kafka|redpanda):\/\/([^/@]+)\/([^/@]+)(?:\/([0-9]+))?(?:@([A-Za-z0-9_-]+))?$/u.exec(
        trimmed,
      );
    if (!match || !match[1] || !match[2] || !match[3]) {
      return {
        valid: false,
        posture: 'invalid',
        offsetSpec: '',
        error:
          'Expected URI syntax kafka://<cluster>/<topic>[/<partition>][@<offset|latest|earliest>].',
      };
    }

    const scheme = match[1] as 'kafka' | 'redpanda';
    const cluster = match[2];
    const topic = match[3];
    const partitionRaw = match[4];
    const offsetRaw = match[5] ?? 'latest';

    if (!CLUSTER_RE.test(cluster) || cluster.includes('..')) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        offsetSpec: offsetRaw,
        error: `Invalid cluster identifier "${cluster}" (expected 3..63 lowercase DNS characters).`,
      };
    }

    if (!TOPIC_RE.test(topic) || FORBIDDEN_TOPICS.has(topic)) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        cluster,
        offsetSpec: offsetRaw,
        error: `Invalid or unsafe Kafka topic name "${topic}".`,
      };
    }

    let partition: number | undefined;
    if (partitionRaw !== undefined) {
      partition = Number(partitionRaw);
      if (!Number.isInteger(partition) || partition < 0 || partition > 16383) {
        return {
          valid: false,
          posture: 'invalid',
          scheme,
          cluster,
          topic,
          offsetSpec: offsetRaw,
          error: `Partition index "${partitionRaw}" must be between 0 and 16383.`,
        };
      }
    }

    const isNumericOffset = /^[0-9]+$/u.test(offsetRaw);
    if (!isNumericOffset && offsetRaw !== 'latest' && offsetRaw !== 'earliest') {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        cluster,
        topic,
        partition,
        offsetSpec: offsetRaw,
        error: `Unsupported offset selector "@${offsetRaw}" (use numeric offset, @latest, or @earliest).`,
      };
    }

    const isInternalTopic = topic.startsWith('__');
    let posture: KafkaTopicPartitionUriPosture = 'pinned-partition-offset';
    if (isInternalTopic || offsetRaw === 'earliest') {
      posture = 'earliest-replay-or-internal-risk';
    } else if (!isNumericOffset || partition === undefined) {
      posture = 'latest-tail-consumer-watch';
    }

    return {
      valid: true,
      posture,
      scheme,
      cluster,
      topic,
      partition,
      offsetSpec: offsetRaw,
    };
  }
</script>

<script lang="ts">
  import Radio from '@lucide/svelte/icons/radio';
  import { cn } from '../utils.js';

  export interface KafkaTopicPartitionUriInputProps {
    value?: string | undefined;
    presets?: readonly KafkaTopicPartitionUriPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((uri: string, analysis: KafkaTopicPartitionUriParseResult) => void)
      | undefined;
  }

  let {
    value = $bindable('kafka://prod-events-eu1/ledger.settlement.v2/12@849201'),
    presets = DEFAULT_KAFKA_TOPIC_PARTITION_URI_PRESETS,
    placeholder = 'kafka://cluster-id/topic.v1/0@1024',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Kafka or Redpanda topic partition URI input',
    class: className = '',
    onchange,
  }: KafkaTopicPartitionUriInputProps = $props();

  const analysis = $derived(parseKafkaTopicPartitionUriSpec(value));

  function commitKafkaUri(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, parseKafkaTopicPartitionUriSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="KafkaTopicPartitionUriInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <Radio
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-kafka-uri-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitKafkaUri((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-kafka-uri-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'pinned-partition-offset' &&
          'bg-success/15 text-success',
        analysis.posture === 'latest-tail-consumer-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'earliest-replay-or-internal-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'pinned-partition-offset'
        ? 'PINNED OFFSET'
        : analysis.posture === 'latest-tail-consumer-watch'
          ? 'TAIL CONSUMER WATCH'
          : analysis.posture === 'earliest-replay-or-internal-risk'
            ? 'FULL REPLAY / INTERNAL RISK'
            : 'INVALID TOPIC URI'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-kafka-uri-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.uri
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitKafkaUri(preset.uri)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-kafka-uri-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      scheme={analysis.scheme} · cluster={analysis.cluster} · topic={analysis.topic} · partition={analysis.partition ?? 'all'} · offset=@{analysis.offsetSpec}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
