<script module lang="ts">
  export type KubernetesPdbPosture =
    | 'drain-safe-always-allow-hardened'
    | 'single-disruption-or-healthy-gate-watch'
    | 'zero-disruption-drain-deadlock-risk'
    | 'invalid';

  export interface KubernetesPdbPresetOption {
    readonly label: string;
    readonly pdbSpec: string;
  }

  export interface KubernetesPdbInspectResult {
    readonly valid: boolean;
    readonly posture: KubernetesPdbPosture;
    readonly targetWorkload: string;
    readonly replicas: number;
    readonly budgetMode: 'minAvailable' | 'maxUnavailable';
    readonly budgetRaw: string;
    readonly allowedDisruptions: number;
    readonly unhealthyEvictionPolicy: 'AlwaysAllow' | 'IfHealthyBudget';
    readonly error?: string | undefined;
  }

  export const DEFAULT_KUBERNETES_PDB_PRESETS: readonly KubernetesPdbPresetOption[] =
    [
      {
        label: 'Drain-Safe AlwaysAllow Hardened',
        pdbSpec:
          'target=checkout-api; replicas=6; budget=maxUnavailable:2; unhealthyEviction=AlwaysAllow',
      },
      {
        label: 'IfHealthyBudget Single-Slot Watch',
        pdbSpec:
          'target=ledger-worker; replicas=3; budget=minAvailable:2; unhealthyEviction=IfHealthyBudget',
      },
      {
        label: 'Zero-Disruption Node-Drain Deadlock Risk',
        pdbSpec:
          'target=singleton-scheduler; replicas=1; budget=minAvailable:100%; unhealthyEviction=IfHealthyBudget',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectKubernetesPodDisruptionBudgetSpec(
    rawInput: string,
  ): KubernetesPdbInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        targetWorkload: '',
        replicas: 0,
        budgetMode: 'maxUnavailable',
        budgetRaw: '',
        allowedDisruptions: 0,
        unhealthyEvictionPolicy: 'IfHealthyBudget',
        error:
          'Kubernetes PDB spec is required (target, replicas, budget=minAvailable|maxUnavailable, unhealthyEviction).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        targetWorkload: '',
        replicas: 0,
        budgetMode: 'maxUnavailable',
        budgetRaw: '',
        allowedDisruptions: 0,
        unhealthyEvictionPolicy: 'IfHealthyBudget',
        error: 'Kubernetes PDB spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          targetWorkload: '',
          replicas: 0,
          budgetMode: 'maxUnavailable',
          budgetRaw: '',
          allowedDisruptions: 0,
          unhealthyEvictionPolicy: 'IfHealthyBudget',
          error: `Unsafe prototype token "${bad}" rejected in Kubernetes PDB spec.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          targetWorkload: '',
          replicas: 0,
          budgetMode: 'maxUnavailable',
          budgetRaw: '',
          allowedDisruptions: 0,
          unhealthyEvictionPolicy: 'IfHealthyBudget',
          error: `Malformed PDB directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          targetWorkload: '',
          replicas: 0,
          budgetMode: 'maxUnavailable',
          budgetRaw: '',
          allowedDisruptions: 0,
          unhealthyEvictionPolicy: 'IfHealthyBudget',
          error: `Invalid PDB directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const targetWorkload = kv.get('target') ?? '';
    const replicas = Number(kv.get('replicas') ?? NaN);
    const budgetClause = kv.get('budget') ?? '';
    const evictionRaw = kv.get('unhealthyEviction') ?? 'IfHealthyBudget';

    const colon = budgetClause.indexOf(':');
    const modeRaw = colon > 0 ? budgetClause.slice(0, colon).trim() : '';
    const valRaw = colon > 0 ? budgetClause.slice(colon + 1).trim() : '';

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(targetWorkload) ||
      !Number.isInteger(replicas) ||
      replicas < 1 ||
      replicas > 10_000 ||
      (modeRaw !== 'minAvailable' && modeRaw !== 'maxUnavailable') ||
      !valRaw ||
      (evictionRaw !== 'AlwaysAllow' && evictionRaw !== 'IfHealthyBudget')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        targetWorkload,
        replicas: Number.isInteger(replicas) ? replicas : 0,
        budgetMode: 'maxUnavailable',
        budgetRaw: valRaw,
        allowedDisruptions: 0,
        unhealthyEvictionPolicy: 'IfHealthyBudget',
        error:
          'PDB requires valid K8s workload target, integer replicas (1..10000), budget=minAvailable|maxUnavailable:<int|pct%>, and unhealthyEviction=AlwaysAllow|IfHealthyBudget.',
      };
    }

    let allowedDisruptions: number;
    if (valRaw.endsWith('%')) {
      const pct = Number(valRaw.slice(0, -1));
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        return {
          valid: false,
          posture: 'invalid',
          targetWorkload,
          replicas,
          budgetMode: modeRaw,
          budgetRaw: valRaw,
          allowedDisruptions: 0,
          unhealthyEvictionPolicy: evictionRaw,
          error: `PDB percentage "${valRaw}" must be between 0% and 100%.`,
        };
      }
      if (modeRaw === 'minAvailable') {
        const requiredPods = Math.ceil((replicas * pct) / 100);
        allowedDisruptions = Math.max(0, replicas - requiredPods);
      } else {
        allowedDisruptions = Math.floor((replicas * pct) / 100);
      }
    } else {
      const count = Number(valRaw);
      if (!Number.isInteger(count) || count < 0 || count > replicas) {
        return {
          valid: false,
          posture: 'invalid',
          targetWorkload,
          replicas,
          budgetMode: modeRaw,
          budgetRaw: valRaw,
          allowedDisruptions: 0,
          unhealthyEvictionPolicy: evictionRaw,
          error: `PDB integer count "${valRaw}" must be within 0..${replicas}.`,
        };
      }
      allowedDisruptions =
        modeRaw === 'minAvailable' ? Math.max(0, replicas - count) : count;
    }

    if (allowedDisruptions <= 0 || replicas <= 1) {
      return {
        valid: true,
        posture: 'zero-disruption-drain-deadlock-risk',
        targetWorkload,
        replicas,
        budgetMode: modeRaw,
        budgetRaw: valRaw,
        allowedDisruptions,
        unhealthyEvictionPolicy: evictionRaw,
      };
    }

    if (allowedDisruptions === 1 || evictionRaw === 'IfHealthyBudget') {
      return {
        valid: true,
        posture: 'single-disruption-or-healthy-gate-watch',
        targetWorkload,
        replicas,
        budgetMode: modeRaw,
        budgetRaw: valRaw,
        allowedDisruptions,
        unhealthyEvictionPolicy: evictionRaw,
      };
    }

    return {
      valid: true,
      posture: 'drain-safe-always-allow-hardened',
      targetWorkload,
      replicas,
      budgetMode: modeRaw,
      budgetRaw: valRaw,
      allowedDisruptions,
      unhealthyEvictionPolicy: evictionRaw,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KubernetesPodDisruptionBudgetInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KubernetesPdbPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((pdbSpec: string, analysis: KubernetesPdbInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'target=checkout-api; replicas=6; budget=maxUnavailable:2; unhealthyEviction=AlwaysAllow',
    ),
    presets = DEFAULT_KUBERNETES_PDB_PRESETS,
    placeholder = 'target=service-name; replicas=4; budget=maxUnavailable:1; unhealthyEviction=AlwaysAllow',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KubernetesPodDisruptionBudgetInputProps = $props();

  const analysis = $derived(inspectKubernetesPodDisruptionBudgetSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKubernetesPodDisruptionBudgetSpec(nextRaw));
  }

  function postureBadgeClass(p: KubernetesPdbPosture): string {
    if (p === 'drain-safe-always-allow-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'single-disruption-or-healthy-gate-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KubernetesPdbPosture): string {
    if (p === 'drain-safe-always-allow-hardened') return 'PDB DRAIN HARDENED';
    if (p === 'single-disruption-or-healthy-gate-watch') {
      return 'EVICTION GATE WATCH';
    }
    if (p === 'zero-disruption-drain-deadlock-risk') {
      return 'DRAIN DEADLOCK RISK';
    }
    return 'INVALID K8S PDB';
  }
</script>

<div
  class={cn('svadmin-k8s-pdb-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KubernetesPodDisruptionBudgetInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-k8s-pdb-input-field"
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
      data-testid="svadmin-k8s-pdb-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-k8s-pdb-meta">
      {#if analysis.valid}
        {analysis.targetWorkload} · replicas {analysis.replicas} · {analysis.budgetMode}={analysis.budgetRaw} · allowedDisruptions {analysis.allowedDisruptions} · {analysis.unhealthyEvictionPolicy}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-k8s-pdb-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.pdbSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
