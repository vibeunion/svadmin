<script module lang="ts">
  export type CiliumTetragonEbpfEnforcementPosture =
    | 'kprobe-sigkill-ringbuf-scoped-hardened'
    | 'audit-only-post-or-small-ringbuf-watch'
    | 'unscoped-cluster-sigkill-storm-or-ringbuf-drop-risk'
    | 'invalid';

  export interface CiliumTetragonEbpfEnforcementPresetOption {
    readonly label: string;
    readonly tetragonSpec: string;
  }

  export interface CiliumTetragonEbpfEnforcementInspectResult {
    readonly valid: boolean;
    readonly posture: CiliumTetragonEbpfEnforcementPosture;
    readonly tracingPolicyName: string;
    readonly enforcementAction: 'Sigkill' | 'Override' | 'Post';
    readonly ringBufferSizeMb: number;
    readonly sigkillRateLimitPerMin: number;
    readonly kprobeBinaryAllowlistCount: number;
    readonly enforceNamespacePodSelector: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ACTIONS = new Set(['Sigkill', 'Override', 'Post']);

  export const DEFAULT_CILIUM_TETRAGON_EBPF_ENFORCEMENT_PRESETS: readonly CiliumTetragonEbpfEnforcementPresetOption[] =
    [
      {
        label: 'Hardened Tetragon (Namespaced Sigkill + 64MB RingBuf + 60/min Rate Cap + Binary Allowlist)',
        tetragonSpec:
          'tracingPolicyName=tp-priv-esc-kprobe-prod; enforcementAction=Sigkill; ringBufferSizeMb=64; sigkillRateLimitPerMin=60; kprobeBinaryAllowlistCount=12; enforceNamespacePodSelector=true',
      },
      {
        label: 'Audit-Only Post Action & 12MB RingBuf Watch',
        tetragonSpec:
          'tracingPolicyName=tp-syscall-observe-stage; enforcementAction=Post; ringBufferSizeMb=12; sigkillRateLimitPerMin=120; kprobeBinaryAllowlistCount=24; enforceNamespacePodSelector=true',
      },
      {
        label: 'Unscoped Cluster-Wide Sigkill Storm & 4MB RingBuf Drop Risk',
        tetragonSpec:
          'tracingPolicyName=tp-unscoped-global-kill; enforcementAction=Sigkill; ringBufferSizeMb=4; sigkillRateLimitPerMin=5000; kprobeBinaryAllowlistCount=128; enforceNamespacePodSelector=false',
      },
    ];

  export function inspectCiliumTetragonEbpfEnforcementPolicySpec(
    raw: string | null | undefined,
  ): CiliumTetragonEbpfEnforcementInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      tracingPolicyName = '',
    ): CiliumTetragonEbpfEnforcementInspectResult => ({
      valid: false,
      posture: 'invalid',
      tracingPolicyName,
      enforcementAction: 'Sigkill',
      ringBufferSizeMb: 0,
      sigkillRateLimitPerMin: 0,
      kprobeBinaryAllowlistCount: 0,
      enforceNamespacePodSelector: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Cilium Tetragon eBPF enforcement policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Cilium Tetragon eBPF enforcement policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Cilium Tetragon eBPF policy spec.`,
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
        return invalidBase(`Malformed Tetragon directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid Tetragon directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const tracingPolicyName = kv['tracingPolicyName'] ?? '';
    const actionRaw = kv['enforcementAction'] ?? '';
    const ringBufferSizeMb = Number(kv['ringBufferSizeMb'] ?? NaN);
    const sigkillRateLimitPerMin = Number(kv['sigkillRateLimitPerMin'] ?? NaN);
    const kprobeBinaryAllowlistCount = Number(kv['kprobeBinaryAllowlistCount'] ?? NaN);
    const selectorRaw = kv['enforceNamespacePodSelector'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9.-]{0,125}[a-z0-9])?$/u.test(tracingPolicyName) ||
      !ALLOWED_ACTIONS.has(actionRaw) ||
      !Number.isInteger(ringBufferSizeMb) ||
      ringBufferSizeMb < 4 ||
      ringBufferSizeMb > 512 ||
      !Number.isInteger(sigkillRateLimitPerMin) ||
      sigkillRateLimitPerMin < 1 ||
      sigkillRateLimitPerMin > 10000 ||
      !Number.isInteger(kprobeBinaryAllowlistCount) ||
      kprobeBinaryAllowlistCount < 1 ||
      kprobeBinaryAllowlistCount > 256 ||
      (selectorRaw !== 'true' && selectorRaw !== 'false')
    ) {
      return invalidBase(
        'Tetragon spec requires tracingPolicyName, enforcementAction=Sigkill|Override|Post, ringBufferSizeMb (4..512), sigkillRateLimitPerMin (1..10000), kprobeBinaryAllowlistCount (1..256), and enforceNamespacePodSelector=true|false.',
        tracingPolicyName,
      );
    }

    const enforcementAction = actionRaw as 'Sigkill' | 'Override' | 'Post';
    const enforceNamespacePodSelector = selectorRaw === 'true';

    if (!enforceNamespacePodSelector || ringBufferSizeMb < 8 || sigkillRateLimitPerMin > 1500) {
      return {
        valid: true,
        posture: 'unscoped-cluster-sigkill-storm-or-ringbuf-drop-risk',
        tracingPolicyName,
        enforcementAction,
        ringBufferSizeMb,
        sigkillRateLimitPerMin,
        kprobeBinaryAllowlistCount,
        enforceNamespacePodSelector,
      };
    }

    if (enforcementAction === 'Post' || ringBufferSizeMb < 16 || sigkillRateLimitPerMin > 300) {
      return {
        valid: true,
        posture: 'audit-only-post-or-small-ringbuf-watch',
        tracingPolicyName,
        enforcementAction,
        ringBufferSizeMb,
        sigkillRateLimitPerMin,
        kprobeBinaryAllowlistCount,
        enforceNamespacePodSelector,
      };
    }

    return {
      valid: true,
      posture: 'kprobe-sigkill-ringbuf-scoped-hardened',
      tracingPolicyName,
      enforcementAction,
      ringBufferSizeMb,
      sigkillRateLimitPerMin,
      kprobeBinaryAllowlistCount,
      enforceNamespacePodSelector,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CiliumTetragonEbpfEnforcementPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CiliumTetragonEbpfEnforcementPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((tetragonSpec: string, analysis: CiliumTetragonEbpfEnforcementInspectResult) => void)
      | undefined;
  }

  const DEFAULT_TETRAGON_SPEC =
    'tracingPolicyName=tp-priv-esc-kprobe-prod; enforcementAction=Sigkill; ringBufferSizeMb=64; sigkillRateLimitPerMin=60; kprobeBinaryAllowlistCount=12; enforceNamespacePodSelector=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_TETRAGON_SPEC),
    presets = DEFAULT_CILIUM_TETRAGON_EBPF_ENFORCEMENT_PRESETS,
    placeholder = DEFAULT_TETRAGON_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CiliumTetragonEbpfEnforcementPolicyInputProps = $props();

  const analysis = $derived(inspectCiliumTetragonEbpfEnforcementPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCiliumTetragonEbpfEnforcementPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CiliumTetragonEbpfEnforcementPosture): string {
    if (p === 'kprobe-sigkill-ringbuf-scoped-hardened') return 'bg-success/15 text-success';
    if (p === 'audit-only-post-or-small-ringbuf-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CiliumTetragonEbpfEnforcementPosture): string {
    if (p === 'kprobe-sigkill-ringbuf-scoped-hardened') return 'TETRAGON EBPF HARDENED';
    if (p === 'audit-only-post-or-small-ringbuf-watch') return 'AUDIT / RINGBUF WATCH';
    if (p === 'unscoped-cluster-sigkill-storm-or-ringbuf-drop-risk') return 'SIGKILL / DROP RISK';
    return 'INVALID TETRAGON SPEC';
  }
</script>

<div
  class={cn('svadmin-cilium-tetragon-ebpf-enforcement-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CiliumTetragonEbpfEnforcementPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-tetragon-ebpf-input-field"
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
      data-testid="svadmin-tetragon-ebpf-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-tetragon-ebpf-meta">
      {#if analysis.valid}
        {analysis.tracingPolicyName} · act={analysis.enforcementAction} · ringbuf={analysis.ringBufferSizeMb}MB · rateCap={analysis.sigkillRateLimitPerMin}/m · bins={analysis.kprobeBinaryAllowlistCount}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-tetragon-ebpf-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.tetragonSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
