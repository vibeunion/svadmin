<script module lang="ts">
  export type KyvernoClusterPolicyPosture =
    | 'enforce-fail-closed-background-hardened'
    | 'audit-mode-or-background-off-watch'
    | 'fail-open-or-wildcard-exclude-risk'
    | 'invalid';

  export interface KyvernoClusterPolicyPresetOption {
    readonly label: string;
    readonly policy: string;
  }

  export interface KyvernoClusterPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: KyvernoClusterPolicyPosture;
    readonly policyName: string;
    readonly validationFailureAction: 'Enforce' | 'Audit' | '';
    readonly failurePolicy: 'Fail' | 'Ignore' | '';
    readonly backgroundScan: boolean;
    readonly excludeNamespaces: readonly string[];
    readonly error?: string | undefined;
  }

  export const DEFAULT_KYVERNO_CLUSTER_POLICY_PRESETS: readonly KyvernoClusterPolicyPresetOption[] =
    [
      {
        label: 'Enforce + Fail-Closed Hardened',
        policy:
          'policy=require-non-root-digests; validationFailureAction=Enforce; failurePolicy=Fail; background=true; excludeNamespaces=kube-system',
      },
      {
        label: 'Audit Mode / Background Off Watch',
        policy:
          'policy=disallow-host-namespaces; validationFailureAction=Audit; failurePolicy=Fail; background=false; excludeNamespaces=kube-system',
      },
      {
        label: 'Fail-Open Ignore + Wildcard Exclude Risk',
        policy:
          'policy=verify-container-signatures; validationFailureAction=Audit; failurePolicy=Ignore; background=false; excludeNamespaces=*',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectKyvernoClusterPolicySpec(
    rawInput: string,
  ): KyvernoClusterPolicyInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        policyName: '',
        validationFailureAction: '',
        failurePolicy: '',
        backgroundScan: false,
        excludeNamespaces: [],
        error:
          'CNCF Kyverno ClusterPolicy directives are required (policy, validationFailureAction, failurePolicy, background).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        policyName: '',
        validationFailureAction: '',
        failurePolicy: '',
        backgroundScan: false,
        excludeNamespaces: [],
        error: 'Kyverno ClusterPolicy spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          policyName: '',
          validationFailureAction: '',
          failurePolicy: '',
          backgroundScan: false,
          excludeNamespaces: [],
          error: `Unsafe prototype token "${bad}" rejected in Kyverno ClusterPolicy spec.`,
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
          policyName: '',
          validationFailureAction: '',
          failurePolicy: '',
          backgroundScan: false,
          excludeNamespaces: [],
          error: `Malformed Kyverno directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim().replace(/\s+/gu, '');
      if (!/^[A-Za-z][A-Za-z0-9]{1,40}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          policyName: '',
          validationFailureAction: '',
          failurePolicy: '',
          backgroundScan: false,
          excludeNamespaces: [],
          error: `Invalid Kyverno directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const policyName = kv.get('policy') ?? '';
    const vfaRaw = (kv.get('validationFailureAction') ?? '').toLowerCase();
    const fpRaw = (kv.get('failurePolicy') ?? '').toLowerCase();
    const bgRaw = (kv.get('background') ?? 'true').toLowerCase();
    const exclRaw = kv.get('excludeNamespaces') ?? '';

    if (!policyName || !/^[a-z0-9][a-z0-9.-]{1,120}$/u.test(policyName)) {
      return {
        valid: false,
        posture: 'invalid',
        policyName,
        validationFailureAction: '',
        failurePolicy: '',
        backgroundScan: false,
        excludeNamespaces: [],
        error:
          'Kyverno policy name is required and must follow DNS-1123 lowercase naming.',
      };
    }

    if (vfaRaw !== 'enforce' && vfaRaw !== 'audit') {
      return {
        valid: false,
        posture: 'invalid',
        policyName,
        validationFailureAction: '',
        failurePolicy: '',
        backgroundScan: false,
        excludeNamespaces: [],
        error: `Invalid validationFailureAction "${vfaRaw}"; expected Enforce or Audit.`,
      };
    }

    if (fpRaw !== 'fail' && fpRaw !== 'ignore') {
      return {
        valid: false,
        posture: 'invalid',
        policyName,
        validationFailureAction: vfaRaw === 'enforce' ? 'Enforce' : 'Audit',
        failurePolicy: '',
        backgroundScan: false,
        excludeNamespaces: [],
        error: `Invalid webhook failurePolicy "${fpRaw}"; expected Fail or Ignore.`,
      };
    }

    if (bgRaw !== 'true' && bgRaw !== 'false') {
      return {
        valid: false,
        posture: 'invalid',
        policyName,
        validationFailureAction: vfaRaw === 'enforce' ? 'Enforce' : 'Audit',
        failurePolicy: fpRaw === 'fail' ? 'Fail' : 'Ignore',
        backgroundScan: false,
        excludeNamespaces: [],
        error: 'Kyverno background flag must be true or false.',
      };
    }

    const validationFailureAction = vfaRaw === 'enforce' ? 'Enforce' : 'Audit';
    const failurePolicy = fpRaw === 'fail' ? 'Fail' : 'Ignore';
    const backgroundScan = bgRaw === 'true';
    const excludeNamespaces = exclRaw
      ? exclRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const hasWildcardExclude = excludeNamespaces.some(
      (ns) => ns.includes('*') || ns === 'default' || ns === 'production',
    );

    if (failurePolicy === 'Ignore' || hasWildcardExclude) {
      return {
        valid: true,
        posture: 'fail-open-or-wildcard-exclude-risk',
        policyName,
        validationFailureAction,
        failurePolicy,
        backgroundScan,
        excludeNamespaces,
      };
    }

    if (validationFailureAction === 'Audit' || !backgroundScan) {
      return {
        valid: true,
        posture: 'audit-mode-or-background-off-watch',
        policyName,
        validationFailureAction,
        failurePolicy,
        backgroundScan,
        excludeNamespaces,
      };
    }

    return {
      valid: true,
      posture: 'enforce-fail-closed-background-hardened',
      policyName,
      validationFailureAction,
      failurePolicy,
      backgroundScan,
      excludeNamespaces,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KyvernoClusterPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KyvernoClusterPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((policy: string, analysis: KyvernoClusterPolicyInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'policy=require-non-root-digests; validationFailureAction=Enforce; failurePolicy=Fail; background=true; excludeNamespaces=kube-system',
    ),
    presets = DEFAULT_KYVERNO_CLUSTER_POLICY_PRESETS,
    placeholder = 'policy=require-non-root; validationFailureAction=Enforce; failurePolicy=Fail; background=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KyvernoClusterPolicyInputProps = $props();

  const analysis = $derived(inspectKyvernoClusterPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKyvernoClusterPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KyvernoClusterPolicyPosture): string {
    if (p === 'enforce-fail-closed-background-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'audit-mode-or-background-off-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KyvernoClusterPolicyPosture): string {
    if (p === 'enforce-fail-closed-background-hardened') {
      return 'KYVERNO ENFORCE+FAIL';
    }
    if (p === 'audit-mode-or-background-off-watch') {
      return 'AUDIT / BG OFF WATCH';
    }
    if (p === 'fail-open-or-wildcard-exclude-risk') {
      return 'FAIL-OPEN / WILDCARD RISK';
    }
    return 'INVALID KYVERNO POLICY';
  }
</script>

<div
  class={cn('svadmin-kyverno-cluster-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KyvernoClusterPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kyverno-input-field"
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
      data-testid="svadmin-kyverno-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-kyverno-meta">
      {#if analysis.valid}
        {analysis.policyName} · action {analysis.validationFailureAction} · webhook {analysis.failurePolicy} · bg {String(analysis.backgroundScan)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-kyverno-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.policy)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
