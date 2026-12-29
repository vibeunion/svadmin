<script module lang="ts">
  export type SpicedbZanzibarCaveatQuantizationPosture =
    | 'quantized-zedtoken-bounded-caveat-hardened'
    | 'wide-quantization-or-large-caveat-watch'
    | 'new-enemy-stale-zedtoken-or-caveat-dos-risk'
    | 'invalid';

  export interface SpicedbZanzibarCaveatQuantizationPresetOption {
    readonly label: string;
    readonly spicedbSpec: string;
  }

  export interface SpicedbZanzibarCaveatQuantizationInspectResult {
    readonly valid: boolean;
    readonly posture: SpicedbZanzibarCaveatQuantizationPosture;
    readonly datastoreEngine: string;
    readonly quantizationIntervalSec: number;
    readonly followerReadDelaySec: number;
    readonly maxCaveatExpressionBytes: number;
    readonly dispatchChunkSize: number;
    readonly zedTokenFullConsistencyOnWrite: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_DATASTORES = new Set(['cockroachdb', 'postgres', 'spanner', 'mysql']);

  export const DEFAULT_SPICEDB_ZANZIBAR_CAVEAT_QUANTIZATION_PRESETS: readonly SpicedbZanzibarCaveatQuantizationPresetOption[] =
    [
      {
        label: 'Hardened SpiceDB (CockroachDB + 5s Quantization + 2KB Caveat Cap + ZedToken Write Fence)',
        spicedbSpec:
          'datastoreEngine=cockroachdb; quantizationIntervalSec=5; followerReadDelaySec=4; maxCaveatExpressionBytes=2048; dispatchChunkSize=100; zedTokenFullConsistencyOnWrite=true',
      },
      {
        label: 'Wide 20s Quantization & 8KB CEL Caveat Evaluation Watch',
        spicedbSpec:
          'datastoreEngine=postgres; quantizationIntervalSec=20; followerReadDelaySec=8; maxCaveatExpressionBytes=8192; dispatchChunkSize=250; zedTokenFullConsistencyOnWrite=true',
      },
      {
        label: 'New-Enemy Stale ZedToken Bypass & 64KB Caveat DoS Risk',
        spicedbSpec:
          'datastoreEngine=mysql; quantizationIntervalSec=120; followerReadDelaySec=60; maxCaveatExpressionBytes=65536; dispatchChunkSize=800; zedTokenFullConsistencyOnWrite=false',
      },
    ];

  export function inspectSpicedbZanzibarCaveatQuantizationPolicySpec(
    raw: string | null | undefined,
  ): SpicedbZanzibarCaveatQuantizationInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      datastoreEngine = '',
    ): SpicedbZanzibarCaveatQuantizationInspectResult => ({
      valid: false,
      posture: 'invalid',
      datastoreEngine,
      quantizationIntervalSec: 0,
      followerReadDelaySec: 0,
      maxCaveatExpressionBytes: 0,
      dispatchChunkSize: 0,
      zedTokenFullConsistencyOnWrite: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('SpiceDB Zanzibar caveat & quantization policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'SpiceDB Zanzibar caveat & quantization policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in SpiceDB Zanzibar policy spec.`,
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
        return invalidBase(`Malformed SpiceDB directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid SpiceDB directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const datastoreEngine = kv['datastoreEngine'] ?? '';
    const quantizationIntervalSec = Number(kv['quantizationIntervalSec'] ?? NaN);
    const followerReadDelaySec = Number(kv['followerReadDelaySec'] ?? NaN);
    const maxCaveatExpressionBytes = Number(kv['maxCaveatExpressionBytes'] ?? NaN);
    const dispatchChunkSize = Number(kv['dispatchChunkSize'] ?? NaN);
    const zedTokenRaw = kv['zedTokenFullConsistencyOnWrite'] ?? '';

    if (
      !ALLOWED_DATASTORES.has(datastoreEngine) ||
      !Number.isInteger(quantizationIntervalSec) ||
      quantizationIntervalSec < 1 ||
      quantizationIntervalSec > 300 ||
      !Number.isInteger(followerReadDelaySec) ||
      followerReadDelaySec < 0 ||
      followerReadDelaySec > 120 ||
      !Number.isInteger(maxCaveatExpressionBytes) ||
      maxCaveatExpressionBytes < 128 ||
      maxCaveatExpressionBytes > 65536 ||
      !Number.isInteger(dispatchChunkSize) ||
      dispatchChunkSize < 10 ||
      dispatchChunkSize > 1000 ||
      (zedTokenRaw !== 'true' && zedTokenRaw !== 'false')
    ) {
      return invalidBase(
        'SpiceDB spec requires datastoreEngine (cockroachdb|postgres|spanner|mysql), quantizationIntervalSec (1..300), followerReadDelaySec (0..120), maxCaveatExpressionBytes (128..65536), dispatchChunkSize (10..1000), and zedTokenFullConsistencyOnWrite=true|false.',
        datastoreEngine,
      );
    }

    const zedTokenFullConsistencyOnWrite = zedTokenRaw === 'true';

    if (
      !zedTokenFullConsistencyOnWrite ||
      quantizationIntervalSec > 60 ||
      followerReadDelaySec > 30 ||
      maxCaveatExpressionBytes > 16384 ||
      dispatchChunkSize > 500
    ) {
      return {
        valid: true,
        posture: 'new-enemy-stale-zedtoken-or-caveat-dos-risk',
        datastoreEngine,
        quantizationIntervalSec,
        followerReadDelaySec,
        maxCaveatExpressionBytes,
        dispatchChunkSize,
        zedTokenFullConsistencyOnWrite,
      };
    }

    if (
      quantizationIntervalSec > 10 ||
      followerReadDelaySec > 5 ||
      maxCaveatExpressionBytes > 4096 ||
      dispatchChunkSize > 200
    ) {
      return {
        valid: true,
        posture: 'wide-quantization-or-large-caveat-watch',
        datastoreEngine,
        quantizationIntervalSec,
        followerReadDelaySec,
        maxCaveatExpressionBytes,
        dispatchChunkSize,
        zedTokenFullConsistencyOnWrite,
      };
    }

    return {
      valid: true,
      posture: 'quantized-zedtoken-bounded-caveat-hardened',
      datastoreEngine,
      quantizationIntervalSec,
      followerReadDelaySec,
      maxCaveatExpressionBytes,
      dispatchChunkSize,
      zedTokenFullConsistencyOnWrite,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SpicedbZanzibarCaveatQuantizationPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SpicedbZanzibarCaveatQuantizationPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((spicedbSpec: string, analysis: SpicedbZanzibarCaveatQuantizationInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'datastoreEngine=cockroachdb; quantizationIntervalSec=5; followerReadDelaySec=4; maxCaveatExpressionBytes=2048; dispatchChunkSize=100; zedTokenFullConsistencyOnWrite=true',
    ),
    presets = DEFAULT_SPICEDB_ZANZIBAR_CAVEAT_QUANTIZATION_PRESETS,
    placeholder = 'datastoreEngine=cockroachdb; quantizationIntervalSec=5; followerReadDelaySec=4; maxCaveatExpressionBytes=2048; dispatchChunkSize=100; zedTokenFullConsistencyOnWrite=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: SpicedbZanzibarCaveatQuantizationPolicyInputProps = $props();

  const analysis = $derived(inspectSpicedbZanzibarCaveatQuantizationPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectSpicedbZanzibarCaveatQuantizationPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: SpicedbZanzibarCaveatQuantizationPosture): string {
    if (p === 'quantized-zedtoken-bounded-caveat-hardened') return 'bg-success/15 text-success';
    if (p === 'wide-quantization-or-large-caveat-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SpicedbZanzibarCaveatQuantizationPosture): string {
    if (p === 'quantized-zedtoken-bounded-caveat-hardened') return 'SPICEDB ZANZIBAR HARDENED';
    if (p === 'wide-quantization-or-large-caveat-watch') return 'QUANTIZATION / CAVEAT WATCH';
    if (p === 'new-enemy-stale-zedtoken-or-caveat-dos-risk') return 'NEW-ENEMY / CAVEAT DOS RISK';
    return 'INVALID SPICEDB SPEC';
  }
</script>

<div
  class={cn('svadmin-spicedb-zanzibar-caveat-quantization-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SpicedbZanzibarCaveatQuantizationPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-spicedb-zanzibar-caveat-input-field"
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
      data-testid="svadmin-spicedb-zanzibar-caveat-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-spicedb-zanzibar-caveat-meta">
      {#if analysis.valid}
        {analysis.datastoreEngine} · quant={analysis.quantizationIntervalSec}s · followerDelay={analysis.followerReadDelaySec}s · caveatMax={analysis.maxCaveatExpressionBytes}B · chunk={analysis.dispatchChunkSize} · zedFence={analysis.zedTokenFullConsistencyOnWrite}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-spicedb-zanzibar-caveat-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.spicedbSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
