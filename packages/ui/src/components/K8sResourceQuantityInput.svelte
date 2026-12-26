<script module lang="ts">
  export type K8sResourceQuantityPosture =
    | 'right-sized-binary-or-millicore'
    | 'decimal-si-unit-watch'
    | 'overprovisioned-node-risk'
    | 'invalid';

  export type K8sResourceQuantityKind = 'cpu' | 'memory' | 'scalar';

  export interface K8sResourceQuantityPresetOption {
    readonly label: string;
    readonly quantity: string;
    readonly kind?: K8sResourceQuantityKind | undefined;
  }

  export interface K8sResourceQuantityParseResult {
    readonly valid: boolean;
    readonly posture: K8sResourceQuantityPosture;
    readonly normalized?: string | undefined;
    readonly millicores?: number | undefined;
    readonly bytes?: number | undefined;
    readonly unit: string;
    readonly isBinarySi: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_K8S_RESOURCE_QUANTITY_PRESETS: readonly K8sResourceQuantityPresetOption[] =
    [
      { label: '500m CPU Request', quantity: '500m', kind: 'cpu' },
      { label: '2Gi Memory Limit', quantity: '2Gi', kind: 'memory' },
      { label: 'Decimal 2GB Watch', quantity: '2G', kind: 'memory' },
      { label: '128Gi Node-Overprovision', quantity: '128Gi', kind: 'memory' },
    ];

  const BINARY_MULTIPLIERS: Readonly<Record<string, number>> = {
    Ki: 1024,
    Mi: 1024 ** 2,
    Gi: 1024 ** 3,
    Ti: 1024 ** 4,
    Pi: 1024 ** 5,
    Ei: 1024 ** 6,
  };

  const DECIMAL_MULTIPLIERS: Readonly<Record<string, number>> = {
    k: 1e3,
    M: 1e6,
    G: 1e9,
    T: 1e12,
    P: 1e15,
    E: 1e18,
  };

  const QUANTITY_RE = /^([0-9]+(?:\.[0-9]+)?)([A-Za-z]{0,2})$/u;
  const SIXTY_FOUR_GIB = 64 * 1024 ** 3;

  export function parseK8sResourceQuantitySpec(
    rawInput: string,
    kind: K8sResourceQuantityKind = 'memory',
  ): K8sResourceQuantityParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        unit: '',
        isBinarySi: false,
        error: 'Kubernetes resource quantity is required (e.g. 500m, 256Mi, 2Gi).',
      };
    }

    const match = QUANTITY_RE.exec(trimmed);
    if (!match || match[1] === undefined) {
      return {
        valid: false,
        posture: 'invalid',
        unit: '',
        isBinarySi: false,
        error: `Invalid Kubernetes quantity syntax "${trimmed}". Use millicores (500m) or SI suffixes (Ki, Mi, Gi, Ti, M, G).`,
      };
    }

    const num = Number(match[1]);
    const suffix = match[2] ?? '';
    if (!Number.isFinite(num) || num <= 0) {
      return {
        valid: false,
        posture: 'invalid',
        unit: suffix,
        isBinarySi: false,
        error: 'Resource quantity must be strictly greater than zero.',
      };
    }

    if (suffix === 'm') {
      if (kind === 'memory' && num >= 1000) {
        // millibytes is almost always a typo for Mi in memory specs
        return {
          valid: false,
          posture: 'invalid',
          unit: 'm',
          isBinarySi: false,
          error: `Suffix "m" denotes millicores/milli-units; for memory megabytes use "Mi" instead of "${trimmed}".`,
        };
      }
      const millicores = Math.round(num);
      const posture: K8sResourceQuantityPosture =
        millicores > 32000
          ? 'overprovisioned-node-risk'
          : 'right-sized-binary-or-millicore';
      return {
        valid: true,
        posture,
        normalized: `${millicores}m`,
        millicores,
        unit: 'm',
        isBinarySi: false,
      };
    }

    if (suffix === '') {
      if (kind === 'cpu') {
        const millicores = Math.round(num * 1000);
        return {
          valid: true,
          posture:
            millicores > 32000
              ? 'overprovisioned-node-risk'
              : 'right-sized-binary-or-millicore',
          normalized: `${millicores}m`,
          millicores,
          unit: 'cores',
          isBinarySi: false,
        };
      }
      return {
        valid: true,
        posture:
          num > SIXTY_FOUR_GIB
            ? 'overprovisioned-node-risk'
            : 'right-sized-binary-or-millicore',
        normalized: `${Math.round(num)}`,
        bytes: Math.round(num),
        unit: 'B',
        isBinarySi: false,
      };
    }

    if (Object.prototype.hasOwnProperty.call(BINARY_MULTIPLIERS, suffix)) {
      const mult = BINARY_MULTIPLIERS[suffix] ?? 1;
      const bytes = Math.round(num * mult);
      return {
        valid: true,
        posture:
          bytes > SIXTY_FOUR_GIB
            ? 'overprovisioned-node-risk'
            : 'right-sized-binary-or-millicore',
        normalized: `${num}${suffix}`,
        bytes,
        unit: suffix,
        isBinarySi: true,
      };
    }

    if (Object.prototype.hasOwnProperty.call(DECIMAL_MULTIPLIERS, suffix)) {
      const mult = DECIMAL_MULTIPLIERS[suffix] ?? 1;
      const bytes = Math.round(num * mult);
      return {
        valid: true,
        posture:
          bytes > SIXTY_FOUR_GIB
            ? 'overprovisioned-node-risk'
            : 'decimal-si-unit-watch',
        normalized: `${num}${suffix}`,
        bytes,
        unit: suffix,
        isBinarySi: false,
      };
    }

    return {
      valid: false,
      posture: 'invalid',
      unit: suffix,
      isBinarySi: false,
      error: `Unsupported Kubernetes quantity suffix "${suffix}" (allowed: m, Ki, Mi, Gi, Ti, Pi, Ei, k, M, G, T, P, E).`,
    };
  }
