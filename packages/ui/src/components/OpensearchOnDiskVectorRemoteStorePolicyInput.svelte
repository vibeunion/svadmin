<script module lang="ts">
  export type OpensearchOnDiskVectorRemoteStorePosture =
    | 'on-disk-compressed-rescore-remote-store-replication-hardened'
    | 'low-oversample-recall-or-elevated-remote-lag-watch'
    | 'unbounded-inmemory-knn-breaker-or-disabled-remote-store-risk'
    | 'invalid';

  export interface OpensearchOnDiskVectorPolicyPresetOption {
    readonly label: string;
    readonly opensearchVectorPolicySpec: string;
  }

  export interface OpensearchOnDiskVectorPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: OpensearchOnDiskVectorRemoteStorePosture;
    readonly indexClusterProfile: string;
    readonly vectorMemoryMode: 'on_disk' | 'in_memory';
    readonly compressionLevel: '32x' | '16x' | '8x' | '4x' | '1x';
    readonly rescoreOversampleFactor: number;
    readonly remoteStoreEnabled: boolean;
    readonly segmentReplicationEnabled: boolean;
    readonly maxRemoteStoreLagSec: number;
    readonly knnCircuitBreakerLimitPct: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_MODES = new Set(['on_disk', 'in_memory']);
  const ALLOWED_COMPRESSIONS = new Set(['32x', '16x', '8x', '4x', '1x']);

  export const DEFAULT_OPENSEARCH_ON_DISK_VECTOR_REMOTE_STORE_PRESETS: readonly OpensearchOnDiskVectorPolicyPresetOption[] =
    [
      {
        label:
          'Hardened OpenSearch 3.0 Faiss on_disk 16x + 3.0x Rescore Oversample + Remote Store Segment Replication (50% k-NN Breaker)',
        opensearchVectorPolicySpec:
          'indexClusterProfile=opensearch-vector-rag-prod; vectorMemoryMode=on_disk; compressionLevel=16x; rescoreOversampleFactor=3.0; remoteStoreEnabled=true; segmentReplicationEnabled=true; maxRemoteStoreLagSec=15; knnCircuitBreakerLimitPct=50',
      },
      {
        label:
          '32x Binary Compression With 1.2x Low Oversample Recall & 45s Remote Segment Lag Watch',
        opensearchVectorPolicySpec:
          'indexClusterProfile=opensearch-vector-archive; vectorMemoryMode=on_disk; compressionLevel=32x; rescoreOversampleFactor=1.2; remoteStoreEnabled=true; segmentReplicationEnabled=true; maxRemoteStoreLagSec=45; knnCircuitBreakerLimitPct=65',
      },
      {
        label:
          'Uncompressed in_memory Faiss, 92% Off-Heap k-NN Breaker & Disabled Remote Store Durability Risk',
        opensearchVectorPolicySpec:
          'indexClusterProfile=opensearch-legacy-unsafe; vectorMemoryMode=in_memory; compressionLevel=1x; rescoreOversampleFactor=1.0; remoteStoreEnabled=false; segmentReplicationEnabled=false; maxRemoteStoreLagSec=300; knnCircuitBreakerLimitPct=92',
      },
    ];

  export function inspectOpensearchOnDiskVectorRemoteStorePolicySpec(
    raw: string | null | undefined,
  ): OpensearchOnDiskVectorPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      indexClusterProfile = '',
    ): OpensearchOnDiskVectorPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      indexClusterProfile,
      vectorMemoryMode: 'on_disk',
      compressionLevel: '16x',
      rescoreOversampleFactor: 3.0,
      remoteStoreEnabled: true,
      segmentReplicationEnabled: true,
      maxRemoteStoreLagSec: 15,
      knnCircuitBreakerLimitPct: 50,
      error,
    });

    if (!trimmed) {
      return invalidBase('OpenSearch on_disk vector & remote store policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('OpenSearch policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in OpenSearch policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed OpenSearch directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(key) || !val) {
        return invalidBase(`Invalid OpenSearch directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const indexClusterProfile = kv['indexClusterProfile'] ?? '';
    const modeRaw = kv['vectorMemoryMode'] ?? '';
    const compRaw = kv['compressionLevel'] ?? '';
    const rescoreOversampleFactor = Number(kv['rescoreOversampleFactor'] ?? NaN);
    const remoteRaw = kv['remoteStoreEnabled'] ?? '';
    const segRepRaw = kv['segmentReplicationEnabled'] ?? '';
    const maxRemoteStoreLagSec = Number(kv['maxRemoteStoreLagSec'] ?? NaN);
    const knnCircuitBreakerLimitPct = Number(kv['knnCircuitBreakerLimitPct'] ?? NaN);

    const boolsOk =
      (remoteRaw === 'true' || remoteRaw === 'false') &&
      (segRepRaw === 'true' || segRepRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(indexClusterProfile) ||
      !ALLOWED_MODES.has(modeRaw) ||
      !ALLOWED_COMPRESSIONS.has(compRaw) ||
      !Number.isFinite(rescoreOversampleFactor) ||
      rescoreOversampleFactor < 1.0 ||
      rescoreOversampleFactor > 16.0 ||
      !Number.isInteger(maxRemoteStoreLagSec) ||
      maxRemoteStoreLagSec < 1 ||
      maxRemoteStoreLagSec > 3600 ||
      !Number.isInteger(knnCircuitBreakerLimitPct) ||
      knnCircuitBreakerLimitPct < 10 ||
      knnCircuitBreakerLimitPct > 95 ||
      !boolsOk
    ) {
      return invalidBase(
        'OpenSearch policy requires valid indexClusterProfile, vectorMemoryMode (on_disk|in_memory), compressionLevel (32x|16x|8x|4x|1x), rescoreOversampleFactor [1.0..16.0], maxRemoteStoreLagSec [1..3600], knnCircuitBreakerLimitPct [10..95], and boolean flags.',
        indexClusterProfile,
      );
    }

    const vectorMemoryMode = modeRaw as OpensearchOnDiskVectorPolicyInspectResult['vectorMemoryMode'];
    const compressionLevel = compRaw as OpensearchOnDiskVectorPolicyInspectResult['compressionLevel'];
    const remoteStoreEnabled = remoteRaw === 'true';
    const segmentReplicationEnabled = segRepRaw === 'true';

    if (
      !remoteStoreEnabled ||
      !segmentReplicationEnabled ||
      knnCircuitBreakerLimitPct > 80 ||
      (vectorMemoryMode === 'in_memory' && compressionLevel === '1x') ||
      maxRemoteStoreLagSec > 120
    ) {
      return {
        valid: true,
        posture: 'unbounded-inmemory-knn-breaker-or-disabled-remote-store-risk',
        indexClusterProfile,
        vectorMemoryMode,
        compressionLevel,
        rescoreOversampleFactor,
        remoteStoreEnabled,
        segmentReplicationEnabled,
        maxRemoteStoreLagSec,
        knnCircuitBreakerLimitPct,
      };
    }

    if (
      ((compressionLevel === '32x' || compressionLevel === '16x') && rescoreOversampleFactor < 2.0) ||
      maxRemoteStoreLagSec > 30 ||
      knnCircuitBreakerLimitPct > 60
    ) {
      return {
        valid: true,
        posture: 'low-oversample-recall-or-elevated-remote-lag-watch',
        indexClusterProfile,
        vectorMemoryMode,
        compressionLevel,
        rescoreOversampleFactor,
        remoteStoreEnabled,
        segmentReplicationEnabled,
        maxRemoteStoreLagSec,
        knnCircuitBreakerLimitPct,
      };
    }

    return {
      valid: true,
      posture: 'on-disk-compressed-rescore-remote-store-replication-hardened',
      indexClusterProfile,
      vectorMemoryMode,
      compressionLevel,
      rescoreOversampleFactor,
      remoteStoreEnabled,
      segmentReplicationEnabled,
      maxRemoteStoreLagSec,
      knnCircuitBreakerLimitPct,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OpensearchOnDiskVectorRemoteStorePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpensearchOnDiskVectorPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          opensearchVectorPolicySpec: string,
          analysis: OpensearchOnDiskVectorPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_OPENSEARCH_SPEC =
    'indexClusterProfile=opensearch-vector-rag-prod; vectorMemoryMode=on_disk; compressionLevel=16x; rescoreOversampleFactor=3.0; remoteStoreEnabled=true; segmentReplicationEnabled=true; maxRemoteStoreLagSec=15; knnCircuitBreakerLimitPct=50';

  let {
    id,
    name,
    value = $bindable(DEFAULT_OPENSEARCH_SPEC),
    presets = DEFAULT_OPENSEARCH_ON_DISK_VECTOR_REMOTE_STORE_PRESETS,
    placeholder = DEFAULT_OPENSEARCH_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: OpensearchOnDiskVectorRemoteStorePolicyInputProps = $props();

  const analysis = $derived(inspectOpensearchOnDiskVectorRemoteStorePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOpensearchOnDiskVectorRemoteStorePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: OpensearchOnDiskVectorRemoteStorePosture): string {
    if (p === 'on-disk-compressed-rescore-remote-store-replication-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'low-oversample-recall-or-elevated-remote-lag-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OpensearchOnDiskVectorRemoteStorePosture): string {
    if (p === 'on-disk-compressed-rescore-remote-store-replication-hardened') {
      return 'OPENSEARCH ON_DISK HARDENED';
    }
    if (p === 'low-oversample-recall-or-elevated-remote-lag-watch') {
      return 'OVERSAMPLE / REMOTE LAG WATCH';
    }
    if (p === 'unbounded-inmemory-knn-breaker-or-disabled-remote-store-risk') {
      return 'KNN OOM / REMOTE STORE RISK';
    }
    return 'INVALID OPENSEARCH POLICY';
  }
</script>

<div
  class={cn('svadmin-opensearch-vector-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OpensearchOnDiskVectorRemoteStorePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-opensearch-vector-policy-input-field"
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
      data-testid="svadmin-opensearch-vector-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="OpenSearch vector policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.opensearchVectorPolicySpec)}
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
      cluster={analysis.indexClusterProfile} · mode={analysis.vectorMemoryMode} · compress={analysis.compressionLevel} · oversample={analysis.rescoreOversampleFactor}x
    </p>
  {/if}
</div>
