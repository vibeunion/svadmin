<script module lang="ts">
  export type CrossplaneCompositionFunctionRevisionDriftPosture =
    | 'pipeline-function-pinned-orphan-safe-reconcile-hardened'
    | 'manual-revision-hold-or-elevated-reconcile-qps-watch'
    | 'management-delete-overrides-orphan-or-empty-pause-risk'
    | 'invalid';

  export interface CrossplaneCompositionPolicyPresetOption {
    readonly label: string;
    readonly crossplaneCompositionPolicySpec: string;
  }

  export interface CrossplaneCompositionPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: CrossplaneCompositionFunctionRevisionDriftPosture;
    readonly compositionPipelineProfile: string;
    readonly compositionMode: 'Pipeline';
    readonly legacyPatchResourcesCount: number;
    readonly revisionActivationPolicy: 'Automatic' | 'Manual';
    readonly managementPolicies: readonly string[];
    readonly deletionPolicy: 'Orphan' | 'Delete';
    readonly hasInitProviderBlock: boolean;
    readonly maxReconcileRate: number;
    readonly kubeClientQps: number;
    readonly kubeClientBurst: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ACTIONS = new Set(['Observe', 'Create', 'Update', 'Delete', 'LateInitialize']);

  export const DEFAULT_CROSSPLANE_COMPOSITION_FUNCTION_REVISION_DRIFT_PRESETS: readonly CrossplaneCompositionPolicyPresetOption[] =
    [
      {
        label:
          'Hardened CNCF Crossplane v1.20/v2.0 Pipeline (Orphan-Safe Observe,Create,Update + No LateInitialize/initProvider Clash + R=10 / QPS=50 / Burst=100)',
        crossplaneCompositionPolicySpec:
          'compositionPipelineProfile=aws_rds_aurora_pipeline; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Automatic; managementPolicies=Observe,Create,Update; deletionPolicy=Orphan; hasInitProviderBlock=true; maxReconcileRate=10; kubeClientQps=50; kubeClientBurst=100',
      },
      {
        label:
          'Manual CompositionRevision Pinning & High Reconcile Rate QPS Throttling Watch',
        crossplaneCompositionPolicySpec:
          'compositionPipelineProfile=eks_irsa_manual_rev; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Manual; managementPolicies=Observe,Create,Update,LateInitialize; deletionPolicy=Orphan; hasInitProviderBlock=false; maxReconcileRate=50; kubeClientQps=250; kubeClientBurst=500',
      },
      {
        label:
          'Wildcard managementPolicies=["*"] Overriding deletionPolicy=Orphan Cloud Destruction Risk',
        crossplaneCompositionPolicySpec:
          'compositionPipelineProfile=unsafe_orphan_override; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Automatic; managementPolicies=*; deletionPolicy=Orphan; hasInitProviderBlock=true; maxReconcileRate=20; kubeClientQps=40; kubeClientBurst=80',
      },
    ];

  export function inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec(
    raw: string | null | undefined,
  ): CrossplaneCompositionPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      compositionPipelineProfile = '',
    ): CrossplaneCompositionPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      compositionPipelineProfile,
      compositionMode: 'Pipeline',
      legacyPatchResourcesCount: 0,
      revisionActivationPolicy: 'Automatic',
      managementPolicies: ['Observe', 'Create', 'Update'],
      deletionPolicy: 'Orphan',
      hasInitProviderBlock: true,
      maxReconcileRate: 10,
      kubeClientQps: 50,
      kubeClientBurst: 100,
      error,
    });

    if (!trimmed) {
      return invalidBase(
        'CNCF Crossplane v1.20/v2.0+ Composition Function pipeline & drift policy specification is required.',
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

    const profile = kv['compositionPipelineProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(profile)) {
      return invalidBase(
        'compositionPipelineProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.',
      );
    }

    const mode = kv['compositionMode'];
    if (mode !== 'Pipeline') {
      return invalidBase(
        'Crossplane v1.20/v2.0+ Function Compositions require spec.mode=Pipeline.',
        profile,
      );
    }

    const legacyCount = Number(kv['legacyPatchResourcesCount']);
    if (!Number.isInteger(legacyCount) || legacyCount < 0 || legacyCount > 100) {
      return invalidBase('legacyPatchResourcesCount must be an integer in 0..100.', profile);
    }
    if (legacyCount > 0) {
      return invalidBase(
        'Crossplane spec.mode=Pipeline forbids mixing legacy Patch & Transform spec.resources entries.',
        profile,
      );
    }

    const activation = kv['revisionActivationPolicy'];
    if (activation !== 'Automatic' && activation !== 'Manual') {
      return invalidBase('revisionActivationPolicy must be Automatic or Manual.', profile);
    }

    const rawPolicies = (kv['managementPolicies'] ?? '').trim();
    let policies: string[];
    if (rawPolicies === 'NONE') {
      policies = [];
    } else if (rawPolicies === '*') {
      policies = ['*'];
    } else {
      const items = rawPolicies
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      if (items.length === 0) {
        return invalidBase(
          'managementPolicies must be *, NONE, or a comma-separated subset of Observe,Create,Update,Delete,LateInitialize.',
          profile,
        );
      }
      const seen = new Set<string>();
      for (const act of items) {
        if (!ALLOWED_ACTIONS.has(act) || seen.has(act)) {
          return invalidBase(
            `Invalid or duplicate Crossplane managementPolicies action "${act}".`,
            profile,
          );
        }
        seen.add(act);
      }
      policies = items;
    }

    const deletionPolicy = kv['deletionPolicy'];
    if (deletionPolicy !== 'Orphan' && deletionPolicy !== 'Delete') {
      return invalidBase('deletionPolicy must be Orphan or Delete.', profile);
    }

    const hasInitRaw = kv['hasInitProviderBlock'];
    if (hasInitRaw !== 'true' && hasInitRaw !== 'false') {
      return invalidBase('hasInitProviderBlock must be an explicit boolean (true|false).', profile);
    }
    const hasInitProviderBlock = hasInitRaw === 'true';

    const r = Number(kv['maxReconcileRate']);
    const qps = Number(kv['kubeClientQps']);
    const burst = Number(kv['kubeClientBurst']);
    if (
      !Number.isInteger(r) ||
      r < 1 ||
      r > 500 ||
      !Number.isInteger(qps) ||
      qps < r ||
      qps > 5000 ||
      !Number.isInteger(burst) ||
      burst < qps ||
      burst > 10000
    ) {
      return invalidBase(
        'Rate-limiting tokens must be integers satisfying 1 <= maxReconcileRate <= kubeClientQps <= kubeClientBurst.',
        profile,
      );
    }

    const includesDelete = policies.includes('*') || policies.includes('Delete');
    const includesLateInit = policies.includes('*') || policies.includes('LateInitialize');

    let posture: CrossplaneCompositionFunctionRevisionDriftPosture =
      'pipeline-function-pinned-orphan-safe-reconcile-hardened';
    if (
      policies.length === 0 ||
      (deletionPolicy === 'Orphan' && includesDelete) ||
      (hasInitProviderBlock && includesLateInit) ||
      qps < 5 * r ||
      burst < 2 * qps
    ) {
      posture = 'management-delete-overrides-orphan-or-empty-pause-risk';
    } else if (activation === 'Manual' || r > 30) {
      posture = 'manual-revision-hold-or-elevated-reconcile-qps-watch';
    }

    return {
      valid: true,
      posture,
      compositionPipelineProfile: profile,
      compositionMode: 'Pipeline',
      legacyPatchResourcesCount: legacyCount,
      revisionActivationPolicy: activation,
      managementPolicies: policies,
      deletionPolicy,
      hasInitProviderBlock,
      maxReconcileRate: r,
      kubeClientQps: qps,
      kubeClientBurst: burst,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CrossplaneCompositionFunctionRevisionDriftPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CrossplaneCompositionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          crossplaneCompositionPolicySpec: string,
          analysis: CrossplaneCompositionPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_CROSSPLANE_SPEC =
    'compositionPipelineProfile=aws_rds_aurora_pipeline; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Automatic; managementPolicies=Observe,Create,Update; deletionPolicy=Orphan; hasInitProviderBlock=true; maxReconcileRate=10; kubeClientQps=50; kubeClientBurst=100';

  let {
    id,
    name,
    value = $bindable(DEFAULT_CROSSPLANE_SPEC),
    presets = DEFAULT_CROSSPLANE_COMPOSITION_FUNCTION_REVISION_DRIFT_PRESETS,
    placeholder = DEFAULT_CROSSPLANE_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: CrossplaneCompositionFunctionRevisionDriftPolicyInputProps = $props();

  const analysis = $derived(inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CrossplaneCompositionFunctionRevisionDriftPosture): string {
    if (p === 'pipeline-function-pinned-orphan-safe-reconcile-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'manual-revision-hold-or-elevated-reconcile-qps-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CrossplaneCompositionFunctionRevisionDriftPosture): string {
    if (p === 'pipeline-function-pinned-orphan-safe-reconcile-hardened') {
      return 'CROSSPLANE PIPELINE+ORPHAN HARDENED';
    }
    if (p === 'manual-revision-hold-or-elevated-reconcile-qps-watch') {
      return 'MANUAL REVISION / QPS WATCH';
    }
    if (p === 'management-delete-overrides-orphan-or-empty-pause-risk') {
      return 'ORPHAN OVERRIDE / FINALIZER RISK';
    }
    return 'INVALID CROSSPLANE POLICY';
  }
</script>

<div
  class={cn('svadmin-crossplane-composition-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CrossplaneCompositionFunctionRevisionDriftPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-crossplane-composition-policy-input-field"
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
      data-testid="svadmin-crossplane-composition-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF Crossplane Composition Function pipeline presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.crossplaneCompositionPolicySpec)}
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
      pipeline={analysis.compositionPipelineProfile} · rev={analysis.revisionActivationPolicy} · mgmt=[{analysis.managementPolicies.join(',')}] (deletion={analysis.deletionPolicy}) · rate={analysis.maxReconcileRate} ({analysis.kubeClientQps}/{analysis.kubeClientBurst})
    </p>
  {/if}
</div>
