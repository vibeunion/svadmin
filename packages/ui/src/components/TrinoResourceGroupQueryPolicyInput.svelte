<script module lang="ts">
  export type TrinoResourceGroupQueryPosture =
    | 'memory-capped-encrypted-spill-fair-queued-hardened'
    | 'high-concurrency-or-unencrypted-spill-watch'
    | 'unbounded-memory-or-queue-exhaustion-risk'
    | 'invalid';

  export interface TrinoResourceGroupQueryPresetOption {
    readonly label: string;
    readonly trinoSpec: string;
  }

  export interface TrinoResourceGroupQueryInspectResult {
    readonly valid: boolean;
    readonly posture: TrinoResourceGroupQueryPosture;
    readonly groupName: string;
    readonly softMemoryLimitPct: number;
    readonly hardConcurrencyLimit: number;
    readonly maxQueuedQueries: number;
    readonly queryMaxMemoryPerNodeGb: number;
    readonly encryptedDiskSpill: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_TRINO_RESOURCE_GROUP_QUERY_PRESETS: readonly TrinoResourceGroupQueryPresetOption[] =
    [
      {
        label: 'Hardened Trino BI Group (75% Soft Mem + 16GB/Node + Encrypted Spill)',
        trinoSpec:
          'groupName=bi-interactive-prod; softMemoryLimitPct=75; hardConcurrencyLimit=24; maxQueuedQueries=120; queryMaxMemoryPerNodeGb=16; encryptedDiskSpill=true',
      },
      {
        label: 'Ad-Hoc Analytics High Queue & Unencrypted Spill Watch',
        trinoSpec:
          'groupName=adhoc-exploratory; softMemoryLimitPct=88; hardConcurrencyLimit=64; maxQueuedQueries=450; queryMaxMemoryPerNodeGb=32; encryptedDiskSpill=false',
      },
      {
        label: '98% Cluster Memory OOM & Queue Flood Risk',
        trinoSpec:
          'groupName=etl-unbounded-root; softMemoryLimitPct=98; hardConcurrencyLimit=256; maxQueuedQueries=5000; queryMaxMemoryPerNodeGb=128; encryptedDiskSpill=false',
      },
    ];

  export function inspectTrinoResourceGroupQueryPolicySpec(
    raw: string | null | undefined,
  ): TrinoResourceGroupQueryInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        groupName: '',
        softMemoryLimitPct: 0,
        hardConcurrencyLimit: 0,
        maxQueuedQueries: 0,
        queryMaxMemoryPerNodeGb: 0,
        encryptedDiskSpill: false,
        error: 'Trino ResourceGroup query policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        groupName: '',
        softMemoryLimitPct: 0,
        hardConcurrencyLimit: 0,
        maxQueuedQueries: 0,
        queryMaxMemoryPerNodeGb: 0,
        encryptedDiskSpill: false,
        error: 'Trino ResourceGroup spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          groupName: '',
          softMemoryLimitPct: 0,
          hardConcurrencyLimit: 0,
          maxQueuedQueries: 0,
          queryMaxMemoryPerNodeGb: 0,
          encryptedDiskSpill: false,
          error: `Unsafe prototype token "${bad}" rejected in Trino ResourceGroup spec.`,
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
          groupName: '',
          softMemoryLimitPct: 0,
          hardConcurrencyLimit: 0,
          maxQueuedQueries: 0,
          queryMaxMemoryPerNodeGb: 0,
          encryptedDiskSpill: false,
          error: `Malformed Trino ResourceGroup directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          groupName: '',
          softMemoryLimitPct: 0,
          hardConcurrencyLimit: 0,
          maxQueuedQueries: 0,
          queryMaxMemoryPerNodeGb: 0,
          encryptedDiskSpill: false,
          error: `Invalid Trino ResourceGroup directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const groupName = kv['groupName'] ?? '';
    const softMemoryLimitPct = Number(kv['softMemoryLimitPct'] ?? NaN);
    const hardConcurrencyLimit = Number(kv['hardConcurrencyLimit'] ?? NaN);
    const maxQueuedQueries = Number(kv['maxQueuedQueries'] ?? NaN);
    const queryMaxMemoryPerNodeGb = Number(kv['queryMaxMemoryPerNodeGb'] ?? NaN);
    const spillRaw = kv['encryptedDiskSpill'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(groupName) ||
      !Number.isFinite(softMemoryLimitPct) ||
      softMemoryLimitPct < 5 ||
      softMemoryLimitPct > 100 ||
      !Number.isInteger(hardConcurrencyLimit) ||
      hardConcurrencyLimit < 1 ||
      hardConcurrencyLimit > 2048 ||
      !Number.isInteger(maxQueuedQueries) ||
      maxQueuedQueries < 1 ||
      maxQueuedQueries > 50000 ||
      !Number.isFinite(queryMaxMemoryPerNodeGb) ||
      queryMaxMemoryPerNodeGb < 1 ||
      queryMaxMemoryPerNodeGb > 1024 ||
      (spillRaw !== 'true' && spillRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        groupName,
        softMemoryLimitPct: 0,
        hardConcurrencyLimit: 0,
        maxQueuedQueries: 0,
        queryMaxMemoryPerNodeGb: 0,
        encryptedDiskSpill: false,
        error:
          'Trino ResourceGroup spec requires groupName, softMemoryLimitPct (5..100), hardConcurrencyLimit (1..2048), maxQueuedQueries (1..50000), queryMaxMemoryPerNodeGb (1..1024), and encryptedDiskSpill=true|false.',
      };
    }

    const encryptedDiskSpill = spillRaw === 'true';

    if (
      softMemoryLimitPct > 92 ||
      queryMaxMemoryPerNodeGb > 64 ||
      maxQueuedQueries > 1000 ||
      hardConcurrencyLimit > 128
    ) {
      return {
        valid: true,
        posture: 'unbounded-memory-or-queue-exhaustion-risk',
        groupName,
        softMemoryLimitPct,
        hardConcurrencyLimit,
        maxQueuedQueries,
        queryMaxMemoryPerNodeGb,
        encryptedDiskSpill,
      };
    }

    if (
      !encryptedDiskSpill ||
      softMemoryLimitPct > 85 ||
      queryMaxMemoryPerNodeGb > 24 ||
      maxQueuedQueries > 250 ||
      hardConcurrencyLimit > 48
    ) {
      return {
        valid: true,
        posture: 'high-concurrency-or-unencrypted-spill-watch',
        groupName,
        softMemoryLimitPct,
        hardConcurrencyLimit,
        maxQueuedQueries,
        queryMaxMemoryPerNodeGb,
        encryptedDiskSpill,
      };
    }

    return {
      valid: true,
      posture: 'memory-capped-encrypted-spill-fair-queued-hardened',
      groupName,
      softMemoryLimitPct,
      hardConcurrencyLimit,
      maxQueuedQueries,
      queryMaxMemoryPerNodeGb,
      encryptedDiskSpill,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface TrinoResourceGroupQueryPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly TrinoResourceGroupQueryPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((trinoSpec: string, analysis: TrinoResourceGroupQueryInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'groupName=bi-interactive-prod; softMemoryLimitPct=75; hardConcurrencyLimit=24; maxQueuedQueries=120; queryMaxMemoryPerNodeGb=16; encryptedDiskSpill=true',
    ),
    presets = DEFAULT_TRINO_RESOURCE_GROUP_QUERY_PRESETS,
    placeholder = 'groupName=bi-interactive-prod; softMemoryLimitPct=75; hardConcurrencyLimit=24; maxQueuedQueries=120; queryMaxMemoryPerNodeGb=16; encryptedDiskSpill=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: TrinoResourceGroupQueryPolicyInputProps = $props();

  const analysis = $derived(inspectTrinoResourceGroupQueryPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectTrinoResourceGroupQueryPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: TrinoResourceGroupQueryPosture): string {
    if (p === 'memory-capped-encrypted-spill-fair-queued-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'high-concurrency-or-unencrypted-spill-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: TrinoResourceGroupQueryPosture): string {
    if (p === 'memory-capped-encrypted-spill-fair-queued-hardened') {
      return 'TRINO GROUP HARDENED';
    }
    if (p === 'high-concurrency-or-unencrypted-spill-watch') {
      return 'SPILL / QUEUE WATCH';
    }
    if (p === 'unbounded-memory-or-queue-exhaustion-risk') {
      return 'WORKER OOM / FLOOD RISK';
    }
    return 'INVALID TRINO SPEC';
  }
</script>

<div
  class={cn('svadmin-trino-resource-group-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="TrinoResourceGroupQueryPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-trino-resource-group-input-field"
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
      data-testid="svadmin-trino-resource-group-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-trino-resource-group-meta">
      {#if analysis.valid}
        {analysis.groupName} · softMem {analysis.softMemoryLimitPct}% · conc {analysis.hardConcurrencyLimit} · queue {analysis.maxQueuedQueries} · nodeMem {analysis.queryMaxMemoryPerNodeGb}GB · encSpill={analysis.encryptedDiskSpill}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-trino-resource-group-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.trinoSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
