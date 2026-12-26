<script module lang="ts">
  export type GatewayApiHttpRoutePosture =
    | 'gep1742-bounded-canary-hardened'
    | 'skewed-canary-or-missing-backend-timeout-watch'
    | 'backend-exceeds-request-or-unweighted-risk'
    | 'invalid';

  export interface GatewayApiHttpRoutePresetOption {
    readonly label: string;
    readonly spec: string;
  }

  export interface GatewayApiHttpRouteInspectResult {
    readonly valid: boolean;
    readonly posture: GatewayApiHttpRoutePosture;
    readonly parentGateway: string;
    readonly pathPrefix: string;
    readonly requestTimeoutMs: number;
    readonly backendTimeoutMs: number;
    readonly backendCount: number;
    readonly weightSum: number;
    readonly canaryWeightPct: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_GATEWAY_API_HTTPROUTE_PRESETS: readonly GatewayApiHttpRoutePresetOption[] =
    [
      {
        label: 'GEP-1742 Canary Bounded Hardened',
        spec: 'parent=prod-edge-gw; path=/api/v2/orders; requestTimeoutMs=3000; backendTimeoutMs=2000; backends=orders-stable:90,orders-canary:10',
      },
      {
        label: 'High Canary Split Watch',
        spec: 'parent=prod-edge-gw; path=/api/v2/search; requestTimeoutMs=5000; backendTimeoutMs=4800; backends=search-v1:35,search-v2:65',
      },
      {
        label: 'Backend Timeout Exceeds Request Risk',
        spec: 'parent=public-gw; path=/; requestTimeoutMs=2000; backendTimeoutMs=4500; backends=monolith-svc:100',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectGatewayApiHttpRouteSpec(
    rawInput: string,
  ): GatewayApiHttpRouteInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        parentGateway: '',
        pathPrefix: '',
        requestTimeoutMs: 0,
        backendTimeoutMs: 0,
        backendCount: 0,
        weightSum: 0,
        canaryWeightPct: 0,
        error:
          'Gateway API HTTPRoute spec is required (parent, path, requestTimeoutMs, backendTimeoutMs, backends).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        parentGateway: '',
        pathPrefix: '',
        requestTimeoutMs: 0,
        backendTimeoutMs: 0,
        backendCount: 0,
        weightSum: 0,
        canaryWeightPct: 0,
        error: 'Gateway API HTTPRoute spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          parentGateway: '',
          pathPrefix: '',
          requestTimeoutMs: 0,
          backendTimeoutMs: 0,
          backendCount: 0,
          weightSum: 0,
          canaryWeightPct: 0,
          error: `Unsafe prototype token "${bad}" rejected in HTTPRoute spec.`,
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
          parentGateway: '',
          pathPrefix: '',
          requestTimeoutMs: 0,
          backendTimeoutMs: 0,
          backendCount: 0,
          weightSum: 0,
          canaryWeightPct: 0,
          error: `Malformed HTTPRoute directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          parentGateway: '',
          pathPrefix: '',
          requestTimeoutMs: 0,
          backendTimeoutMs: 0,
          backendCount: 0,
          weightSum: 0,
          canaryWeightPct: 0,
          error: `Invalid HTTPRoute directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const parentGateway = kv.get('parent') ?? '';
    const pathPrefix = kv.get('path') ?? '';
    const requestTimeoutMs = Number(kv.get('requestTimeoutMs') ?? NaN);
    const backendTimeoutMs = Number(kv.get('backendTimeoutMs') ?? NaN);
    const backendsRaw = kv.get('backends') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(parentGateway) ||
      !pathPrefix.startsWith('/') ||
      /\s/u.test(pathPrefix) ||
      !Number.isFinite(requestTimeoutMs) ||
      requestTimeoutMs < 50 ||
      requestTimeoutMs > 300_000 ||
      !Number.isFinite(backendTimeoutMs) ||
      backendTimeoutMs < 0 ||
      backendTimeoutMs > 300_000 ||
      !backendsRaw
    ) {
      return {
        valid: false,
        posture: 'invalid',
        parentGateway,
        pathPrefix,
        requestTimeoutMs: Number.isFinite(requestTimeoutMs) ? requestTimeoutMs : 0,
        backendTimeoutMs: Number.isFinite(backendTimeoutMs) ? backendTimeoutMs : 0,
        backendCount: 0,
        weightSum: 0,
        canaryWeightPct: 0,
        error:
          'HTTPRoute requires valid K8s parent gateway, leading-/ path, timeouts (50..300000ms), and backends=svc:weight.',
      };
    }

    const backendEntries = backendsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const weights: number[] = [];
    let weightSum = 0;

    for (const entry of backendEntries) {
      const colon = entry.indexOf(':');
      if (colon <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          parentGateway,
          pathPrefix,
          requestTimeoutMs,
          backendTimeoutMs,
          backendCount: 0,
          weightSum: 0,
          canaryWeightPct: 0,
          error: `Malformed backendRef "${entry}"; expected serviceName:weight.`,
        };
      }
      const svc = entry.slice(0, colon).trim();
      const wt = Number(entry.slice(colon + 1).trim());
      if (
        !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(svc) ||
        !Number.isInteger(wt) ||
        wt < 0 ||
        wt > 1_000_000
      ) {
        return {
          valid: false,
          posture: 'invalid',
          parentGateway,
          pathPrefix,
          requestTimeoutMs,
          backendTimeoutMs,
          backendCount: 0,
          weightSum: 0,
          canaryWeightPct: 0,
          error: `Invalid backendRef service name or integer weight in "${entry}".`,
        };
      }
      weights.push(wt);
      weightSum += wt;
    }

    if (weightSum <= 0) {
      return {
        valid: false,
        posture: 'invalid',
        parentGateway,
        pathPrefix,
        requestTimeoutMs,
        backendTimeoutMs,
        backendCount: weights.length,
        weightSum,
        canaryWeightPct: 0,
        error: 'HTTPRoute backendRefs total weight must be greater than zero.',
      };
    }

    const maxWeight = Math.max(...weights);
    const canaryWeightPct = Number(
      (((weightSum - maxWeight) / weightSum) * 100).toFixed(1),
    );

    if (backendTimeoutMs > requestTimeoutMs || pathPrefix === '/') {
      return {
        valid: true,
        posture: 'backend-exceeds-request-or-unweighted-risk',
        parentGateway,
        pathPrefix,
        requestTimeoutMs,
        backendTimeoutMs,
        backendCount: weights.length,
        weightSum,
        canaryWeightPct,
      };
    }

    if (
      backendTimeoutMs === 0 ||
      backendTimeoutMs > requestTimeoutMs * 0.85 ||
      canaryWeightPct > 30
    ) {
      return {
        valid: true,
        posture: 'skewed-canary-or-missing-backend-timeout-watch',
        parentGateway,
        pathPrefix,
        requestTimeoutMs,
        backendTimeoutMs,
        backendCount: weights.length,
        weightSum,
        canaryWeightPct,
      };
    }

    return {
      valid: true,
      posture: 'gep1742-bounded-canary-hardened',
      parentGateway,
      pathPrefix,
      requestTimeoutMs,
      backendTimeoutMs,
      backendCount: weights.length,
      weightSum,
      canaryWeightPct,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface GatewayApiHttpRouteInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly GatewayApiHttpRoutePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((spec: string, analysis: GatewayApiHttpRouteInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'parent=prod-edge-gw; path=/api/v2/orders; requestTimeoutMs=3000; backendTimeoutMs=2000; backends=orders-stable:90,orders-canary:10',
    ),
    presets = DEFAULT_GATEWAY_API_HTTPROUTE_PRESETS,
    placeholder = 'parent=edge-gw; path=/api/v1; requestTimeoutMs=3000; backendTimeoutMs=2000; backends=svc-a:90,svc-b:10',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: GatewayApiHttpRouteInputProps = $props();

  const analysis = $derived(inspectGatewayApiHttpRouteSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectGatewayApiHttpRouteSpec(nextRaw));
  }

  function postureBadgeClass(p: GatewayApiHttpRoutePosture): string {
    if (p === 'gep1742-bounded-canary-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'skewed-canary-or-missing-backend-timeout-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: GatewayApiHttpRoutePosture): string {
    if (p === 'gep1742-bounded-canary-hardened') return 'GEP-1742 HARDENED';
    if (p === 'skewed-canary-or-missing-backend-timeout-watch') {
      return 'CANARY TIMEOUT WATCH';
    }
    if (p === 'backend-exceeds-request-or-unweighted-risk') {
      return 'TIMEOUT VIOLATION RISK';
    }
    return 'INVALID HTTPROUTE';
  }
</script>

<div
  class={cn('svadmin-gateway-api-httproute-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="GatewayApiHttpRouteInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-httproute-input-field"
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
      data-testid="svadmin-httproute-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-httproute-meta">
      {#if analysis.valid}
        {analysis.parentGateway} · {analysis.pathPrefix} · req {analysis.requestTimeoutMs}ms / backend {analysis.backendTimeoutMs}ms · canary {analysis.canaryWeightPct}%
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-httproute-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.spec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
