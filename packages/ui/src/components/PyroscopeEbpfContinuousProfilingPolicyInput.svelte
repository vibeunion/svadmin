<script module lang="ts">
  export type PyroscopeEbpfContinuousProfilingPosture =
    | 'pyroscope-ebpf-prime19hz-bounded-caps-hardened'
    | 'elevated-hz-timer-lockstep-or-wide-series-retention-watch'
    | 'pid-label-blowup-privileged-or-unbounded-series-risk'
    | 'invalid';

  export interface PyroscopeEbpfPolicyPresetOption {
    readonly label: string;
    readonly pyroscopePolicySpec: string;
  }

  export interface PyroscopeEbpfPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: PyroscopeEbpfContinuousProfilingPosture;
    readonly profilerProfile: string;
    readonly sampleRateHz: number;
    readonly enablePidLabel: boolean;
    readonly maxGlobalSeriesPerTenant: number;
    readonly maxProfileSizeMib: number;
    readonly retentionDays: number;
    readonly useLeastPrivilegeBpfCaps: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  function isPrimeInt(n: number): boolean {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i += 1) {
      if (n % i === 0) return false;
    }
    return true;
  }

  export const DEFAULT_PYROSCOPE_EBPF_CONTINUOUS_PROFILING_PRESETS: readonly PyroscopeEbpfPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Grafana Pyroscope eBPF (Prime 19 Hz + PID Label Off + 5000 Max Series + Least-Privilege CAP_BPF)',
        pyroscopePolicySpec:
          'profilerProfile=pyroscope-alloy-ebpf-prod; sampleRateHz=19; enablePidLabel=false; maxGlobalSeriesPerTenant=5000; maxProfileSizeMib=4; retentionDays=14; useLeastPrivilegeBpfCaps=true',
      },
      {
        label:
          '50 Hz Non-Prime Timer Lockstep & 30000 Tenant Series Retention Watch',
        pyroscopePolicySpec:
          'profilerProfile=pyroscope-alloy-ebpf-stage; sampleRateHz=50; enablePidLabel=false; maxGlobalSeriesPerTenant=30000; maxProfileSizeMib=16; retentionDays=120; useLeastPrivilegeBpfCaps=true',
      },
      {
        label:
          'PID High-Cardinality Blowup, Unbounded Series, Infinite Retention & Privileged DaemonSet Risk',
        pyroscopePolicySpec:
          'profilerProfile=pyroscope-legacy-unsafe; sampleRateHz=150; enablePidLabel=true; maxGlobalSeriesPerTenant=0; maxProfileSizeMib=24; retentionDays=0; useLeastPrivilegeBpfCaps=false',
      },
    ];

  export function inspectPyroscopeEbpfContinuousProfilingPolicySpec(
    raw: string | null | undefined,
  ): PyroscopeEbpfPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      profilerProfile = '',
    ): PyroscopeEbpfPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      profilerProfile,
      sampleRateHz: 19,
      enablePidLabel: false,
      maxGlobalSeriesPerTenant: 5000,
      maxProfileSizeMib: 4,
      retentionDays: 14,
      useLeastPrivilegeBpfCaps: true,
      error,
    });
    if (!trimmed) {
      return invalidBase(
        'Grafana Pyroscope eBPF continuous profiling policy spec cannot be empty.',
      );
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Pyroscope eBPF policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Pyroscope eBPF policy spec.`,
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
        return invalidBase(
          `Malformed Pyroscope directive "${clause}"; expected key=value.`,
        );
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(
          `Invalid Pyroscope directive key or empty value in "${clause}".`,
        );
      }
      kv[key] = val;
    }

    const profilerProfile = kv['profilerProfile'] ?? '';
    const sampleRateHz = Number(kv['sampleRateHz'] ?? NaN);
    const pidRaw = kv['enablePidLabel'] ?? '';
    const maxGlobalSeriesPerTenant = Number(
      kv['maxGlobalSeriesPerTenant'] ?? NaN,
    );
    const maxProfileSizeMib = Number(kv['maxProfileSizeMib'] ?? NaN);
    const retentionDays = Number(kv['retentionDays'] ?? NaN);
    const capsRaw = kv['useLeastPrivilegeBpfCaps'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(profilerProfile) ||
      !Number.isInteger(sampleRateHz) ||
      sampleRateHz < 7 ||
      sampleRateHz > 250 ||
      (pidRaw !== 'true' && pidRaw !== 'false') ||
      !Number.isInteger(maxGlobalSeriesPerTenant) ||
      maxGlobalSeriesPerTenant < 0 ||
      maxGlobalSeriesPerTenant > 100000 ||
      !Number.isInteger(maxProfileSizeMib) ||
      maxProfileSizeMib < 1 ||
      maxProfileSizeMib > 32 ||
      !Number.isInteger(retentionDays) ||
      retentionDays < 0 ||
      retentionDays > 365 ||
      (capsRaw !== 'true' && capsRaw !== 'false')
    ) {
      return invalidBase(
        'Pyroscope eBPF policy requires valid profilerProfile, sampleRateHz [7..250], maxGlobalSeriesPerTenant [0..100000], maxProfileSizeMib [1..32], retentionDays [0..365], and boolean flags.',
        profilerProfile,
      );
    }

    const enablePidLabel = pidRaw === 'true';
    const useLeastPrivilegeBpfCaps = capsRaw === 'true';

    if (
      enablePidLabel ||
      !useLeastPrivilegeBpfCaps ||
      maxGlobalSeriesPerTenant === 0 ||
      maxGlobalSeriesPerTenant > 50000 ||
      retentionDays === 0 ||
      sampleRateHz >= 100
    ) {
      return {
        valid: true,
        posture: 'pid-label-blowup-privileged-or-unbounded-series-risk',
        profilerProfile,
        sampleRateHz,
        enablePidLabel,
        maxGlobalSeriesPerTenant,
        maxProfileSizeMib,
        retentionDays,
        useLeastPrivilegeBpfCaps,
      };
    }

    if (
      sampleRateHz > 49 ||
      !isPrimeInt(sampleRateHz) ||
      maxGlobalSeriesPerTenant > 20000 ||
      maxProfileSizeMib > 12 ||
      retentionDays > 90
    ) {
      return {
        valid: true,
        posture: 'elevated-hz-timer-lockstep-or-wide-series-retention-watch',
        profilerProfile,
        sampleRateHz,
        enablePidLabel,
        maxGlobalSeriesPerTenant,
        maxProfileSizeMib,
        retentionDays,
        useLeastPrivilegeBpfCaps,
      };
    }

    return {
      valid: true,
      posture: 'pyroscope-ebpf-prime19hz-bounded-caps-hardened',
      profilerProfile,
      sampleRateHz,
      enablePidLabel,
      maxGlobalSeriesPerTenant,
      maxProfileSizeMib,
      retentionDays,
      useLeastPrivilegeBpfCaps,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PyroscopeEbpfContinuousProfilingPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PyroscopeEbpfPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          pyroscopePolicySpec: string,
          analysis: PyroscopeEbpfPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_PYROSCOPE_SPEC =
    'profilerProfile=pyroscope-alloy-ebpf-prod; sampleRateHz=19; enablePidLabel=false; maxGlobalSeriesPerTenant=5000; maxProfileSizeMib=4; retentionDays=14; useLeastPrivilegeBpfCaps=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_PYROSCOPE_SPEC),
    presets = DEFAULT_PYROSCOPE_EBPF_CONTINUOUS_PROFILING_PRESETS,
    placeholder = DEFAULT_PYROSCOPE_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PyroscopeEbpfContinuousProfilingPolicyInputProps = $props();

  const analysis = $derived(
    inspectPyroscopeEbpfContinuousProfilingPolicySpec(value),
  );
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(
      nextRaw,
      inspectPyroscopeEbpfContinuousProfilingPolicySpec(nextRaw),
    );
  }

  function postureBadgeClass(
    p: PyroscopeEbpfContinuousProfilingPosture,
  ): string {
    if (p === 'pyroscope-ebpf-prime19hz-bounded-caps-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'elevated-hz-timer-lockstep-or-wide-series-retention-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PyroscopeEbpfContinuousProfilingPosture): string {
    if (p === 'pyroscope-ebpf-prime19hz-bounded-caps-hardened') {
      return 'PYROSCOPE EBPF HARDENED';
    }
    if (p === 'elevated-hz-timer-lockstep-or-wide-series-retention-watch') {
      return 'HZ LOCKSTEP / SERIES WATCH';
    }
    if (p === 'pid-label-blowup-privileged-or-unbounded-series-risk') {
      return 'PID CARDINALITY / CAPS RISK';
    }
    return 'INVALID PYROSCOPE SPEC';
  }
</script>

<div
  class={cn('svadmin-pyroscope-ebpf-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PyroscopeEbpfContinuousProfilingPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-pyroscope-ebpf-policy-input-field"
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
      data-testid="svadmin-pyroscope-ebpf-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Pyroscope eBPF continuous profiling presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.pyroscopePolicySpec)}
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
      profile={analysis.profilerProfile} · hz={analysis.sampleRateHz} · maxSeries={analysis.maxGlobalSeriesPerTenant} · retention={analysis.retentionDays}d
    </p>
  {/if}
</div>