</script>

<script lang="ts">
  import Cpu from '@lucide/svelte/icons/cpu';
  import { cn } from '../utils.js';

  export interface K8sResourceQuantityInputProps {
    value?: string | undefined;
    resourceKind?: K8sResourceQuantityKind | undefined;
    presets?: readonly K8sResourceQuantityPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((quantity: string, analysis: K8sResourceQuantityParseResult) => void)
      | undefined;
  }

  let {
    value = $bindable('2Gi'),
    resourceKind = 'memory',
    presets = DEFAULT_K8S_RESOURCE_QUANTITY_PRESETS,
    placeholder = '500m or 2Gi',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Kubernetes resource quantity input',
    class: className = '',
    onchange,
  }: K8sResourceQuantityInputProps = $props();

  let activeKind = $derived<K8sResourceQuantityKind>(
    value.trim().endsWith('m') ? 'cpu' : resourceKind,
  );
  const analysis = $derived(parseK8sResourceQuantitySpec(value, activeKind));

  function commitQuantity(
    nextRaw: string,
    nextKind?: K8sResourceQuantityKind,
  ): void {
    if (disabled || readonly) return;
    value = nextRaw;
    const effectiveKind =
      nextKind ?? (nextRaw.trim().endsWith('m') ? 'cpu' : resourceKind);
    onchange?.(nextRaw, parseK8sResourceQuantitySpec(nextRaw, effectiveKind));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="K8sResourceQuantityInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-48 flex-1 items-center">
      <Cpu
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-k8s-quantity-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitQuantity((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-k8s-quantity-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'right-sized-binary-or-millicore' &&
          'bg-success/15 text-success',
        analysis.posture === 'decimal-si-unit-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'overprovisioned-node-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'right-sized-binary-or-millicore'
        ? 'RIGHT-SIZED'
        : analysis.posture === 'decimal-si-unit-watch'
          ? 'DECIMAL SI WATCH'
          : analysis.posture === 'overprovisioned-node-risk'
            ? 'OVERPROVISION RISK'
            : 'INVALID QUANTITY'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-k8s-quantity-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.quantity
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitQuantity(preset.quantity, preset.kind)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-k8s-quantity-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      normalized={analysis.normalized} · {analysis.millicores !== undefined ? `millicores=${analysis.millicores}` : `bytes=${analysis.bytes}`} · binarySi={analysis.isBinarySi ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
