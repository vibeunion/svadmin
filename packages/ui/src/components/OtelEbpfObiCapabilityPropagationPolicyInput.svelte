<script module lang="ts">
  export type OtelEbpfObiCapabilityPropagationPosture =
    | 'least-priv-cap-bpf-headers-low-cardinality-hardened'
    | 'heuristic-routes-or-legacy-kernel-watch'
    | 'privileged-daemonset-or-cardinality-explosion-risk'
    | 'invalid';

  export interface OtelEbpfObiPresetOption {
    readonly label: string;
    readonly otelEbpfObiPolicySpec: string;
  }

  export interface OtelEbpfObiPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: OtelEbpfObiCapabilityPropagationPosture;
    readonly ebpfAgentProfile: string;
    readonly kernelMajor: number;
    readonly kernelMinor: number;
    readonly perfEventParanoid: number;
    readonly privilegedContainer: boolean;
    readonly enforceSysCaps: boolean;
    readonly contextPropagation: 'disabled' | 'headers' | 'tcp' | 'all';
    readonly routesUnmatchMode: 'low-cardinality' | 'heuristic' | 'wildcard';
    readonly tracingMountPresent: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_OTEL_EBPF_OBI_CAPABILITY_PROPAGATION_PRESETS: readonly OtelEbpfObiPresetOption[] =
    [
      {
        label:
          'Hardened OTel eBPF OBI / Beyla 2.0+ (Kernel 6.6 + Least-Priv CAP_BPF/CAP_PERFMON + W3C headers Propagation + low-cardinality Routes)',
        otelEbpfObiPolicySpec:
          'ebpfAgentProfile=k8s_mesh_obi_daemonset; kernelVersion=6.6; perfEventParanoid=2; privilegedContainer=false; enforceSysCaps=true; contextPropagation=headers; routesUnmatchMode=low-cardinality; tracingMountPresent=true',
      },
      {
        label:
          'Heuristic Route Inference & Kernel 5.15 Socket-Filter Watch',
        otelEbpfObiPolicySpec:
          'ebpfAgentProfile=legacy_node_obi_watch; kernelVersion=5.15; perfEventParanoid=2; privilegedContainer=false; enforceSysCaps=true; contextPropagation=disabled; routesUnmatchMode=heuristic; tracingMountPresent=true',
      },
      {
        label:
          'Privileged DaemonSet Anti-Pattern & Wildcard Unmatched Route Cardinality Explosion Risk',
        otelEbpfObiPolicySpec:
          'ebpfAgentProfile=unsafe_priv_wildcard_obi; kernelVersion=6.1; perfEventParanoid=3; privilegedContainer=true; enforceSysCaps=false; contextPropagation=all; routesUnmatchMode=wildcard; tracingMountPresent=false',
      },
    ];

  export function inspectOtelEbpfObiCapabilityPropagationPolicySpec(
    raw: string | null | undefined,
  ): OtelEbpfObiPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      ebpfAgentProfile = '',
    ): OtelEbpfObiPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      ebpfAgentProfile,
      kernelMajor: 6,
      kernelMinor: 6,
      perfEventParanoid: 2,
      privilegedContainer: false,
      enforceSysCaps: true,
      contextPropagation: 'headers',
      routesUnmatchMode: 'low-cardinality',
      tracingMountPresent: true,
      error,
    });

    if (!trimmed) {
      return invalidBase(
        'OpenTelemetry eBPF Instrumentation (OBI / Beyla 2.0+) capability & propagation policy specification is required.',
      );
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

    const profile = kv['ebpfAgentProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase(
        'ebpfAgentProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.',
      );
    }

    const kMatch = /^(\d+)\.(\d+)$/.exec(kv['kernelVersion'] ?? '');
    if (!kMatch) {
      return invalidBase('kernelVersion must be formatted as major.minor (e.g. 6.6 or 5.17).', profile);
    }
    const kMaj = Number(kMatch[1]);
    const kMin = Number(kMatch[2]);
    if (kMaj < 5 || (kMaj === 5 && kMin < 8) || kMaj > 9) {
      return invalidBase(
        'OTel eBPF Instrumentation requires Linux kernel >= 5.8 for BTF, CAP_BPF, and CAP_PERFMON.',
        profile,
      );
    }

    const paranoid = Number(kv['perfEventParanoid']);
    if (!Number.isInteger(paranoid) || paranoid < -1 || paranoid > 4) {
      return invalidBase('perfEventParanoid must be an integer in -1..4.', profile);
    }

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const privilegedContainer = parseBool('privilegedContainer');
    const enforceSysCaps = parseBool('enforceSysCaps');
    const tracingMountPresent = parseBool('tracingMountPresent');
    if (
      privilegedContainer === null ||
      enforceSysCaps === null ||
      tracingMountPresent === null
    ) {
      return invalidBase(
        'privilegedContainer, enforceSysCaps, and tracingMountPresent must be explicit booleans (true|false).',
        profile,
      );
    }

    const propMode = kv['contextPropagation'];
    if (
      propMode !== 'disabled' &&
      propMode !== 'headers' &&
      propMode !== 'tcp' &&
      propMode !== 'all'
    ) {
      return invalidBase(
        'contextPropagation must be disabled, headers, tcp, or all.',
        profile,
      );
    }
    if ((propMode === 'headers' || propMode === 'all') && kMaj === 5 && kMin < 17) {
      return invalidBase(
        'eBPF HTTP header traceparent injection requires Linux kernel >= 5.17 (bpf_loop helper support).',
        profile,
      );
    }

    const routesMode = kv['routesUnmatchMode'];
    if (
      routesMode !== 'low-cardinality' &&
      routesMode !== 'heuristic' &&
      routesMode !== 'wildcard'
    ) {
      return invalidBase(
        'routesUnmatchMode must be low-cardinality, heuristic, or wildcard.',
        profile,
      );
    }

    let posture: OtelEbpfObiCapabilityPropagationPosture =
      'least-priv-cap-bpf-headers-low-cardinality-hardened';
    if (
      privilegedContainer ||
      routesMode === 'wildcard' ||
      !enforceSysCaps ||
      (!privilegedContainer && paranoid > 2)
    ) {
      posture = 'privileged-daemonset-or-cardinality-explosion-risk';
    } else if (
      routesMode === 'heuristic' ||
      !tracingMountPresent ||
      (kMaj === 5 && kMin < 17)
    ) {
      posture = 'heuristic-routes-or-legacy-kernel-watch';
    }

    return {
      valid: true,
      posture,
      ebpfAgentProfile: profile,
      kernelMajor: kMaj,
      kernelMinor: kMin,
      perfEventParanoid: paranoid,
      privilegedContainer,
      enforceSysCaps,
      contextPropagation: propMode,
      routesUnmatchMode: routesMode,
      tracingMountPresent,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OtelEbpfObiCapabilityPropagationPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OtelEbpfObiPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((otelEbpfObiPolicySpec: string, analysis: OtelEbpfObiPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_OBI_SPEC =
    'ebpfAgentProfile=k8s_mesh_obi_daemonset; kernelVersion=6.6; perfEventParanoid=2; privilegedContainer=false; enforceSysCaps=true; contextPropagation=headers; routesUnmatchMode=low-cardinality; tracingMountPresent=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_OBI_SPEC),
    presets = DEFAULT_OTEL_EBPF_OBI_CAPABILITY_PROPAGATION_PRESETS,
    placeholder = DEFAULT_OBI_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: OtelEbpfObiCapabilityPropagationPolicyInputProps = $props();

  const analysis = $derived(inspectOtelEbpfObiCapabilityPropagationPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOtelEbpfObiCapabilityPropagationPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: OtelEbpfObiCapabilityPropagationPosture): string {
    if (p === 'least-priv-cap-bpf-headers-low-cardinality-hardened') return 'bg-success/15 text-success';
    if (p === 'heuristic-routes-or-legacy-kernel-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OtelEbpfObiCapabilityPropagationPosture): string {
    if (p === 'least-priv-cap-bpf-headers-low-cardinality-hardened') return 'OBI CAP_BPF+LOW-CARD HARDENED';
    if (p === 'heuristic-routes-or-legacy-kernel-watch') return 'HEURISTIC ROUTES / KERNEL WATCH';
    if (p === 'privileged-daemonset-or-cardinality-explosion-risk') return 'PRIVILEGED / CARDINALITY RISK';
    return 'INVALID OTEL EBPF POLICY';
  }
</script>

<div
  class={cn('svadmin-otel-ebpf-obi-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OtelEbpfObiCapabilityPropagationPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-otel-ebpf-obi-policy-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-hidden transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-otel-ebpf-obi-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="OpenTelemetry eBPF OBI capability and propagation presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.otelEbpfObiPolicySpec)}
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
      agent={analysis.ebpfAgentProfile} · kernel={analysis.kernelMajor}.{analysis.kernelMinor} (paranoid={analysis.perfEventParanoid}) · prop={analysis.contextPropagation} · routes={analysis.routesUnmatchMode}
    </p>
  {/if}
</div>
