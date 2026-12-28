<script module lang="ts">
  export type KyvernoAdmissionPolicyPosture =
    | 'enforce-fail-closed-bounded-webhook-system-excluded-hardened'
    | 'audit-mode-or-extended-webhook-timeout-watch'
    | 'fail-open-ignore-or-kube-system-deadlock-risk'
    | 'invalid';

  export interface KyvernoAdmissionPolicyPresetOption {
    readonly label: string;
    readonly kyvernoSpec: string;
  }

  export interface KyvernoAdmissionPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: KyvernoAdmissionPolicyPosture;
    readonly policyName: string;
    readonly validationFailureAction: 'Enforce' | 'Audit';
    readonly failurePolicy: 'Fail' | 'Ignore';
    readonly webhookTimeoutSeconds: number;
    readonly excludeSystemNamespaces: boolean;
    readonly ruleType: 'validate' | 'mutate' | 'generate' | 'verifyImages';
    readonly error?: string | undefined;
  }

  export const DEFAULT_KYVERNO_ADMISSION_POLICY_PRESETS: readonly KyvernoAdmissionPolicyPresetOption[] =
    [
      {
        label: 'Enforce Fail-Closed <=10s Webhook + System Excluded Hardened',
        kyvernoSpec:
          'policyName=disallow-privileged-containers; validationFailureAction=Enforce; failurePolicy=Fail; webhookTimeoutSeconds=10; excludeSystemNamespaces=true; ruleType=validate',
      },
      {
        label: 'Audit Shadow Mode / 20s Webhook Timeout Watch',
        kyvernoSpec:
          'policyName=require-ro-rootfs; validationFailureAction=Audit; failurePolicy=Fail; webhookTimeoutSeconds=20; excludeSystemNamespaces=true; ruleType=validate',
      },
      {
        label: 'Fail-Open Ignore & kube-system Self-Deadlock Risk',
        kyvernoSpec:
          'policyName=verify-all-images; validationFailureAction=Enforce; failurePolicy=Ignore; webhookTimeoutSeconds=28; excludeSystemNamespaces=false; ruleType=verifyImages',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectKyvernoClusterAdmissionPolicySpec(
    rawInput: string,
  ): KyvernoAdmissionPolicyInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        policyName: '',
        validationFailureAction: 'Audit',
        failurePolicy: 'Fail',
        webhookTimeoutSeconds: 0,
        excludeSystemNamespaces: false,
        ruleType: 'validate',
        error:
          'Kyverno ClusterPolicy spec is required (policyName, validationFailureAction, failurePolicy, webhookTimeoutSeconds, excludeSystemNamespaces, ruleType).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        policyName: '',
        validationFailureAction: 'Audit',
        failurePolicy: 'Fail',
        webhookTimeoutSeconds: 0,
        excludeSystemNamespaces: false,
        ruleType: 'validate',
        error: 'Kyverno ClusterPolicy spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          policyName: '',
          validationFailureAction: 'Audit',
          failurePolicy: 'Fail',
          webhookTimeoutSeconds: 0,
          excludeSystemNamespaces: false,
          ruleType: 'validate',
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
          validationFailureAction: 'Audit',
          failurePolicy: 'Fail',
          webhookTimeoutSeconds: 0,
          excludeSystemNamespaces: false,
          ruleType: 'validate',
          error: `Malformed Kyverno directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          policyName: '',
          validationFailureAction: 'Audit',
          failurePolicy: 'Fail',
          webhookTimeoutSeconds: 0,
          excludeSystemNamespaces: false,
          ruleType: 'validate',
          error: `Invalid Kyverno directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const policyName = kv.get('policyName') ?? '';
    const action = kv.get('validationFailureAction') ?? '';
    const failurePolicy = kv.get('failurePolicy') ?? '';
    const webhookTimeoutSeconds = Number(kv.get('webhookTimeoutSeconds') ?? NaN);
    const excludeRaw = kv.get('excludeSystemNamespaces') ?? '';
    const ruleType = kv.get('ruleType') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(policyName) ||
      (action !== 'Enforce' && action !== 'Audit') ||
      (failurePolicy !== 'Fail' && failurePolicy !== 'Ignore') ||
      !Number.isInteger(webhookTimeoutSeconds) ||
      webhookTimeoutSeconds < 1 ||
      webhookTimeoutSeconds > 30 ||
      (excludeRaw !== 'true' && excludeRaw !== 'false') ||
      (ruleType !== 'validate' &&
        ruleType !== 'mutate' &&
        ruleType !== 'generate' &&
        ruleType !== 'verifyImages')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        policyName,
        validationFailureAction: 'Audit',
        failurePolicy: 'Fail',
        webhookTimeoutSeconds: 0,
        excludeSystemNamespaces: false,
        ruleType: 'validate',
        error:
          'Kyverno spec requires DNS policyName, validationFailureAction=Enforce|Audit, failurePolicy=Fail|Ignore, webhookTimeoutSeconds (1..30), excludeSystemNamespaces=true|false, and ruleType=validate|mutate|generate|verifyImages.',
      };
    }

    const excludeSystemNamespaces = excludeRaw === 'true';

    if (
      failurePolicy === 'Ignore' ||
      (!excludeSystemNamespaces && failurePolicy === 'Fail') ||
      webhookTimeoutSeconds >= 25
    ) {
      return {
        valid: true,
        posture: 'fail-open-ignore-or-kube-system-deadlock-risk',
        policyName,
        validationFailureAction: action,
        failurePolicy,
        webhookTimeoutSeconds,
        excludeSystemNamespaces,
        ruleType,
      };
    }

    if (
      action !== 'Enforce' ||
      webhookTimeoutSeconds > 15 ||
      !excludeSystemNamespaces
    ) {
      return {
        valid: true,
        posture: 'audit-mode-or-extended-webhook-timeout-watch',
        policyName,
        validationFailureAction: action,
        failurePolicy,
        webhookTimeoutSeconds,
        excludeSystemNamespaces,
        ruleType,
      };
    }

    return {
      valid: true,
      posture: 'enforce-fail-closed-bounded-webhook-system-excluded-hardened',
      policyName,
      validationFailureAction: action,
      failurePolicy,
      webhookTimeoutSeconds,
      excludeSystemNamespaces,
      ruleType,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface KyvernoClusterAdmissionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly KyvernoAdmissionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((kyvernoSpec: string, analysis: KyvernoAdmissionPolicyInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'policyName=disallow-privileged-containers; validationFailureAction=Enforce; failurePolicy=Fail; webhookTimeoutSeconds=10; excludeSystemNamespaces=true; ruleType=validate',
    ),
    presets = DEFAULT_KYVERNO_ADMISSION_POLICY_PRESETS,
    placeholder = 'policyName=disallow-privileged; validationFailureAction=Enforce; failurePolicy=Fail; webhookTimeoutSeconds=10; excludeSystemNamespaces=true; ruleType=validate',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: KyvernoClusterAdmissionPolicyInputProps = $props();

  const analysis = $derived(inspectKyvernoClusterAdmissionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectKyvernoClusterAdmissionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: KyvernoAdmissionPolicyPosture): string {
    if (p === 'enforce-fail-closed-bounded-webhook-system-excluded-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'audit-mode-or-extended-webhook-timeout-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: KyvernoAdmissionPolicyPosture): string {
    if (p === 'enforce-fail-closed-bounded-webhook-system-excluded-hardened') {
      return 'KYVERNO ENFORCE HARDENED';
    }
    if (p === 'audit-mode-or-extended-webhook-timeout-watch') {
      return 'AUDIT / WEBHOOK WATCH';
    }
    if (p === 'fail-open-ignore-or-kube-system-deadlock-risk') {
      return 'FAIL-OPEN / DEADLOCK RISK';
    }
    return 'INVALID KYVERNO SPEC';
  }
</script>

<div
  class={cn('svadmin-kyverno-admission-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="KyvernoClusterAdmissionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-kyverno-admission-input-field"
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
      data-testid="svadmin-kyverno-admission-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-kyverno-admission-meta">
      {#if analysis.valid}
        {analysis.policyName} · {analysis.validationFailureAction} · {analysis.failurePolicy} · {analysis.webhookTimeoutSeconds}s · {analysis.ruleType}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-kyverno-admission-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.kyvernoSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
