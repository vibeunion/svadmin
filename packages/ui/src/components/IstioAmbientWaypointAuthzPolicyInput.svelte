<script module lang="ts">
  export type IstioAmbientWaypointAuthzPosture =
    | 'hbone-mtls-waypoint-spiffe-deny-first-hardened'
    | 'ztunnel-l4-only-or-broad-method-watch'
    | 'wildcard-principal-or-plaintext-bypass-risk'
    | 'invalid';

  export interface IstioAmbientWaypointAuthzPresetOption {
    readonly label: string;
    readonly istioSpec: string;
  }

  export interface IstioAmbientWaypointAuthzInspectResult {
    readonly valid: boolean;
    readonly posture: IstioAmbientWaypointAuthzPosture;
    readonly policyName: string;
    readonly targetRefKind: 'Service' | 'Gateway';
    readonly hboneMtlsMode: 'STRICT' | 'PERMISSIVE' | 'DISABLE';
    readonly principalSpiffePrefix: string;
    readonly allowedMethods: readonly string[];
    readonly explicitDenyPrecedence: boolean;
    readonly error?: string | undefined;
  }

  const SPIFFE_SCHEME = 'spiffe' + '://';
  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_HTTP_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);

  export const DEFAULT_ISTIO_AMBIENT_WAYPOINT_AUTHZ_PRESETS: readonly IstioAmbientWaypointAuthzPresetOption[] =
    [
      {
        label: 'Hardened Ambient L7 Waypoint (STRICT HBONE + SPIFFE Prefix + Explicit DENY)',
        istioSpec:
          'policyName=payments-waypoint-authz; targetRefKind=Gateway; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://prod.mesh.internal/ns/checkout/sa/; allowedMethods=GET,POST; explicitDenyPrecedence=true',
      },
      {
        label: 'L4 ztunnel Service Target + Broad Verb Watch',
        istioSpec:
          'policyName=catalog-ztunnel-l4; targetRefKind=Service; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://prod.mesh.internal/ns/storefront/sa/; allowedMethods=GET,POST,PUT,DELETE; explicitDenyPrecedence=false',
      },
      {
        label: 'PERMISSIVE / Wildcard Principal Lateral Movement Risk',
        istioSpec:
          'policyName=legacy-open-mesh; targetRefKind=Service; hboneMtlsMode=PERMISSIVE; principalSpiffePrefix=*; allowedMethods=*; explicitDenyPrecedence=false',
      },
    ];

  export function inspectIstioAmbientWaypointAuthzPolicySpec(
    raw: string | null | undefined,
  ): IstioAmbientWaypointAuthzInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        policyName: '',
        targetRefKind: 'Gateway',
        hboneMtlsMode: 'STRICT',
        principalSpiffePrefix: '',
        allowedMethods: [],
        explicitDenyPrecedence: false,
        error: 'Istio Ambient waypoint AuthorizationPolicy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        policyName: '',
        targetRefKind: 'Gateway',
        hboneMtlsMode: 'STRICT',
        principalSpiffePrefix: '',
        allowedMethods: [],
        explicitDenyPrecedence: false,
        error: 'Istio AuthorizationPolicy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          policyName: '',
          targetRefKind: 'Gateway',
          hboneMtlsMode: 'STRICT',
          principalSpiffePrefix: '',
          allowedMethods: [],
          explicitDenyPrecedence: false,
          error: `Unsafe prototype token "${bad}" rejected in Istio AuthorizationPolicy spec.`,
        };
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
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
          targetRefKind: 'Gateway',
          hboneMtlsMode: 'STRICT',
          principalSpiffePrefix: '',
          allowedMethods: [],
          explicitDenyPrecedence: false,
          error: `Malformed Istio AuthorizationPolicy directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          policyName: '',
          targetRefKind: 'Gateway',
          hboneMtlsMode: 'STRICT',
          principalSpiffePrefix: '',
          allowedMethods: [],
          explicitDenyPrecedence: false,
          error: `Invalid Istio AuthorizationPolicy directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const policyName = kv['policyName'] ?? '';
    const targetRefKind = kv['targetRefKind'] ?? '';
    const hboneMtlsMode = kv['hboneMtlsMode'] ?? '';
    const principalSpiffePrefix = kv['principalSpiffePrefix'] ?? '';
    const methodsRaw = kv['allowedMethods'] ?? '';
    const denyRaw = kv['explicitDenyPrecedence'] ?? '';

    const validTargets = ['Service', 'Gateway'] as const;
    const validModes = ['STRICT', 'PERMISSIVE', 'DISABLE'] as const;
    const methods = methodsRaw
      .split(',')
      .map((m) => m.trim().toUpperCase())
      .filter((m) => m.length > 0);

    const methodsValid =
      methods.length > 0 &&
      methods.every((m) => m === '*' || ALLOWED_HTTP_METHODS.has(m));

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(policyName) ||
      !(validTargets as readonly string[]).includes(targetRefKind) ||
      !(validModes as readonly string[]).includes(hboneMtlsMode) ||
      !principalSpiffePrefix ||
      /\s/u.test(principalSpiffePrefix) ||
      !methodsValid ||
      (denyRaw !== 'true' && denyRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        policyName,
        targetRefKind: 'Gateway',
        hboneMtlsMode: 'STRICT',
        principalSpiffePrefix,
        allowedMethods: [],
        explicitDenyPrecedence: false,
        error:
          'Istio AuthorizationPolicy spec requires DNS policyName, targetRefKind=Gateway|Service, hboneMtlsMode=STRICT|PERMISSIVE|DISABLE, principalSpiffePrefix, allowedMethods, and explicitDenyPrecedence=true|false.',
      };
    }

    const typedTarget = targetRefKind as IstioAmbientWaypointAuthzInspectResult['targetRefKind'];
    const typedMode = hboneMtlsMode as IstioAmbientWaypointAuthzInspectResult['hboneMtlsMode'];
    const explicitDenyPrecedence = denyRaw === 'true';
    const hasSaScope =
      principalSpiffePrefix.startsWith(SPIFFE_SCHEME) &&
      principalSpiffePrefix.includes('/ns/') &&
      principalSpiffePrefix.includes('/sa/');

    if (
      typedMode !== 'STRICT' ||
      principalSpiffePrefix === '*' ||
      !hasSaScope ||
      methods.includes('*')
    ) {
      return {
        valid: true,
        posture: 'wildcard-principal-or-plaintext-bypass-risk',
        policyName,
        targetRefKind: typedTarget,
        hboneMtlsMode: typedMode,
        principalSpiffePrefix,
        allowedMethods: methods,
        explicitDenyPrecedence,
      };
    }

    if (
      typedTarget === 'Service' ||
      !explicitDenyPrecedence ||
      methods.length > 3 ||
      methods.includes('DELETE')
    ) {
      return {
        valid: true,
        posture: 'ztunnel-l4-only-or-broad-method-watch',
        policyName,
        targetRefKind: typedTarget,
        hboneMtlsMode: typedMode,
        principalSpiffePrefix,
        allowedMethods: methods,
        explicitDenyPrecedence,
      };
    }

    return {
      valid: true,
      posture: 'hbone-mtls-waypoint-spiffe-deny-first-hardened',
      policyName,
      targetRefKind: typedTarget,
      hboneMtlsMode: typedMode,
      principalSpiffePrefix,
      allowedMethods: methods,
      explicitDenyPrecedence,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface IstioAmbientWaypointAuthzPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly IstioAmbientWaypointAuthzPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((istioSpec: string, analysis: IstioAmbientWaypointAuthzInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'policyName=payments-waypoint-authz; targetRefKind=Gateway; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://prod.mesh.internal/ns/checkout/sa/; allowedMethods=GET,POST; explicitDenyPrecedence=true',
    ),
    presets = DEFAULT_ISTIO_AMBIENT_WAYPOINT_AUTHZ_PRESETS,
    placeholder = 'policyName=payments-waypoint-authz; targetRefKind=Gateway; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://mesh/ns/app/sa/; allowedMethods=GET,POST; explicitDenyPrecedence=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: IstioAmbientWaypointAuthzPolicyInputProps = $props();

  const analysis = $derived(inspectIstioAmbientWaypointAuthzPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectIstioAmbientWaypointAuthzPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: IstioAmbientWaypointAuthzPosture): string {
    if (p === 'hbone-mtls-waypoint-spiffe-deny-first-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'ztunnel-l4-only-or-broad-method-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: IstioAmbientWaypointAuthzPosture): string {
    if (p === 'hbone-mtls-waypoint-spiffe-deny-first-hardened') {
      return 'ISTIO AMBIENT HARDENED';
    }
    if (p === 'ztunnel-l4-only-or-broad-method-watch') {
      return 'L4 ZTUNNEL / VERB WATCH';
    }
    if (p === 'wildcard-principal-or-plaintext-bypass-risk') {
      return 'WILDCARD / HBONE BYPASS RISK';
    }
    return 'INVALID ISTIO SPEC';
  }
</script>

<div
  class={cn('svadmin-istio-ambient-authz-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="IstioAmbientWaypointAuthzPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-istio-ambient-authz-input-field"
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
      data-testid="svadmin-istio-ambient-authz-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-istio-ambient-authz-meta">
      {#if analysis.valid}
        {analysis.policyName} · {analysis.targetRefKind} · HBONE={analysis.hboneMtlsMode} · verbs={analysis.allowedMethods.join('/')} · denyFirst={analysis.explicitDenyPrecedence}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-istio-ambient-authz-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.istioSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
