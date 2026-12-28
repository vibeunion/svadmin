<script module lang="ts">
  export type OpenfgaTupleAuthorizationModelPosture =
    | 'bounded-graph-pinned-schema-hardened'
    | 'deep-graph-or-stale-cache-watch'
    | 'graph-cycle-amplification-or-unpinned-model-risk'
    | 'invalid';

  export interface OpenfgaTupleAuthorizationModelPresetOption {
    readonly label: string;
    readonly openfgaSpec: string;
  }

  export interface OpenfgaTupleAuthorizationModelInspectResult {
    readonly valid: boolean;
    readonly posture: OpenfgaTupleAuthorizationModelPosture;
    readonly storeModelId: string;
    readonly resolveNodeLimit: number;
    readonly resolveNodeBreadthLimit: number;
    readonly listObjectsDeadlineMs: number;
    readonly changelogCacheTtlSec: number;
    readonly schemaVersion11Pinned: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_OPENFGA_TUPLE_AUTHORIZATION_MODEL_PRESETS: readonly OpenfgaTupleAuthorizationModelPresetOption[] =
    [
      {
        label: 'Hardened Zanzibar ReBAC (Depth 25 / Breadth 100 + 1.5s Deadline + Pinned Schema 1.1)',
        openfgaSpec:
          'storeModelId=fga-ledger-prod/01HV8Z9K4M; resolveNodeLimit=25; resolveNodeBreadthLimit=100; listObjectsDeadlineMs=1500; changelogCacheTtlSec=10; schemaVersion11Pinned=true',
      },
      {
        label: 'Deep 35-Hop Hierarchy & 60s Changelog Cache Staleness Watch',
        openfgaSpec:
          'storeModelId=fga-org-hierarchy/01HV9A2P7Q; resolveNodeLimit=35; resolveNodeBreadthLimit=180; listObjectsDeadlineMs=5000; changelogCacheTtlSec=60; schemaVersion11Pinned=true',
      },
      {
        label: 'Unpinned Authorization Model & 100-Hop Graph Fanout Amplification Risk',
        openfgaSpec:
          'storeModelId=fga-legacy-wildcard/latest; resolveNodeLimit=100; resolveNodeBreadthLimit=500; listObjectsDeadlineMs=25000; changelogCacheTtlSec=600; schemaVersion11Pinned=false',
      },
    ];

  export function inspectOpenfgaTupleAuthorizationModelPolicySpec(
    raw: string | null | undefined,
  ): OpenfgaTupleAuthorizationModelInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      storeModelId = '',
    ): OpenfgaTupleAuthorizationModelInspectResult => ({
      valid: false,
      posture: 'invalid',
      storeModelId,
      resolveNodeLimit: 0,
      resolveNodeBreadthLimit: 0,
      listObjectsDeadlineMs: 0,
      changelogCacheTtlSec: 0,
      schemaVersion11Pinned: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('OpenFGA tuple authorization model policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'OpenFGA tuple authorization model policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in OpenFGA tuple authorization model policy spec.`,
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
        return invalidBase(`Malformed OpenFGA directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,42}$/u.test(key) || !val) {
        return invalidBase(`Invalid OpenFGA directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const storeModelId = kv['storeModelId'] ?? '';
    const resolveNodeLimit = Number(kv['resolveNodeLimit'] ?? NaN);
    const resolveNodeBreadthLimit = Number(kv['resolveNodeBreadthLimit'] ?? NaN);
    const listObjectsDeadlineMs = Number(kv['listObjectsDeadlineMs'] ?? NaN);
    const changelogCacheTtlSec = Number(kv['changelogCacheTtlSec'] ?? NaN);
    const pinnedRaw = kv['schemaVersion11Pinned'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?\/[A-Za-z0-9._-]{2,64}$/u.test(storeModelId) ||
      !Number.isInteger(resolveNodeLimit) ||
      resolveNodeLimit < 1 ||
      resolveNodeLimit > 250 ||
      !Number.isInteger(resolveNodeBreadthLimit) ||
      resolveNodeBreadthLimit < 1 ||
      resolveNodeBreadthLimit > 1000 ||
      !Number.isInteger(listObjectsDeadlineMs) ||
      listObjectsDeadlineMs < 50 ||
      listObjectsDeadlineMs > 60000 ||
      !Number.isInteger(changelogCacheTtlSec) ||
      changelogCacheTtlSec < 0 ||
      changelogCacheTtlSec > 3600 ||
      (pinnedRaw !== 'true' && pinnedRaw !== 'false')
    ) {
      return invalidBase(
        'OpenFGA spec requires storeModelId (store/modelId), resolveNodeLimit (1..250), resolveNodeBreadthLimit (1..1000), listObjectsDeadlineMs (50..60000), changelogCacheTtlSec (0..3600), and schemaVersion11Pinned=true|false.',
        storeModelId,
      );
    }

    const schemaVersion11Pinned = pinnedRaw === 'true';

    if (
      !schemaVersion11Pinned ||
      storeModelId.endsWith('/latest') ||
      resolveNodeLimit > 40 ||
      resolveNodeBreadthLimit > 200 ||
      listObjectsDeadlineMs > 8000 ||
      changelogCacheTtlSec > 120
    ) {
      return {
        valid: true,
        posture: 'graph-cycle-amplification-or-unpinned-model-risk',
        storeModelId,
        resolveNodeLimit,
        resolveNodeBreadthLimit,
        listObjectsDeadlineMs,
        changelogCacheTtlSec,
        schemaVersion11Pinned,
      };
    }

    if (
      resolveNodeLimit > 25 ||
      resolveNodeBreadthLimit > 100 ||
      listObjectsDeadlineMs > 3000 ||
      changelogCacheTtlSec > 30
    ) {
      return {
        valid: true,
        posture: 'deep-graph-or-stale-cache-watch',
        storeModelId,
        resolveNodeLimit,
        resolveNodeBreadthLimit,
        listObjectsDeadlineMs,
        changelogCacheTtlSec,
        schemaVersion11Pinned,
      };
    }

    return {
      valid: true,
      posture: 'bounded-graph-pinned-schema-hardened',
      storeModelId,
      resolveNodeLimit,
      resolveNodeBreadthLimit,
      listObjectsDeadlineMs,
      changelogCacheTtlSec,
      schemaVersion11Pinned,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OpenfgaTupleAuthorizationModelPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenfgaTupleAuthorizationModelPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((openfgaSpec: string, analysis: OpenfgaTupleAuthorizationModelInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'storeModelId=fga-ledger-prod/01HV8Z9K4M; resolveNodeLimit=25; resolveNodeBreadthLimit=100; listObjectsDeadlineMs=1500; changelogCacheTtlSec=10; schemaVersion11Pinned=true',
    ),
    presets = DEFAULT_OPENFGA_TUPLE_AUTHORIZATION_MODEL_PRESETS,
    placeholder = 'storeModelId=fga-ledger-prod/01HV8Z9K4M; resolveNodeLimit=25; resolveNodeBreadthLimit=100; listObjectsDeadlineMs=1500; changelogCacheTtlSec=10; schemaVersion11Pinned=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OpenfgaTupleAuthorizationModelPolicyInputProps = $props();

  const analysis = $derived(inspectOpenfgaTupleAuthorizationModelPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOpenfgaTupleAuthorizationModelPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: OpenfgaTupleAuthorizationModelPosture): string {
    if (p === 'bounded-graph-pinned-schema-hardened') return 'bg-success/15 text-success';
    if (p === 'deep-graph-or-stale-cache-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OpenfgaTupleAuthorizationModelPosture): string {
    if (p === 'bounded-graph-pinned-schema-hardened') return 'OPENFGA REBAC HARDENED';
    if (p === 'deep-graph-or-stale-cache-watch') return 'DEEP GRAPH / TTL WATCH';
    if (p === 'graph-cycle-amplification-or-unpinned-model-risk') return 'FANOUT / UNPINNED RISK';
    return 'INVALID OPENFGA SPEC';
  }
</script>

<div
  class={cn('svadmin-openfga-tuple-authorization-model-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OpenfgaTupleAuthorizationModelPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-openfga-tuple-authorization-model-input-field"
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
      data-testid="svadmin-openfga-tuple-authorization-model-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-openfga-tuple-authorization-model-meta">
      {#if analysis.valid}
        {analysis.storeModelId} · depth={analysis.resolveNodeLimit} · breadth={analysis.resolveNodeBreadthLimit} · deadline={analysis.listObjectsDeadlineMs}ms · cacheTtl={analysis.changelogCacheTtlSec}s · pinned11={analysis.schemaVersion11Pinned}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-openfga-tuple-authorization-model-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.openfgaSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
