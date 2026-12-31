<script module lang="ts">
  export type LancedbFragmentCompactionVersionRetentionPosture =
    | 'lance-v2-compacted-verified-retention-hnsw-sq-hardened'
    | 'high-tombstone-overlay-short-retention-or-pq-recall-watch'
    | 'delete-unverified-active-writer-corruption-or-unstable-v23-risk'
    | 'invalid';

  export interface LancedbCompactionPolicyPresetOption {
    readonly label: string;
    readonly lancedbCompactionPolicySpec: string;
  }

  export interface LancedbCompactionPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: LancedbFragmentCompactionVersionRetentionPosture;
    readonly datasetProfile: string;
    readonly dataStorageVersion: '2.0' | '2.1' | '2.2' | '2.3';
    readonly targetRowsPerFragment: number;
    readonly materializeDeletionsThreshold: number;
    readonly maxOverlaysPerFragment: number;
    readonly cleanupOlderThanHours: number;
    readonly deleteUnverifiedEnabled: boolean;
    readonly shallowCloneSourceTagged: boolean;
    readonly vectorIndexType: 'IVF_HNSW_SQ' | 'IVF_PQ' | 'IVF_RQ';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_VERSIONS = new Set(['2.0', '2.1', '2.2', '2.3']);
  const ALLOWED_INDEX_TYPES = new Set(['IVF_HNSW_SQ', 'IVF_PQ', 'IVF_RQ']);

  export const DEFAULT_LANCEDB_FRAGMENT_COMPACTION_VERSION_RETENTION_PRESETS: readonly LancedbCompactionPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Lance V2.1 Lakehouse (1,048,576 Rows/Fragment + 0.10 Tombstone + 168h Retention + delete_unverified=false + IVF_HNSW_SQ)',
        lancedbCompactionPolicySpec:
          'datasetProfile=lance-rag-embeddings-prod; dataStorageVersion=2.1; targetRowsPerFragment=1048576; materializeDeletionsThreshold=0.10; maxOverlaysPerFragment=8; cleanupOlderThanHours=168; deleteUnverifiedEnabled=false; shallowCloneSourceTagged=true; vectorIndexType=IVF_HNSW_SQ',
      },
      {
        label:
          'High Tombstone Threshold (0.35), 16 Overlays, 6h Retention Window & IVF_PQ High-Dim Recall Watch',
        lancedbCompactionPolicySpec:
          'datasetProfile=lance-feature-stage; dataStorageVersion=2.1; targetRowsPerFragment=262144; materializeDeletionsThreshold=0.35; maxOverlaysPerFragment=16; cleanupOlderThanHours=6; deleteUnverifiedEnabled=false; shallowCloneSourceTagged=true; vectorIndexType=IVF_PQ',
      },
      {
        label:
          'delete_unverified=true Concurrent-Writer Corruption, Unstable V2.3 Format & Tiny Fragment IOPS Risk',
        lancedbCompactionPolicySpec:
          'datasetProfile=lance-streaming-unsafe; dataStorageVersion=2.3; targetRowsPerFragment=8192; materializeDeletionsThreshold=0.85; maxOverlaysPerFragment=32; cleanupOlderThanHours=1; deleteUnverifiedEnabled=true; shallowCloneSourceTagged=false; vectorIndexType=IVF_RQ',
      },
    ];

  export function inspectLancedbFragmentCompactionVersionRetentionPolicySpec(
    raw: string | null | undefined,
  ): LancedbCompactionPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      datasetProfile = '',
    ): LancedbCompactionPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      datasetProfile,
      dataStorageVersion: '2.1',
      targetRowsPerFragment: 1048576,
      materializeDeletionsThreshold: 0.1,
      maxOverlaysPerFragment: 8,
      cleanupOlderThanHours: 168,
      deleteUnverifiedEnabled: false,
      shallowCloneSourceTagged: true,
      vectorIndexType: 'IVF_HNSW_SQ',
      error,
    });

    if (!trimmed) {
      return invalidBase('LanceDB V2 fragment compaction & version retention policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('LanceDB policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in LanceDB policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed LanceDB directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(key) || !val) {
        return invalidBase(`Invalid LanceDB directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const datasetProfile = kv['datasetProfile'] ?? '';
    const verRaw = kv['dataStorageVersion'] ?? '';
    const targetRowsPerFragment = Number(kv['targetRowsPerFragment'] ?? NaN);
    const materializeDeletionsThreshold = Number(kv['materializeDeletionsThreshold'] ?? NaN);
    const maxOverlaysPerFragment = Number(kv['maxOverlaysPerFragment'] ?? NaN);
    const cleanupOlderThanHours = Number(kv['cleanupOlderThanHours'] ?? NaN);
    const delUnvRaw = kv['deleteUnverifiedEnabled'] ?? '';
    const cloneTagRaw = kv['shallowCloneSourceTagged'] ?? '';
    const indexRaw = kv['vectorIndexType'] ?? '';

    const boolsOk =
      (delUnvRaw === 'true' || delUnvRaw === 'false') &&
      (cloneTagRaw === 'true' || cloneTagRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(datasetProfile) ||
      !ALLOWED_VERSIONS.has(verRaw) ||
      !Number.isInteger(targetRowsPerFragment) ||
      targetRowsPerFragment < 1024 ||
      targetRowsPerFragment > 16777216 ||
      !Number.isFinite(materializeDeletionsThreshold) ||
      materializeDeletionsThreshold < 0.01 ||
      materializeDeletionsThreshold > 1.0 ||
      !Number.isInteger(maxOverlaysPerFragment) ||
      maxOverlaysPerFragment < 1 ||
      maxOverlaysPerFragment > 100 ||
      !Number.isInteger(cleanupOlderThanHours) ||
      cleanupOlderThanHours < 1 ||
      cleanupOlderThanHours > 2160 ||
      !ALLOWED_INDEX_TYPES.has(indexRaw) ||
      !boolsOk
    ) {
      return invalidBase(
        'LanceDB policy requires valid datasetProfile, dataStorageVersion (2.0|2.1|2.2|2.3), targetRowsPerFragment [1024..16777216], materializeDeletionsThreshold [0.01..1.0], maxOverlaysPerFragment [1..100], cleanupOlderThanHours [1..2160], vectorIndexType (IVF_HNSW_SQ|IVF_PQ|IVF_RQ), and boolean safety flags.',
        datasetProfile,
      );
    }

    const dataStorageVersion = verRaw as LancedbCompactionPolicyInspectResult['dataStorageVersion'];
    const vectorIndexType = indexRaw as LancedbCompactionPolicyInspectResult['vectorIndexType'];
    const deleteUnverifiedEnabled = delUnvRaw === 'true';
    const shallowCloneSourceTagged = cloneTagRaw === 'true';

    if (
      deleteUnverifiedEnabled ||
      dataStorageVersion === '2.3' ||
      targetRowsPerFragment < 32768 ||
      cleanupOlderThanHours < 2 ||
      !shallowCloneSourceTagged ||
      maxOverlaysPerFragment > 20
    ) {
      return {
        valid: true,
        posture: 'delete-unverified-active-writer-corruption-or-unstable-v23-risk',
        datasetProfile,
        dataStorageVersion,
        targetRowsPerFragment,
        materializeDeletionsThreshold,
        maxOverlaysPerFragment,
        cleanupOlderThanHours,
        deleteUnverifiedEnabled,
        shallowCloneSourceTagged,
        vectorIndexType,
      };
    }

    if (
      targetRowsPerFragment < 524288 ||
      materializeDeletionsThreshold > 0.2 ||
      maxOverlaysPerFragment > 10 ||
      cleanupOlderThanHours < 24 ||
      vectorIndexType !== 'IVF_HNSW_SQ'
    ) {
      return {
        valid: true,
        posture: 'high-tombstone-overlay-short-retention-or-pq-recall-watch',
        datasetProfile,
        dataStorageVersion,
        targetRowsPerFragment,
        materializeDeletionsThreshold,
        maxOverlaysPerFragment,
        cleanupOlderThanHours,
        deleteUnverifiedEnabled,
        shallowCloneSourceTagged,
        vectorIndexType,
      };
    }

    return {
      valid: true,
      posture: 'lance-v2-compacted-verified-retention-hnsw-sq-hardened',
      datasetProfile,
      dataStorageVersion,
      targetRowsPerFragment,
      materializeDeletionsThreshold,
      maxOverlaysPerFragment,
      cleanupOlderThanHours,
      deleteUnverifiedEnabled,
      shallowCloneSourceTagged,
      vectorIndexType,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface LancedbFragmentCompactionVersionRetentionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly LancedbCompactionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((lancedbCompactionPolicySpec: string, analysis: LancedbCompactionPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_LANCEDB_SPEC =
    'datasetProfile=lance-rag-embeddings-prod; dataStorageVersion=2.1; targetRowsPerFragment=1048576; materializeDeletionsThreshold=0.10; maxOverlaysPerFragment=8; cleanupOlderThanHours=168; deleteUnverifiedEnabled=false; shallowCloneSourceTagged=true; vectorIndexType=IVF_HNSW_SQ';

  let {
    id,
    name,
    value = $bindable(DEFAULT_LANCEDB_SPEC),
    presets = DEFAULT_LANCEDB_FRAGMENT_COMPACTION_VERSION_RETENTION_PRESETS,
    placeholder = DEFAULT_LANCEDB_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: LancedbFragmentCompactionVersionRetentionPolicyInputProps = $props();

  const analysis = $derived(inspectLancedbFragmentCompactionVersionRetentionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectLancedbFragmentCompactionVersionRetentionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: LancedbFragmentCompactionVersionRetentionPosture): string {
    if (p === 'lance-v2-compacted-verified-retention-hnsw-sq-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-tombstone-overlay-short-retention-or-pq-recall-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: LancedbFragmentCompactionVersionRetentionPosture): string {
    if (p === 'lance-v2-compacted-verified-retention-hnsw-sq-hardened') {
      return 'LANCE V2 COMPACTION HARDENED';
    }
    if (p === 'high-tombstone-overlay-short-retention-or-pq-recall-watch') {
      return 'TOMBSTONE / RETENTION WATCH';
    }
    if (p === 'delete-unverified-active-writer-corruption-or-unstable-v23-risk') {
      return 'UNVERIFIED GC / V2.3 RISK';
    }
    return 'INVALID LANCEDB POLICY';
  }
</script>

<div
  class={cn('svadmin-lancedb-compaction-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="LancedbFragmentCompactionVersionRetentionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-lancedb-compaction-policy-input-field"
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
      data-testid="svadmin-lancedb-compaction-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="LanceDB compaction policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.lancedbCompactionPolicySpec)}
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
      dataset={analysis.datasetProfile} · v={analysis.dataStorageVersion} · rows={analysis.targetRowsPerFragment} · gc={analysis.cleanupOlderThanHours}h · idx={analysis.vectorIndexType}
    </p>
  {/if}
</div>
