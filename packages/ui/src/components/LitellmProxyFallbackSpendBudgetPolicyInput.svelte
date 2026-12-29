<script module lang="ts">
  export type LitellmProxyFallbackSpendBudgetPosture =
    | 'bounded-spend-cooldown-tenant-cache-hardened'
    | 'elevated-spend-or-shuffle-routing-watch'
    | 'runaway-spend-retry-storm-or-cache-bleed-risk'
    | 'invalid';

  export interface LitellmProxyFallbackSpendBudgetPresetOption {
    readonly label: string;
    readonly litellmSpec: string;
  }

  export interface LitellmProxyFallbackSpendBudgetInspectResult {
    readonly valid: boolean;
    readonly posture: LitellmProxyFallbackSpendBudgetPosture;
    readonly routerGroup: string;
    readonly routingStrategy: string;
    readonly maxBudgetUsdPerDay: number;
    readonly rpmLimitPerKey: number;
    readonly cooldownTimeSec: number;
    readonly numRetriesCap: number;
    readonly blockPromptCachingCrossTenantLeak: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ROUTING_STRATEGIES = new Set([
    'latency-based-routing-v2',
    'least-busy',
    'usage-based-routing-v2',
    'simple-shuffle',
  ]);

  export const DEFAULT_LITELLM_PROXY_FALLBACK_SPEND_BUDGET_PRESETS: readonly LitellmProxyFallbackSpendBudgetPresetOption[] =
    [
      {
        label: 'Hardened LiteLLM Router (latency-v2 + $500/d Cap + 60s Cooldown + Cache Isolation)',
        litellmSpec:
          'routerGroup=frontier-reasoning-tier; routingStrategy=latency-based-routing-v2; maxBudgetUsdPerDay=500; rpmLimitPerKey=1200; cooldownTimeSec=60; numRetriesCap=2; blockPromptCachingCrossTenantLeak=true',
      },
      {
        label: 'Simple-Shuffle & $12k/d Batch Inference Spend Watch',
        litellmSpec:
          'routerGroup=batch-embeddings-pool; routingStrategy=simple-shuffle; maxBudgetUsdPerDay=12000; rpmLimitPerKey=15000; cooldownTimeSec=30; numRetriesCap=3; blockPromptCachingCrossTenantLeak=true',
      },
      {
        label: 'Runaway Spend / Retry Storm & Cross-Tenant Prompt-Cache Bleed Risk',
        litellmSpec:
          'routerGroup=unscoped-public-proxy; routingStrategy=simple-shuffle; maxBudgetUsdPerDay=250000; rpmLimitPerKey=250000; cooldownTimeSec=2; numRetriesCap=8; blockPromptCachingCrossTenantLeak=false',
      },
    ];

  export function inspectLitellmProxyFallbackSpendBudgetPolicySpec(
    raw: string | null | undefined,
  ): LitellmProxyFallbackSpendBudgetInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      routerGroup = '',
    ): LitellmProxyFallbackSpendBudgetInspectResult => ({
      valid: false,
      posture: 'invalid',
      routerGroup,
      routingStrategy: '',
      maxBudgetUsdPerDay: 0,
      rpmLimitPerKey: 0,
      cooldownTimeSec: 0,
      numRetriesCap: 0,
      blockPromptCachingCrossTenantLeak: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('LiteLLM proxy fallback & spend-budget policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'LiteLLM proxy fallback & spend-budget policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in LiteLLM proxy policy spec.`,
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
        return invalidBase(`Malformed LiteLLM directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid LiteLLM directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const routerGroup = kv['routerGroup'] ?? '';
    const routingStrategy = kv['routingStrategy'] ?? '';
    const maxBudgetUsdPerDay = Number(kv['maxBudgetUsdPerDay'] ?? NaN);
    const rpmLimitPerKey = Number(kv['rpmLimitPerKey'] ?? NaN);
    const cooldownTimeSec = Number(kv['cooldownTimeSec'] ?? NaN);
    const numRetriesCap = Number(kv['numRetriesCap'] ?? NaN);
    const cacheGuardRaw = kv['blockPromptCachingCrossTenantLeak'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._/-]{0,125}[a-z0-9])?$/u.test(routerGroup) ||
      !ALLOWED_ROUTING_STRATEGIES.has(routingStrategy) ||
      !Number.isInteger(maxBudgetUsdPerDay) ||
      maxBudgetUsdPerDay < 1 ||
      maxBudgetUsdPerDay > 1000000 ||
      !Number.isInteger(rpmLimitPerKey) ||
      rpmLimitPerKey < 1 ||
      rpmLimitPerKey > 500000 ||
      !Number.isInteger(cooldownTimeSec) ||
      cooldownTimeSec < 1 ||
      cooldownTimeSec > 3600 ||
      !Number.isInteger(numRetriesCap) ||
      numRetriesCap < 0 ||
      numRetriesCap > 10 ||
      (cacheGuardRaw !== 'true' && cacheGuardRaw !== 'false')
    ) {
      return invalidBase(
        'LiteLLM spec requires routerGroup, routingStrategy (latency-based-routing-v2|least-busy|usage-based-routing-v2|simple-shuffle), maxBudgetUsdPerDay (1..1000000), rpmLimitPerKey (1..500000), cooldownTimeSec (1..3600), numRetriesCap (0..10), and blockPromptCachingCrossTenantLeak=true|false.',
        routerGroup,
      );
    }

    const blockPromptCachingCrossTenantLeak = cacheGuardRaw === 'true';

    if (
      !blockPromptCachingCrossTenantLeak ||
      maxBudgetUsdPerDay > 50000 ||
      numRetriesCap > 5 ||
      cooldownTimeSec < 5 ||
      rpmLimitPerKey > 100000
    ) {
      return {
        valid: true,
        posture: 'runaway-spend-retry-storm-or-cache-bleed-risk',
        routerGroup,
        routingStrategy,
        maxBudgetUsdPerDay,
        rpmLimitPerKey,
        cooldownTimeSec,
        numRetriesCap,
        blockPromptCachingCrossTenantLeak,
      };
    }

    if (
      routingStrategy === 'simple-shuffle' ||
      maxBudgetUsdPerDay > 5000 ||
      numRetriesCap > 3 ||
      cooldownTimeSec < 15
    ) {
      return {
        valid: true,
        posture: 'elevated-spend-or-shuffle-routing-watch',
        routerGroup,
        routingStrategy,
        maxBudgetUsdPerDay,
        rpmLimitPerKey,
        cooldownTimeSec,
        numRetriesCap,
        blockPromptCachingCrossTenantLeak,
      };
    }

    return {
      valid: true,
      posture: 'bounded-spend-cooldown-tenant-cache-hardened',
      routerGroup,
      routingStrategy,
      maxBudgetUsdPerDay,
      rpmLimitPerKey,
      cooldownTimeSec,
      numRetriesCap,
      blockPromptCachingCrossTenantLeak,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface LitellmProxyFallbackSpendBudgetPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly LitellmProxyFallbackSpendBudgetPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((litellmSpec: string, analysis: LitellmProxyFallbackSpendBudgetInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'routerGroup=frontier-reasoning-tier; routingStrategy=latency-based-routing-v2; maxBudgetUsdPerDay=500; rpmLimitPerKey=1200; cooldownTimeSec=60; numRetriesCap=2; blockPromptCachingCrossTenantLeak=true',
    ),
    presets = DEFAULT_LITELLM_PROXY_FALLBACK_SPEND_BUDGET_PRESETS,
    placeholder = 'routerGroup=frontier-reasoning-tier; routingStrategy=latency-based-routing-v2; maxBudgetUsdPerDay=500; rpmLimitPerKey=1200; cooldownTimeSec=60; numRetriesCap=2; blockPromptCachingCrossTenantLeak=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: LitellmProxyFallbackSpendBudgetPolicyInputProps = $props();

  const analysis = $derived(inspectLitellmProxyFallbackSpendBudgetPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectLitellmProxyFallbackSpendBudgetPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: LitellmProxyFallbackSpendBudgetPosture): string {
    if (p === 'bounded-spend-cooldown-tenant-cache-hardened') return 'bg-success/15 text-success';
    if (p === 'elevated-spend-or-shuffle-routing-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: LitellmProxyFallbackSpendBudgetPosture): string {
    if (p === 'bounded-spend-cooldown-tenant-cache-hardened') return 'LITELLM ROUTER HARDENED';
    if (p === 'elevated-spend-or-shuffle-routing-watch') return 'SPEND / ROUTING WATCH';
    if (p === 'runaway-spend-retry-storm-or-cache-bleed-risk') return 'SPEND / CACHE BLEED RISK';
    return 'INVALID LITELLM SPEC';
  }
</script>

<div
  class={cn('svadmin-litellm-proxy-fallback-spend-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="LitellmProxyFallbackSpendBudgetPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-litellm-proxy-fallback-spend-input-field"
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
      data-testid="svadmin-litellm-proxy-fallback-spend-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-litellm-proxy-fallback-spend-meta">
      {#if analysis.valid}
        {analysis.routerGroup} · {analysis.routingStrategy} · budget=${analysis.maxBudgetUsdPerDay}/d · rpm={analysis.rpmLimitPerKey} · cooldown={analysis.cooldownTimeSec}s · retries={analysis.numRetriesCap}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-litellm-proxy-fallback-spend-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.litellmSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
