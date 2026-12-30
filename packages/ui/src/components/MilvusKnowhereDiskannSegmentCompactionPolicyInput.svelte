<script module lang="ts">
  export type MilvusKnowhereDiskannSegmentCompactionPosture =
    | 'milvus-knowhere-diskann-l0-compacted-partition-isolated-hardened'
    | 'oversized-segment-or-search-list-latency-watch'
    | 'l0-delete-backlog-oom-or-unisolated-partition-scan-risk'
    | 'invalid';

  export interface MilvusKnowhereDiskannPresetOption {
    readonly label: string;
    readonly milvusSpec: string;
  }

  export interface MilvusKnowhereDiskannInspectResult {
    readonly valid: boolean;
    readonly posture: MilvusKnowhereDiskannSegmentCompactionPosture;
    readonly collectionIndexProfile: string;
    readonly knowhereIndexType: 'diskann' | 'hnsw_sq8' | 'hnsw_prq';
    readonly maxSegmentSizeMb: number;
    readonly searchListSize: number;
    readonly mmapEnabled: boolean;
    readonly compactionL0TriggerCount: number;
    readonly enforcePartitionKeyIsolation: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_INDEX = new Set(['diskann', 'hnsw_sq8', 'hnsw_prq']);

  export const DEFAULT_MILVUS_KNOWHERE_DISKANN_SEGMENT_COMPACTION_PRESETS: readonly MilvusKnowhereDiskannPresetOption[] =
    [
      {
        label: 'Hardened Milvus 2.5+ (Knowhere DiskANN + 1024MB Segment + L0 Trigger 8 + PartitionKey Isolation)',
        milvusSpec:
          'collectionIndexProfile=milvus-rag-embeddings-prod; knowhereIndexType=diskann; maxSegmentSizeMb=1024; searchListSize=128; mmapEnabled=true; compactionL0TriggerCount=8; enforcePartitionKeyIsolation=true',
      },
      {
        label: 'Oversized 2048MB Segment or High SearchList Tail-Latency Watch',
        milvusSpec:
          'collectionIndexProfile=milvus-archive-vectors-stage; knowhereIndexType=hnsw_sq8; maxSegmentSizeMb=2048; searchListSize=320; mmapEnabled=true; compactionL0TriggerCount=20; enforcePartitionKeyIsolation=true',
      },
      {
        label: 'L0 Delete Backlog QueryNode OOM & Unisolated Tenant Partition Scan Risk',
        milvusSpec:
          'collectionIndexProfile=milvus-shared-unsafe; knowhereIndexType=hnsw_sq8; maxSegmentSizeMb=4096; searchListSize=512; mmapEnabled=false; compactionL0TriggerCount=48; enforcePartitionKeyIsolation=false',
      },
    ];

  export function inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec(
    raw: string | null | undefined,
  ): MilvusKnowhereDiskannInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      collectionIndexProfile = '',
    ): MilvusKnowhereDiskannInspectResult => ({
      valid: false,
      posture: 'invalid',
      collectionIndexProfile,
      knowhereIndexType: 'diskann',
      maxSegmentSizeMb: 1024,
      searchListSize: 128,
      mmapEnabled: true,
      compactionL0TriggerCount: 8,
      enforcePartitionKeyIsolation: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Milvus Knowhere DiskANN & segment compaction policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Milvus policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Milvus policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Milvus directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid Milvus directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const collectionIndexProfile = kv['collectionIndexProfile'] ?? '';
    const idxRaw = kv['knowhereIndexType'] ?? '';
    const maxSegMb = Number(kv['maxSegmentSizeMb'] ?? NaN);
    const searchList = Number(kv['searchListSize'] ?? NaN);
    const mmapRaw = kv['mmapEnabled'] ?? '';
    const l0Trigger = Number(kv['compactionL0TriggerCount'] ?? NaN);
    const partIsoRaw = kv['enforcePartitionKeyIsolation'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(collectionIndexProfile) ||
      !ALLOWED_INDEX.has(idxRaw) ||
      !Number.isInteger(maxSegMb) ||
      maxSegMb < 256 ||
      maxSegMb > 4096 ||
      !Number.isInteger(searchList) ||
      searchList < 32 ||
      searchList > 512 ||
      (mmapRaw !== 'true' && mmapRaw !== 'false') ||
      !Number.isInteger(l0Trigger) ||
      l0Trigger < 4 ||
      l0Trigger > 64 ||
      (partIsoRaw !== 'true' && partIsoRaw !== 'false')
    ) {
      return invalidBase(
        'Milvus spec requires collectionIndexProfile, knowhereIndexType=diskann|hnsw_sq8|hnsw_prq, maxSegmentSizeMb (256..4096), searchListSize (32..512), mmapEnabled=true|false, compactionL0TriggerCount (4..64), and enforcePartitionKeyIsolation=true|false.',
        collectionIndexProfile,
      );
    }

    const knowhereIndexType = idxRaw as 'diskann' | 'hnsw_sq8' | 'hnsw_prq';
    const mmapEnabled = mmapRaw === 'true';
    const enforcePartitionKeyIsolation = partIsoRaw === 'true';

    if (
      !enforcePartitionKeyIsolation ||
      l0Trigger > 32 ||
      (maxSegMb > 2048 && !mmapEnabled)
    ) {
      return {
        valid: true,
        posture: 'l0-delete-backlog-oom-or-unisolated-partition-scan-risk',
        collectionIndexProfile,
        knowhereIndexType,
        maxSegmentSizeMb: maxSegMb,
        searchListSize: searchList,
        mmapEnabled,
        compactionL0TriggerCount: l0Trigger,
        enforcePartitionKeyIsolation,
      };
    }

    if (
      maxSegMb > 1536 ||
      searchList > 256 ||
      l0Trigger > 16 ||
      (!mmapEnabled && knowhereIndexType === 'diskann')
    ) {
      return {
        valid: true,
        posture: 'oversized-segment-or-search-list-latency-watch',
        collectionIndexProfile,
        knowhereIndexType,
        maxSegmentSizeMb: maxSegMb,
        searchListSize: searchList,
        mmapEnabled,
        compactionL0TriggerCount: l0Trigger,
        enforcePartitionKeyIsolation,
      };
    }

    return {
      valid: true,
      posture: 'milvus-knowhere-diskann-l0-compacted-partition-isolated-hardened',
      collectionIndexProfile,
      knowhereIndexType,
      maxSegmentSizeMb: maxSegMb,
      searchListSize: searchList,
      mmapEnabled,
      compactionL0TriggerCount: l0Trigger,
      enforcePartitionKeyIsolation,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface MilvusKnowhereDiskannSegmentCompactionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly MilvusKnowhereDiskannPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((milvusSpec: string, analysis: MilvusKnowhereDiskannInspectResult) => void)
      | undefined;
  }

  const DEFAULT_MILVUS_SPEC =
    'collectionIndexProfile=milvus-rag-embeddings-prod; knowhereIndexType=diskann; maxSegmentSizeMb=1024; searchListSize=128; mmapEnabled=true; compactionL0TriggerCount=8; enforcePartitionKeyIsolation=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_MILVUS_SPEC),
    presets = DEFAULT_MILVUS_KNOWHERE_DISKANN_SEGMENT_COMPACTION_PRESETS,
    placeholder = DEFAULT_MILVUS_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: MilvusKnowhereDiskannSegmentCompactionPolicyInputProps = $props();

  const analysis = $derived(inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: MilvusKnowhereDiskannSegmentCompactionPosture): string {
    if (p === 'milvus-knowhere-diskann-l0-compacted-partition-isolated-hardened') return 'bg-success/15 text-success';
    if (p === 'oversized-segment-or-search-list-latency-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: MilvusKnowhereDiskannSegmentCompactionPosture): string {
    if (p === 'milvus-knowhere-diskann-l0-compacted-partition-isolated-hardened') return 'MILVUS DISKANN HARDENED';
    if (p === 'oversized-segment-or-search-list-latency-watch') return 'SEGMENT / SEARCHLIST WATCH';
    if (p === 'l0-delete-backlog-oom-or-unisolated-partition-scan-risk') return 'L0 OOM / PARTITION SCAN RISK';
    return 'INVALID MILVUS SPEC';
  }
</script>

<div
  class={cn('svadmin-milvus-knowhere-diskann-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="MilvusKnowhereDiskannSegmentCompactionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-milvus-knowhere-diskann-input-field"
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
      data-testid="svadmin-milvus-knowhere-diskann-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Milvus Knowhere presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.milvusSpec)}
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
      collection={analysis.collectionIndexProfile} · index={analysis.knowhereIndexType} · seg={analysis.maxSegmentSizeMb}MB · list={analysis.searchListSize} · l0={analysis.compactionL0TriggerCount}
    </p>
  {/if}
</div>
