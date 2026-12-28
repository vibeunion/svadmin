<script module lang="ts">
  export type TikvRaftstoreRegionSplitPosture =
    | 'raftstore-hibernate-bounded-coprocessor-hardened'
    | 'large-region-or-relaxed-coprocessor-watch'
    | 'unhibernated-hotspot-or-compaction-stall-risk'
    | 'invalid';

  export interface TikvRaftstoreRegionSplitPresetOption {
    readonly label: string;
    readonly tikvSpec: string;
  }

  export interface TikvRaftstoreRegionSplitInspectResult {
    readonly valid: boolean;
    readonly posture: TikvRaftstoreRegionSplitPosture;
    readonly keyspaceCluster: string;
    readonly regionSplitSizeMb: number;
    readonly raftStoreThreads: number;
    readonly hibernateRegions: boolean;
    readonly coprocessorReadTimeoutMs: number;
    readonly flowControlHardPendingCompactionGb: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_TIKV_RAFTSTORE_REGION_SPLIT_PRESETS: readonly TikvRaftstoreRegionSplitPresetOption[] =
    [
      {
        label: 'Hardened Raftstore (96MB Split + Hibernate Regions + 5s Coprocessor Cap)',
        tikvSpec:
          'keyspaceCluster=tidb-ledger-prod; regionSplitSizeMb=96; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=5000; flowControlHardPendingCompactionGb=256',
      },
      {
        label: 'Large 256MB Region & Relaxed 20s Coprocessor Scan Watch',
        tikvSpec:
          'keyspaceCluster=tidb-analytics-warm; regionSplitSizeMb=256; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=20000; flowControlHardPendingCompactionGb=512',
      },
      {
        label: 'Disabled Hibernate-Regions Raft Heartbeat Storm & Write-Stall Risk',
        tikvSpec:
          'keyspaceCluster=legacy-kv-raw; regionSplitSizeMb=512; raftStoreThreads=1; hibernateRegions=false; coprocessorReadTimeoutMs=45000; flowControlHardPendingCompactionGb=1024',
      },
    ];

  export function inspectTikvRaftstoreRegionSplitPolicySpec(
    raw: string | null | undefined,
  ): TikvRaftstoreRegionSplitInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      keyspaceCluster = '',
    ): TikvRaftstoreRegionSplitInspectResult => ({
      valid: false,
      posture: 'invalid',
      keyspaceCluster,
      regionSplitSizeMb: 0,
      raftStoreThreads: 0,
      hibernateRegions: true,
      coprocessorReadTimeoutMs: 0,
      flowControlHardPendingCompactionGb: 0,
      error,
    });
    if (!trimmed) {
      return invalidBase('TiKV Raftstore region-split policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('TiKV Raftstore region-split policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in TiKV Raftstore region-split policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed TiKV directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,42}$/u.test(key) || !val) {
        return invalidBase(`Invalid TiKV directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const keyspaceCluster = kv['keyspaceCluster'] ?? '';
    const regionSplitSizeMb = Number(kv['regionSplitSizeMb'] ?? NaN);
    const raftStoreThreads = Number(kv['raftStoreThreads'] ?? NaN);
    const hibernateRaw = kv['hibernateRegions'] ?? '';
    const coprocessorReadTimeoutMs = Number(kv['coprocessorReadTimeoutMs'] ?? NaN);
    const flowControlHardPendingCompactionGb = Number(
      kv['flowControlHardPendingCompactionGb'] ?? NaN,
    );

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(keyspaceCluster) ||
      !Number.isInteger(regionSplitSizeMb) ||
      regionSplitSizeMb < 32 ||
      regionSplitSizeMb > 512 ||
      !Number.isInteger(raftStoreThreads) ||
      raftStoreThreads < 1 ||
      raftStoreThreads > 16 ||
      (hibernateRaw !== 'true' && hibernateRaw !== 'false') ||
      !Number.isInteger(coprocessorReadTimeoutMs) ||
      coprocessorReadTimeoutMs < 500 ||
      coprocessorReadTimeoutMs > 60000 ||
      !Number.isInteger(flowControlHardPendingCompactionGb) ||
      flowControlHardPendingCompactionGb < 64 ||
      flowControlHardPendingCompactionGb > 1024
    ) {
      return invalidBase(
        'TiKV spec requires keyspaceCluster, regionSplitSizeMb (32..512), raftStoreThreads (1..16), hibernateRegions=true|false, coprocessorReadTimeoutMs (500..60000), and flowControlHardPendingCompactionGb (64..1024).',
        keyspaceCluster,
      );
    }

    const hibernateRegions = hibernateRaw === 'true';

    if (
      !hibernateRegions ||
      raftStoreThreads < 2 ||
      regionSplitSizeMb > 384 ||
      coprocessorReadTimeoutMs > 30000 ||
      flowControlHardPendingCompactionGb > 768
    ) {
      return {
        valid: true,
        posture: 'unhibernated-hotspot-or-compaction-stall-risk',
        keyspaceCluster,
        regionSplitSizeMb,
        raftStoreThreads,
        hibernateRegions,
        coprocessorReadTimeoutMs,
        flowControlHardPendingCompactionGb,
      };
    }

    if (
      regionSplitSizeMb > 128 ||
      coprocessorReadTimeoutMs > 10000 ||
      flowControlHardPendingCompactionGb > 384
    ) {
      return {
        valid: true,
        posture: 'large-region-or-relaxed-coprocessor-watch',
        keyspaceCluster,
        regionSplitSizeMb,
        raftStoreThreads,
        hibernateRegions,
        coprocessorReadTimeoutMs,
        flowControlHardPendingCompactionGb,
      };
    }

    return {
      valid: true,
      posture: 'raftstore-hibernate-bounded-coprocessor-hardened',
      keyspaceCluster,
      regionSplitSizeMb,
      raftStoreThreads,
      hibernateRegions,
      coprocessorReadTimeoutMs,
      flowControlHardPendingCompactionGb,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface TikvRaftstoreRegionSplitPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly TikvRaftstoreRegionSplitPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((tikvSpec: string, analysis: TikvRaftstoreRegionSplitInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'keyspaceCluster=tidb-ledger-prod; regionSplitSizeMb=96; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=5000; flowControlHardPendingCompactionGb=256',
    ),
    presets = DEFAULT_TIKV_RAFTSTORE_REGION_SPLIT_PRESETS,
    placeholder = 'keyspaceCluster=tidb-ledger-prod; regionSplitSizeMb=96; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=5000; flowControlHardPendingCompactionGb=256',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: TikvRaftstoreRegionSplitPolicyInputProps = $props();

  const analysis = $derived(inspectTikvRaftstoreRegionSplitPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectTikvRaftstoreRegionSplitPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: TikvRaftstoreRegionSplitPosture): string {
    if (p === 'raftstore-hibernate-bounded-coprocessor-hardened') return 'bg-success/15 text-success';
    if (p === 'large-region-or-relaxed-coprocessor-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: TikvRaftstoreRegionSplitPosture): string {
    if (p === 'raftstore-hibernate-bounded-coprocessor-hardened') return 'TIKV RAFTSTORE HARDENED';
    if (p === 'large-region-or-relaxed-coprocessor-watch') return 'LARGE REGION / COP WATCH';
    if (p === 'unhibernated-hotspot-or-compaction-stall-risk') return 'HEARTBEAT / STALL RISK';
    return 'INVALID TIKV SPEC';
  }
</script>

<div
  class={cn('svadmin-tikv-raftstore-region-split-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="TikvRaftstoreRegionSplitPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-tikv-raftstore-region-split-input-field"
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
      data-testid="svadmin-tikv-raftstore-region-split-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-tikv-raftstore-region-split-meta">
      {#if analysis.valid}
        {analysis.keyspaceCluster} · split={analysis.regionSplitSizeMb}MB · raftThreads={analysis.raftStoreThreads} · hibernate={analysis.hibernateRegions} · copTimeout={analysis.coprocessorReadTimeoutMs}ms · stallCap={analysis.flowControlHardPendingCompactionGb}GB
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-tikv-raftstore-region-split-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.tikvSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
