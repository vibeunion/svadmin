<script module lang="ts">
  export type QdrantHnswQuantizationPosture =
    | 'hnsw-quantized-tenant-payload-indexed-hardened'
    | 'unquantized-ram-or-high-efconstruct-watch'
    | 'unindexed-tenant-scan-or-unbounded-ram-oom-risk'
    | 'invalid';

  export interface QdrantHnswQuantizationPresetOption {
    readonly label: string;
    readonly qdrantSpec: string;
  }

  export interface QdrantHnswQuantizationInspectResult {
    readonly valid: boolean;
    readonly posture: QdrantHnswQuantizationPosture;
    readonly collectionName: string;
    readonly quantizationMode: 'scalar_int8' | 'binary_1bit' | 'product_x16' | 'none';
    readonly hnswM: number;
    readonly efConstruct: number;
    readonly onDiskVectors: boolean;
    readonly payloadTenantIndexField: string;
    readonly enforceStrictModeMaxSearchLimit: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_QUANTIZATION = new Set(['scalar_int8', 'binary_1bit', 'product_x16', 'none']);

  export const DEFAULT_QDRANT_HNSW_QUANTIZATION_PAYLOAD_INDEX_PRESETS: readonly QdrantHnswQuantizationPresetOption[] =
    [
      {
        label: 'Hardened Qdrant (Scalar INT8 + m=16/ef=128 + On-Disk Vectors + Tenant Payload Index + Strict Search Cap)',
        qdrantSpec:
          'collectionName=rag_chunks_prod; quantizationMode=scalar_int8; hnswM=16; efConstruct=128; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true',
      },
      {
        label: 'Unquantized RAM & High efConstruct=384 Watch',
        qdrantSpec:
          'collectionName=rag_chunks_stage; quantizationMode=none; hnswM=24; efConstruct=384; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true',
      },
      {
        label: 'Unbounded Search & In-RAM Unquantized OOM Risk',
        qdrantSpec:
          'collectionName=rag_shared_unsafe; quantizationMode=none; hnswM=64; efConstruct=512; onDiskVectors=false; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=false',
      },
    ];

  export function inspectQdrantHnswQuantizationPayloadIndexPolicySpec(
    raw: string | null | undefined,
  ): QdrantHnswQuantizationInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      collectionName = '',
    ): QdrantHnswQuantizationInspectResult => ({
      valid: false,
      posture: 'invalid',
      collectionName,
      quantizationMode: 'scalar_int8',
      hnswM: 16,
      efConstruct: 128,
      onDiskVectors: true,
      payloadTenantIndexField: 'tenant_id',
      enforceStrictModeMaxSearchLimit: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Qdrant HNSW quantization & payload-index policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Qdrant HNSW policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Qdrant HNSW policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Qdrant directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid Qdrant directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const collectionName = kv['collectionName'] ?? '';
    const quantizationRaw = kv['quantizationMode'] ?? '';
    const hnswM = Number(kv['hnswM'] ?? NaN);
    const efConstruct = Number(kv['efConstruct'] ?? NaN);
    const onDiskRaw = kv['onDiskVectors'] ?? '';
    const payloadTenantIndexField = kv['payloadTenantIndexField'] ?? '';
    const strictRaw = kv['enforceStrictModeMaxSearchLimit'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{1,62}$/u.test(collectionName) ||
      !ALLOWED_QUANTIZATION.has(quantizationRaw) ||
      !Number.isInteger(hnswM) ||
      hnswM < 8 ||
      hnswM > 64 ||
      !Number.isInteger(efConstruct) ||
      efConstruct < 64 ||
      efConstruct > 512 ||
      (onDiskRaw !== 'true' && onDiskRaw !== 'false') ||
      !/^[a-z][a-z0-9_]{1,47}$/u.test(payloadTenantIndexField) ||
      (strictRaw !== 'true' && strictRaw !== 'false')
    ) {
      return invalidBase(
        'Qdrant spec requires collectionName, quantizationMode=scalar_int8|binary_1bit|product_x16|none, hnswM (8..64), efConstruct (64..512), onDiskVectors=true|false, payloadTenantIndexField, and enforceStrictModeMaxSearchLimit=true|false.',
        collectionName,
      );
    }

    const quantizationMode = quantizationRaw as
      | 'scalar_int8'
      | 'binary_1bit'
      | 'product_x16'
      | 'none';
    const onDiskVectors = onDiskRaw === 'true';
    const enforceStrictModeMaxSearchLimit = strictRaw === 'true';

    if (
      !enforceStrictModeMaxSearchLimit ||
      (quantizationMode === 'none' && !onDiskVectors) ||
      hnswM > 48
    ) {
      return {
        valid: true,
        posture: 'unindexed-tenant-scan-or-unbounded-ram-oom-risk',
        collectionName,
        quantizationMode,
        hnswM,
        efConstruct,
        onDiskVectors,
        payloadTenantIndexField,
        enforceStrictModeMaxSearchLimit,
      };
    }

    if (quantizationMode === 'none' || efConstruct > 256 || !onDiskVectors) {
      return {
        valid: true,
        posture: 'unquantized-ram-or-high-efconstruct-watch',
        collectionName,
        quantizationMode,
        hnswM,
        efConstruct,
        onDiskVectors,
        payloadTenantIndexField,
        enforceStrictModeMaxSearchLimit,
      };
    }

    return {
      valid: true,
      posture: 'hnsw-quantized-tenant-payload-indexed-hardened',
      collectionName,
      quantizationMode,
      hnswM,
      efConstruct,
      onDiskVectors,
      payloadTenantIndexField,
      enforceStrictModeMaxSearchLimit,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface QdrantHnswQuantizationPayloadIndexPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly QdrantHnswQuantizationPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((qdrantSpec: string, analysis: QdrantHnswQuantizationInspectResult) => void)
      | undefined;
  }

  const DEFAULT_QDRANT_SPEC =
    'collectionName=rag_chunks_prod; quantizationMode=scalar_int8; hnswM=16; efConstruct=128; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_QDRANT_SPEC),
    presets = DEFAULT_QDRANT_HNSW_QUANTIZATION_PAYLOAD_INDEX_PRESETS,
    placeholder = DEFAULT_QDRANT_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: QdrantHnswQuantizationPayloadIndexPolicyInputProps = $props();

  const analysis = $derived(inspectQdrantHnswQuantizationPayloadIndexPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectQdrantHnswQuantizationPayloadIndexPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: QdrantHnswQuantizationPosture): string {
    if (p === 'hnsw-quantized-tenant-payload-indexed-hardened') return 'bg-success/15 text-success';
    if (p === 'unquantized-ram-or-high-efconstruct-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: QdrantHnswQuantizationPosture): string {
    if (p === 'hnsw-quantized-tenant-payload-indexed-hardened') return 'QDRANT HNSW HARDENED';
    if (p === 'unquantized-ram-or-high-efconstruct-watch') return 'RAM / EFCONSTRUCT WATCH';
    if (p === 'unindexed-tenant-scan-or-unbounded-ram-oom-risk') return 'OOM / UNBOUNDED SEARCH RISK';
    return 'INVALID QDRANT SPEC';
  }
</script>

<div
  class={cn('svadmin-qdrant-hnsw-quantization-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="QdrantHnswQuantizationPayloadIndexPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-qdrant-hnsw-quantization-input-field"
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
      data-testid="svadmin-qdrant-hnsw-quantization-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-qdrant-hnsw-quantization-meta">
      {#if analysis.valid}
        {analysis.collectionName} · quant={analysis.quantizationMode} · m={analysis.hnswM} · ef={analysis.efConstruct} · onDisk={analysis.onDiskVectors} · idx={analysis.payloadTenantIndexField}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-qdrant-hnsw-quantization-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.qdrantSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
