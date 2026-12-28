<script module lang="ts">
  export type RookCephPoolCrushScrubPosture =
    | 'crush-zone-quorum-scrub-hardened'
    | 'host-domain-or-pg-warn-watch'
    | 'minsize1-splitbrain-or-no-scrub-risk'
    | 'invalid';

  export interface RookCephPoolCrushScrubPresetOption {
    readonly label: string;
    readonly rookCephSpec: string;
  }

  export interface RookCephPoolCrushScrubInspectResult {
    readonly valid: boolean;
    readonly posture: RookCephPoolCrushScrubPosture;
    readonly poolName: string;
    readonly replicaSize: number;
    readonly minSize: number;
    readonly failureDomain: 'zone' | 'rack' | 'host' | 'osd';
    readonly pgAutoscaleMode: 'on' | 'warn' | 'off';
    readonly deepScrubIntervalHours: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_ROOK_CEPH_POOL_CRUSH_SCRUB_PRESETS: readonly RookCephPoolCrushScrubPresetOption[] =
    [
      {
        label: 'Hardened CRUSH Zone Quorum (3x/minSize=2 + PG Autoscale + Weekly Deep Scrub)',
        rookCephSpec:
          'poolName=rbd-nvme-prod; replicaSize=3; minSize=2; failureDomain=zone; pgAutoscaleMode=on; deepScrubIntervalHours=168',
      },
      {
        label: 'Host-Level Failure Domain & PG Warn-Only Watch',
        rookCephSpec:
          'poolName=cephfs-analytics-warm; replicaSize=3; minSize=2; failureDomain=host; pgAutoscaleMode=warn; deepScrubIntervalHours=336',
      },
      {
        label: 'MinSize=1 Split-Brain Write & Unbounded Scrub Silent Bit-Rot Risk',
        rookCephSpec:
          'poolName=legacy-scratch-rbd; replicaSize=2; minSize=1; failureDomain=osd; pgAutoscaleMode=off; deepScrubIntervalHours=1440',
      },
    ];

  export function inspectRookCephPoolCrushScrubPolicySpec(
    raw: string | null | undefined,
  ): RookCephPoolCrushScrubInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (error: string, poolName = ''): RookCephPoolCrushScrubInspectResult => ({
      valid: false,
      posture: 'invalid',
      poolName,
      replicaSize: 0,
      minSize: 0,
      failureDomain: 'zone',
      pgAutoscaleMode: 'on',
      deepScrubIntervalHours: 0,
      error,
    });
    if (!trimmed) {
      return invalidBase('Rook-Ceph CRUSH & scrub policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Rook-Ceph CRUSH & scrub policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Rook-Ceph CRUSH & scrub policy spec.`,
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
        return invalidBase(`Malformed Rook-Ceph directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return invalidBase(`Invalid Rook-Ceph directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const poolName = kv['poolName'] ?? '';
    const replicaSize = Number(kv['replicaSize'] ?? NaN);
    const minSize = Number(kv['minSize'] ?? NaN);
    const domainRaw = kv['failureDomain'] ?? '';
    const autoscaleRaw = kv['pgAutoscaleMode'] ?? '';
    const deepScrubIntervalHours = Number(kv['deepScrubIntervalHours'] ?? NaN);

    const validDomains = ['zone', 'rack', 'host', 'osd'] as const;
    const validAutoscale = ['on', 'warn', 'off'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(poolName) ||
      !Number.isInteger(replicaSize) ||
      replicaSize < 1 ||
      replicaSize > 7 ||
      !Number.isInteger(minSize) ||
      minSize < 1 ||
      minSize > replicaSize ||
      !(validDomains as readonly string[]).includes(domainRaw) ||
      !(validAutoscale as readonly string[]).includes(autoscaleRaw) ||
      !Number.isInteger(deepScrubIntervalHours) ||
      deepScrubIntervalHours < 24 ||
      deepScrubIntervalHours > 2160
    ) {
      return invalidBase(
        'Rook-Ceph spec requires poolName, replicaSize (1..7), minSize (1..replicaSize), failureDomain=zone|rack|host|osd, pgAutoscaleMode=on|warn|off, and deepScrubIntervalHours (24..2160).',
        poolName,
      );
    }

    const failureDomain = domainRaw as RookCephPoolCrushScrubInspectResult['failureDomain'];
    const pgAutoscaleMode = autoscaleRaw as RookCephPoolCrushScrubInspectResult['pgAutoscaleMode'];

    if (
      replicaSize < 3 ||
      minSize < 2 ||
      failureDomain === 'osd' ||
      pgAutoscaleMode === 'off' ||
      deepScrubIntervalHours > 720
    ) {
      return {
        valid: true,
        posture: 'minsize1-splitbrain-or-no-scrub-risk',
        poolName,
        replicaSize,
        minSize,
        failureDomain,
        pgAutoscaleMode,
        deepScrubIntervalHours,
      };
    }

    if (
      failureDomain === 'host' ||
      pgAutoscaleMode === 'warn' ||
      deepScrubIntervalHours > 336
    ) {
      return {
        valid: true,
        posture: 'host-domain-or-pg-warn-watch',
        poolName,
        replicaSize,
        minSize,
        failureDomain,
        pgAutoscaleMode,
        deepScrubIntervalHours,
      };
    }

    return {
      valid: true,
      posture: 'crush-zone-quorum-scrub-hardened',
      poolName,
      replicaSize,
      minSize,
      failureDomain,
      pgAutoscaleMode,
      deepScrubIntervalHours,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface RookCephPoolCrushScrubPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly RookCephPoolCrushScrubPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((rookCephSpec: string, analysis: RookCephPoolCrushScrubInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'poolName=rbd-nvme-prod; replicaSize=3; minSize=2; failureDomain=zone; pgAutoscaleMode=on; deepScrubIntervalHours=168',
    ),
    presets = DEFAULT_ROOK_CEPH_POOL_CRUSH_SCRUB_PRESETS,
    placeholder = 'poolName=rbd-nvme-prod; replicaSize=3; minSize=2; failureDomain=zone; pgAutoscaleMode=on; deepScrubIntervalHours=168',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: RookCephPoolCrushScrubPolicyInputProps = $props();

  const analysis = $derived(inspectRookCephPoolCrushScrubPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectRookCephPoolCrushScrubPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: RookCephPoolCrushScrubPosture): string {
    if (p === 'crush-zone-quorum-scrub-hardened') return 'bg-success/15 text-success';
    if (p === 'host-domain-or-pg-warn-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: RookCephPoolCrushScrubPosture): string {
    if (p === 'crush-zone-quorum-scrub-hardened') return 'ROOK-CEPH CRUSH HARDENED';
    if (p === 'host-domain-or-pg-warn-watch') return 'HOST DOMAIN / PG WARN WATCH';
    if (p === 'minsize1-splitbrain-or-no-scrub-risk') return 'MINSIZE=1 / BIT-ROT RISK';
    return 'INVALID ROOK-CEPH SPEC';
  }
</script>

<div
  class={cn('svadmin-rook-ceph-crush-scrub-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="RookCephPoolCrushScrubPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-rook-ceph-crush-scrub-input-field"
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
      data-testid="svadmin-rook-ceph-crush-scrub-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-rook-ceph-crush-scrub-meta">
      {#if analysis.valid}
        {analysis.poolName} · size={analysis.replicaSize}/{analysis.minSize} · crush={analysis.failureDomain} · pgAuto={analysis.pgAutoscaleMode} · deepScrub={analysis.deepScrubIntervalHours}h
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-rook-ceph-crush-scrub-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.rookCephSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
