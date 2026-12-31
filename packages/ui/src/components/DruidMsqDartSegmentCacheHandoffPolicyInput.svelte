<script module lang="ts">
  export type DruidMsqDartSegmentCacheHandoffPosture =
    | 'msq-durable-cleaned-dart-nondeadlock-cache-hardened'
    | 'high-task-fanout-or-local-shuffle-without-ft-watch'
    | 'orphaned-shuffle-leak-silent-parse-drop-or-oversized-segment-risk'
    | 'invalid';

  export interface DruidMsqDartPolicyPresetOption {
    readonly label: string;
    readonly druidMsqDartPolicySpec: string;
  }

  export interface DruidMsqDartPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: DruidMsqDartSegmentCacheHandoffPosture;
    readonly datasourceEngineProfile: string;
    readonly msqMaxNumTasks: number;
    readonly rowsPerSegment: number;
    readonly durableShuffleStorage: boolean;
    readonly faultTolerance: boolean;
    readonly intermediateStorageCleanerEnabled: boolean;
    readonly dartControllerConcurrentQueries: number;
    readonly dartWorkerConcurrentQueries: number;
    readonly historicalMergeBuffers: number;
    readonly segmentCacheLoadingThreads: number;
    readonly maxParseExceptions: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_DRUID_MSQ_DART_SEGMENT_CACHE_HANDOFF_PRESETS: readonly DruidMsqDartPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Druid 32+ MSQ & Dart Engine (16 Tasks + 3M Rows/Seg + Cleaned Durable Shuffle FT + Dart 8<=12<=16 Buffers)',
        druidMsqDartPolicySpec:
          'datasourceEngineProfile=clickstream_realtime_v2; msqMaxNumTasks=16; rowsPerSegment=3000000; durableShuffleStorage=true; faultTolerance=true; intermediateStorageCleanerEnabled=true; dartControllerConcurrentQueries=8; dartWorkerConcurrentQueries=12; historicalMergeBuffers=16; segmentCacheLoadingThreads=8; maxParseExceptions=0',
      },
      {
        label:
          'Local Shuffle Without Fault-Tolerance & High 128-Task MiddleManager Slot Fanout Watch',
        druidMsqDartPolicySpec:
          'datasourceEngineProfile=adtech_hourly_backfill; msqMaxNumTasks=128; rowsPerSegment=5000000; durableShuffleStorage=false; faultTolerance=false; intermediateStorageCleanerEnabled=false; dartControllerConcurrentQueries=8; dartWorkerConcurrentQueries=8; historicalMergeBuffers=12; segmentCacheLoadingThreads=4; maxParseExceptions=25',
      },
      {
        label:
          'Orphaned S3 Shuffle Leak (Cleaner Disabled), Silent Parse Exception Drop (-1) & 15M Oversized Segment Risk',
        druidMsqDartPolicySpec:
          'datasourceEngineProfile=raw_iot_unbounded; msqMaxNumTasks=256; rowsPerSegment=15000000; durableShuffleStorage=true; faultTolerance=true; intermediateStorageCleanerEnabled=false; dartControllerConcurrentQueries=12; dartWorkerConcurrentQueries=12; historicalMergeBuffers=12; segmentCacheLoadingThreads=1; maxParseExceptions=-1',
      },
    ];

  export function inspectDruidMsqDartSegmentCacheHandoffPolicySpec(
    raw: string | null | undefined,
  ): DruidMsqDartPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      datasourceEngineProfile = '',
    ): DruidMsqDartPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      datasourceEngineProfile,
      msqMaxNumTasks: 16,
      rowsPerSegment: 3000000,
      durableShuffleStorage: true,
      faultTolerance: true,
      intermediateStorageCleanerEnabled: true,
      dartControllerConcurrentQueries: 8,
      dartWorkerConcurrentQueries: 12,
      historicalMergeBuffers: 16,
      segmentCacheLoadingThreads: 8,
      maxParseExceptions: 0,
      error,
    });

    if (!trimmed) {
      return invalidBase('Apache Druid 32+ MSQ, Dart & Historical segment cache policy specification is required.');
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

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const profile = kv['datasourceEngineProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase('datasourceEngineProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.');
    }

    const maxTasks = Number(kv['msqMaxNumTasks']);
    const rowsSeg = Number(kv['rowsPerSegment']);
    if (
      !Number.isInteger(maxTasks) ||
      maxTasks < 2 ||
      maxTasks > 1000 ||
      !Number.isInteger(rowsSeg) ||
      rowsSeg < 100000 ||
      rowsSeg > 20000000
    ) {
      return invalidBase(
        'msqMaxNumTasks must be 2..1000 (1 controller + >=1 worker) and rowsPerSegment must be 100000..20000000.',
        profile,
      );
    }

    const durable = parseBool('durableShuffleStorage');
    const ft = parseBool('faultTolerance');
    const cleaner = parseBool('intermediateStorageCleanerEnabled');
    if (durable === null || ft === null || cleaner === null) {
      return invalidBase(
        'durableShuffleStorage, faultTolerance, and intermediateStorageCleanerEnabled must be explicit true|false.',
        profile,
      );
    }
    if (ft && !durable) {
      return invalidBase(
        'MSQ faultTolerance=true requires durableShuffleStorage=true.',
        profile,
      );
    }

    const dartCtrl = Number(kv['dartControllerConcurrentQueries']);
    const dartWork = Number(kv['dartWorkerConcurrentQueries']);
    const mergeBufs = Number(kv['historicalMergeBuffers']);
    if (
      !Number.isInteger(dartCtrl) ||
      dartCtrl < 1 ||
      dartCtrl > 128 ||
      !Number.isInteger(dartWork) ||
      dartWork < dartCtrl ||
      dartWork > 128 ||
      !Number.isInteger(mergeBufs) ||
      mergeBufs < dartWork ||
      mergeBufs > 256
    ) {
      return invalidBase(
        'Dart deadlock invariant requires 1 <= dartControllerConcurrentQueries <= dartWorkerConcurrentQueries <= historicalMergeBuffers (..256).',
        profile,
      );
    }

    const loadThreads = Number(kv['segmentCacheLoadingThreads']);
    const maxParse = Number(kv['maxParseExceptions']);
    if (
      !Number.isInteger(loadThreads) ||
      loadThreads < 1 ||
      loadThreads > 128 ||
      !Number.isInteger(maxParse) ||
      maxParse < -1 ||
      maxParse > 10000
    ) {
      return invalidBase(
        'segmentCacheLoadingThreads (1..128) and maxParseExceptions (-1..10000) must be valid integers.',
        profile,
      );
    }

    let posture: DruidMsqDartSegmentCacheHandoffPosture =
      'msq-durable-cleaned-dart-nondeadlock-cache-hardened';
    if ((durable && !cleaner) || maxParse === -1 || rowsSeg > 10000000 || loadThreads < 2) {
      posture = 'orphaned-shuffle-leak-silent-parse-drop-or-oversized-segment-risk';
    } else if (!durable || !ft || maxTasks > 64 || maxParse > 0) {
      posture = 'high-task-fanout-or-local-shuffle-without-ft-watch';
    }

    return {
      valid: true,
      posture,
      datasourceEngineProfile: profile,
      msqMaxNumTasks: maxTasks,
      rowsPerSegment: rowsSeg,
      durableShuffleStorage: durable,
      faultTolerance: ft,
      intermediateStorageCleanerEnabled: cleaner,
      dartControllerConcurrentQueries: dartCtrl,
      dartWorkerConcurrentQueries: dartWork,
      historicalMergeBuffers: mergeBufs,
      segmentCacheLoadingThreads: loadThreads,
      maxParseExceptions: maxParse,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface DruidMsqDartSegmentCacheHandoffPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly DruidMsqDartPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          druidMsqDartPolicySpec: string,
          analysis: DruidMsqDartPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_DRUID_SPEC =
    'datasourceEngineProfile=clickstream_realtime_v2; msqMaxNumTasks=16; rowsPerSegment=3000000; durableShuffleStorage=true; faultTolerance=true; intermediateStorageCleanerEnabled=true; dartControllerConcurrentQueries=8; dartWorkerConcurrentQueries=12; historicalMergeBuffers=16; segmentCacheLoadingThreads=8; maxParseExceptions=0';

  let {
    id,
    name,
    value = $bindable(DEFAULT_DRUID_SPEC),
    presets = DEFAULT_DRUID_MSQ_DART_SEGMENT_CACHE_HANDOFF_PRESETS,
    placeholder = DEFAULT_DRUID_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: DruidMsqDartSegmentCacheHandoffPolicyInputProps = $props();

  const analysis = $derived(inspectDruidMsqDartSegmentCacheHandoffPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectDruidMsqDartSegmentCacheHandoffPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: DruidMsqDartSegmentCacheHandoffPosture): string {
    if (p === 'msq-durable-cleaned-dart-nondeadlock-cache-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-task-fanout-or-local-shuffle-without-ft-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: DruidMsqDartSegmentCacheHandoffPosture): string {
    if (p === 'msq-durable-cleaned-dart-nondeadlock-cache-hardened') {
      return 'DRUID MSQ+DART HARDENED';
    }
    if (p === 'high-task-fanout-or-local-shuffle-without-ft-watch') {
      return 'LOCAL SHUFFLE / FANOUT WATCH';
    }
    if (p === 'orphaned-shuffle-leak-silent-parse-drop-or-oversized-segment-risk') {
      return 'SHUFFLE LEAK / PARSE DROP RISK';
    }
    return 'INVALID DRUID POLICY';
  }
</script>

<div
  class={cn('svadmin-druid-msq-dart-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="DruidMsqDartSegmentCacheHandoffPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-druid-msq-dart-policy-input-field"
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
      data-testid="svadmin-druid-msq-dart-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Druid MSQ and Dart presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.druidMsqDartPolicySpec)}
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
      ds={analysis.datasourceEngineProfile} · tasks={analysis.msqMaxNumTasks} · dart={analysis.dartControllerConcurrentQueries}&lt;={analysis.dartWorkerConcurrentQueries}&lt;={analysis.historicalMergeBuffers} · loadThreads={analysis.segmentCacheLoadingThreads}
    </p>
  {/if}
</div>
