<script module lang="ts">
  export type VespaHybridHnswProtonFeedBlockPosture =
    | 'vespa-hybrid-hnsw-proton-feedguard-hardened'
    | 'float32-tensor-or-high-feed-limit-watch'
    | 'proton-feed-exhaustion-or-unfiltered-ann-risk'
    | 'invalid';

  export interface VespaHybridHnswProtonPresetOption {
    readonly label: string;
    readonly vespaSpec: string;
  }

  export interface VespaHybridHnswProtonInspectResult {
    readonly valid: boolean;
    readonly posture: VespaHybridHnswProtonFeedBlockPosture;
    readonly schemaRankProfile: string;
    readonly tensorCellPrecision: 'int8' | 'bfloat16' | 'float32';
    readonly hnswMaxLinksPerNode: number;
    readonly resourceDiskLimitFraction: number;
    readonly resourceMemoryLimitFraction: number;
    readonly matchingMaxHitsPerNode: number;
    readonly enforceTenantAttributeFilterFirst: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_PRECISION = new Set(['int8', 'bfloat16', 'float32']);

  export const DEFAULT_VESPA_HYBRID_HNSW_PROTON_FEED_BLOCK_PRESETS: readonly VespaHybridHnswProtonPresetOption[] =
    [
      {
        label: 'Hardened Vespa Proton (BFloat16 + HNSW M=16 + Disk 0.75 / Mem 0.80 Feed Guard + Filter-First ANN)',
        vespaSpec:
          'schemaRankProfile=hybrid_bm25_colbert_prod; tensorCellPrecision=bfloat16; hnswMaxLinksPerNode=16; resourceDiskLimitFraction=0.75; resourceMemoryLimitFraction=0.80; matchingMaxHitsPerNode=1000; enforceTenantAttributeFilterFirst=true',
      },
      {
        label: 'Float32 Tensor & 0.86 Proton Feed Limit Watch',
        vespaSpec:
          'schemaRankProfile=hybrid_dense_stage; tensorCellPrecision=float32; hnswMaxLinksPerNode=24; resourceDiskLimitFraction=0.85; resourceMemoryLimitFraction=0.86; matchingMaxHitsPerNode=4000; enforceTenantAttributeFilterFirst=true',
      },
      {
        label: 'Proton Feed Exhaustion (0.94) & Unfiltered Cross-Tenant ANN Risk',
        vespaSpec:
          'schemaRankProfile=hybrid_shared_unsafe; tensorCellPrecision=float32; hnswMaxLinksPerNode=64; resourceDiskLimitFraction=0.94; resourceMemoryLimitFraction=0.94; matchingMaxHitsPerNode=40000; enforceTenantAttributeFilterFirst=false',
      },
    ];

  export function inspectVespaHybridHnswProtonFeedBlockPolicySpec(
    raw: string | null | undefined,
  ): VespaHybridHnswProtonInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      schemaRankProfile = '',
    ): VespaHybridHnswProtonInspectResult => ({
      valid: false,
      posture: 'invalid',
      schemaRankProfile,
      tensorCellPrecision: 'bfloat16',
      hnswMaxLinksPerNode: 16,
      resourceDiskLimitFraction: 0.75,
      resourceMemoryLimitFraction: 0.8,
      matchingMaxHitsPerNode: 1000,
      enforceTenantAttributeFilterFirst: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Vespa hybrid HNSW & Proton feed-block policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Vespa Proton policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Vespa Proton policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Vespa directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid Vespa directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const schemaRankProfile = kv['schemaRankProfile'] ?? '';
    const precisionRaw = kv['tensorCellPrecision'] ?? '';
    const hnswLinks = Number(kv['hnswMaxLinksPerNode'] ?? NaN);
    const diskLim = Number(kv['resourceDiskLimitFraction'] ?? NaN);
    const memLim = Number(kv['resourceMemoryLimitFraction'] ?? NaN);
    const maxHits = Number(kv['matchingMaxHitsPerNode'] ?? NaN);
    const filterFirstRaw = kv['enforceTenantAttributeFilterFirst'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(schemaRankProfile) ||
      !ALLOWED_PRECISION.has(precisionRaw) ||
      !Number.isInteger(hnswLinks) ||
      hnswLinks < 8 ||
      hnswLinks > 64 ||
      !Number.isFinite(diskLim) ||
      diskLim < 0.5 ||
      diskLim > 0.95 ||
      !Number.isFinite(memLim) ||
      memLim < 0.5 ||
      memLim > 0.95 ||
      !Number.isInteger(maxHits) ||
      maxHits < 100 ||
      maxHits > 50000 ||
      (filterFirstRaw !== 'true' && filterFirstRaw !== 'false')
    ) {
      return invalidBase(
        'Vespa spec requires schemaRankProfile, tensorCellPrecision=int8|bfloat16|float32, hnswMaxLinksPerNode (8..64), resourceDiskLimitFraction (0.50..0.95), resourceMemoryLimitFraction (0.50..0.95), matchingMaxHitsPerNode (100..50000), and enforceTenantAttributeFilterFirst=true|false.',
        schemaRankProfile,
      );
    }

    const tensorCellPrecision = precisionRaw as 'int8' | 'bfloat16' | 'float32';
    const enforceTenantAttributeFilterFirst = filterFirstRaw === 'true';

    if (
      !enforceTenantAttributeFilterFirst ||
      diskLim > 0.9 ||
      memLim > 0.9 ||
      maxHits > 20000
    ) {
      return {
        valid: true,
        posture: 'proton-feed-exhaustion-or-unfiltered-ann-risk',
        schemaRankProfile,
        tensorCellPrecision,
        hnswMaxLinksPerNode: hnswLinks,
        resourceDiskLimitFraction: diskLim,
        resourceMemoryLimitFraction: memLim,
        matchingMaxHitsPerNode: maxHits,
        enforceTenantAttributeFilterFirst,
      };
    }

    if (
      tensorCellPrecision === 'float32' ||
      diskLim > 0.82 ||
      memLim > 0.84 ||
      hnswLinks > 32 ||
      maxHits > 3000
    ) {
      return {
        valid: true,
        posture: 'float32-tensor-or-high-feed-limit-watch',
        schemaRankProfile,
        tensorCellPrecision,
        hnswMaxLinksPerNode: hnswLinks,
        resourceDiskLimitFraction: diskLim,
        resourceMemoryLimitFraction: memLim,
        matchingMaxHitsPerNode: maxHits,
        enforceTenantAttributeFilterFirst,
      };
    }

    return {
      valid: true,
      posture: 'vespa-hybrid-hnsw-proton-feedguard-hardened',
      schemaRankProfile,
      tensorCellPrecision,
      hnswMaxLinksPerNode: hnswLinks,
      resourceDiskLimitFraction: diskLim,
      resourceMemoryLimitFraction: memLim,
      matchingMaxHitsPerNode: maxHits,
      enforceTenantAttributeFilterFirst,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface VespaHybridHnswProtonFeedBlockPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly VespaHybridHnswProtonPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((vespaSpec: string, analysis: VespaHybridHnswProtonInspectResult) => void)
      | undefined;
  }

  const DEFAULT_VESPA_SPEC =
    'schemaRankProfile=hybrid_bm25_colbert_prod; tensorCellPrecision=bfloat16; hnswMaxLinksPerNode=16; resourceDiskLimitFraction=0.75; resourceMemoryLimitFraction=0.80; matchingMaxHitsPerNode=1000; enforceTenantAttributeFilterFirst=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_VESPA_SPEC),
    presets = DEFAULT_VESPA_HYBRID_HNSW_PROTON_FEED_BLOCK_PRESETS,
    placeholder = DEFAULT_VESPA_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: VespaHybridHnswProtonFeedBlockPolicyInputProps = $props();

  const analysis = $derived(inspectVespaHybridHnswProtonFeedBlockPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectVespaHybridHnswProtonFeedBlockPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: VespaHybridHnswProtonFeedBlockPosture): string {
    if (p === 'vespa-hybrid-hnsw-proton-feedguard-hardened') return 'bg-success/15 text-success';
    if (p === 'float32-tensor-or-high-feed-limit-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: VespaHybridHnswProtonFeedBlockPosture): string {
    if (p === 'vespa-hybrid-hnsw-proton-feedguard-hardened') return 'VESPA PROTON HARDENED';
    if (p === 'float32-tensor-or-high-feed-limit-watch') return 'FLOAT32 / FEED LIMIT WATCH';
    if (p === 'proton-feed-exhaustion-or-unfiltered-ann-risk') return 'FEED EXHAUSTION / ANN RISK';
    return 'INVALID VESPA SPEC';
  }
</script>

<div
  class={cn('svadmin-vespa-hybrid-hnsw-proton-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="VespaHybridHnswProtonFeedBlockPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-vespa-hybrid-hnsw-proton-input-field"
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
      data-testid="svadmin-vespa-hybrid-hnsw-proton-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Vespa Proton presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.vespaSpec)}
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
      rank={analysis.schemaRankProfile} · cell={analysis.tensorCellPrecision} · M={analysis.hnswMaxLinksPerNode} · disk={analysis.resourceDiskLimitFraction} · mem={analysis.resourceMemoryLimitFraction}
    </p>
  {/if}
</div>
