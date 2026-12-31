<script module lang="ts">
  export type CassandraSaiUcsCompactionTombstonePosture =
    | 'sai-ucs-bti-trie-tombstone-bounded-hardened'
    | 'legacy-big-sstable-or-zero-lambda-sstable-sprawl-watch'
    | 'unsafe-sstable-expiration-tombstone-storm-or-unbounded-hints-risk'
    | 'invalid';

  export interface CassandraSaiUcsPolicyPresetOption {
    readonly label: string;
    readonly cassandraSaiUcsPolicySpec: string;
  }

  export interface CassandraSaiUcsPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: CassandraSaiUcsCompactionTombstonePosture;
    readonly keyspaceTableProfile: string;
    readonly ucsScalingParameters: 'T4' | 'T8' | 'L4' | 'L8' | 'N';
    readonly sstableGrowthLambda: number;
    readonly baseShardCount: number;
    readonly sstableFormat: 'bti' | 'big';
    readonly saiIndexesPerQueryWarnThreshold: number;
    readonly saiIndexesPerQueryFailThreshold: number;
    readonly tombstoneWarnThreshold: number;
    readonly tombstoneFailureThreshold: number;
    readonly hintWindowPersistentEnabled: boolean;
    readonly unsafeAggressiveSstableExpiration: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_CASSANDRA_SAI_UCS_COMPACTION_TOMBSTONE_PRESETS: readonly CassandraSaiUcsPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Cassandra 5.0+ SAI + UCS T4 + BTI Trie SSTables (lambda=0.333 + SAI 32/64 + Tombstone 1k/50k + Persistent Hints)',
        cassandraSaiUcsPolicySpec:
          'keyspaceTableProfile=payments_ks.ledger_events; ucsScalingParameters=T4; sstableGrowthLambda=0.333; baseShardCount=4; sstableFormat=bti; saiIndexesPerQueryWarnThreshold=32; saiIndexesPerQueryFailThreshold=64; tombstoneWarnThreshold=1000; tombstoneFailureThreshold=50000; hintWindowPersistentEnabled=true; unsafeAggressiveSstableExpiration=false',
      },
      {
        label:
          'Legacy BIG SSTable Format & Zero Growth Lambda Multi-TiB SSTable Metadata Sprawl Watch',
        cassandraSaiUcsPolicySpec:
          'keyspaceTableProfile=analytics_ks.session_Rollup; ucsScalingParameters=L4; sstableGrowthLambda=0; baseShardCount=4; sstableFormat=big; saiIndexesPerQueryWarnThreshold=48; saiIndexesPerQueryFailThreshold=128; tombstoneWarnThreshold=5000; tombstoneFailureThreshold=100000; hintWindowPersistentEnabled=true; unsafeAggressiveSstableExpiration=false',
      },
      {
        label:
          'Unsafe Aggressive SSTable Expiration Resurrection, High Tombstone Abort Ceiling & Non-Persistent Hints Risk',
        cassandraSaiUcsPolicySpec:
          'keyspaceTableProfile=queue_ks.ephemeral_jobs; ucsScalingParameters=T8; sstableGrowthLambda=0; baseShardCount=1; sstableFormat=big; saiIndexesPerQueryWarnThreshold=96; saiIndexesPerQueryFailThreshold=256; tombstoneWarnThreshold=25000; tombstoneFailureThreshold=300000; hintWindowPersistentEnabled=false; unsafeAggressiveSstableExpiration=true',
      },
    ];

  export function inspectCassandraSaiUcsCompactionTombstonePolicySpec(
    raw: string | null | undefined,
  ): CassandraSaiUcsPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      keyspaceTableProfile = '',
    ): CassandraSaiUcsPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      keyspaceTableProfile,
      ucsScalingParameters: 'T4',
      sstableGrowthLambda: 0.333,
      baseShardCount: 4,
      sstableFormat: 'bti',
      saiIndexesPerQueryWarnThreshold: 32,
      saiIndexesPerQueryFailThreshold: 64,
      tombstoneWarnThreshold: 1000,
      tombstoneFailureThreshold: 50000,
      hintWindowPersistentEnabled: true,
      unsafeAggressiveSstableExpiration: false,
      error,
    });

    if (!trimmed) {
      return invalidBase('Apache Cassandra 5.0+ SAI & UCS compaction policy specification is required.');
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

    const profile = kv['keyspaceTableProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase('keyspaceTableProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.');
    }

    const scaling = kv['ucsScalingParameters'];
    if (
      scaling !== 'T4' &&
      scaling !== 'T8' &&
      scaling !== 'L4' &&
      scaling !== 'L8' &&
      scaling !== 'N'
    ) {
      return invalidBase(
        'ucsScalingParameters must be one of T4, T8, L4, L8, or N.',
        profile,
      );
    }

    const lambda = Number(kv['sstableGrowthLambda']);
    const baseShards = Number(kv['baseShardCount']);
    if (
      !Number.isFinite(lambda) ||
      lambda < 0 ||
      lambda > 1 ||
      !Number.isInteger(baseShards) ||
      baseShards < 1 ||
      baseShards > 64
    ) {
      return invalidBase(
        'sstableGrowthLambda must be in [0, 1] and baseShardCount must be an integer in 1..64.',
        profile,
      );
    }

    const fmt = kv['sstableFormat'];
    if (fmt !== 'bti' && fmt !== 'big') {
      return invalidBase('sstableFormat must be "bti" (CEP-25 Trie) or "big".', profile);
    }

    const saiWarn = Number(kv['saiIndexesPerQueryWarnThreshold']);
    const saiFail = Number(kv['saiIndexesPerQueryFailThreshold']);
    if (
      !Number.isInteger(saiWarn) ||
      saiWarn < 4 ||
      saiWarn > 128 ||
      !Number.isInteger(saiFail) ||
      saiFail <= saiWarn ||
      saiFail > 512
    ) {
      return invalidBase(
        'saiIndexesPerQueryWarnThreshold (4..128) must be strictly less than saiIndexesPerQueryFailThreshold (..512).',
        profile,
      );
    }

    const tombWarn = Number(kv['tombstoneWarnThreshold']);
    const tombFail = Number(kv['tombstoneFailureThreshold']);
    if (
      !Number.isInteger(tombWarn) ||
      tombWarn < 100 ||
      tombWarn > 50000 ||
      !Number.isInteger(tombFail) ||
      tombFail <= tombWarn ||
      tombFail > 500000
    ) {
      return invalidBase(
        'tombstoneWarnThreshold (100..50000) must be strictly less than tombstoneFailureThreshold (..500000).',
        profile,
      );
    }

    const hintPersist = parseBool('hintWindowPersistentEnabled');
    const unsafeExp = parseBool('unsafeAggressiveSstableExpiration');
    if (hintPersist === null || unsafeExp === null) {
      return invalidBase(
        'hintWindowPersistentEnabled and unsafeAggressiveSstableExpiration must be explicit booleans (true|false).',
        profile,
      );
    }

    let posture: CassandraSaiUcsCompactionTombstonePosture =
      'sai-ucs-bti-trie-tombstone-bounded-hardened';
    if (unsafeExp || !hintPersist || tombFail > 150000 || saiFail > 160) {
      posture = 'unsafe-sstable-expiration-tombstone-storm-or-unbounded-hints-risk';
    } else if (fmt === 'big' || lambda === 0 || saiWarn > 32 || tombWarn > 2000) {
      posture = 'legacy-big-sstable-or-zero-lambda-sstable-sprawl-watch';
    }

    return {
      valid: true,
      posture,
      keyspaceTableProfile: profile,
      ucsScalingParameters: scaling,
      sstableGrowthLambda: lambda,
      baseShardCount: baseShards,
      sstableFormat: fmt,
      saiIndexesPerQueryWarnThreshold: saiWarn,
      saiIndexesPerQueryFailThreshold: saiFail,
      tombstoneWarnThreshold: tombWarn,
      tombstoneFailureThreshold: tombFail,
      hintWindowPersistentEnabled: hintPersist,
      unsafeAggressiveSstableExpiration: unsafeExp,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CassandraSaiUcsCompactionTombstonePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CassandraSaiUcsPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          cassandraSaiUcsPolicySpec: string,
          analysis: CassandraSaiUcsPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_CASSANDRA_SPEC =
    'keyspaceTableProfile=payments_ks.ledger_events; ucsScalingParameters=T4; sstableGrowthLambda=0.333; baseShardCount=4; sstableFormat=bti; saiIndexesPerQueryWarnThreshold=32; saiIndexesPerQueryFailThreshold=64; tombstoneWarnThreshold=1000; tombstoneFailureThreshold=50000; hintWindowPersistentEnabled=true; unsafeAggressiveSstableExpiration=false';

  let {
    id,
    name,
    value = $bindable(DEFAULT_CASSANDRA_SPEC),
    presets = DEFAULT_CASSANDRA_SAI_UCS_COMPACTION_TOMBSTONE_PRESETS,
    placeholder = DEFAULT_CASSANDRA_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: CassandraSaiUcsCompactionTombstonePolicyInputProps = $props();

  const analysis = $derived(inspectCassandraSaiUcsCompactionTombstonePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCassandraSaiUcsCompactionTombstonePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CassandraSaiUcsCompactionTombstonePosture): string {
    if (p === 'sai-ucs-bti-trie-tombstone-bounded-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'legacy-big-sstable-or-zero-lambda-sstable-sprawl-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CassandraSaiUcsCompactionTombstonePosture): string {
    if (p === 'sai-ucs-bti-trie-tombstone-bounded-hardened') {
      return 'CASSANDRA 5 SAI+UCS HARDENED';
    }
    if (p === 'legacy-big-sstable-or-zero-lambda-sstable-sprawl-watch') {
      return 'BIG FORMAT / LAMBDA=0 WATCH';
    }
    if (p === 'unsafe-sstable-expiration-tombstone-storm-or-unbounded-hints-risk') {
      return 'TOMBSTONE / RESURRECTION RISK';
    }
    return 'INVALID CASSANDRA POLICY';
  }
</script>

<div
  class={cn('svadmin-cassandra-sai-ucs-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CassandraSaiUcsCompactionTombstonePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cassandra-sai-ucs-policy-input-field"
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
      data-testid="svadmin-cassandra-sai-ucs-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Apache Cassandra 5.0 SAI and UCS presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.cassandraSaiUcsPolicySpec)}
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
      table={analysis.keyspaceTableProfile} · ucs={analysis.ucsScalingParameters}/λ={analysis.sstableGrowthLambda} · fmt={analysis.sstableFormat} · sai={analysis.saiIndexesPerQueryWarnThreshold}/{analysis.saiIndexesPerQueryFailThreshold}
    </p>
  {/if}
</div>
