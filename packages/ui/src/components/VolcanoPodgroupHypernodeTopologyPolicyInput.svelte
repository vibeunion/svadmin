<script module lang="ts">
  export type VolcanoPodgroupHypernodeTopologyPosture =
    | 'gang-quorum-capacity-ordered-hard-hypernode-topology-hardened'
    | 'soft-topology-cross-spine-or-reclaimable-borrowing-watch'
    | 'gang-deadlock-preemption-thrash-or-unbounded-tier-risk'
    | 'invalid';

  export interface VolcanoHypernodePolicyPresetOption {
    readonly label: string;
    readonly volcanoHypernodePolicySpec: string;
  }

  export interface VolcanoHypernodePolicyInspectResult {
    readonly valid: boolean;
    readonly posture: VolcanoPodgroupHypernodeTopologyPosture;
    readonly queueProfile: string;
    readonly queuePluginMode: 'capacity' | 'proportion';
    readonly minMemberQuorum: number;
    readonly guaranteeDeservedCapabilityOrdered: boolean;
    readonly nonInterruptibleReclaimProtected: boolean;
    readonly networkTopologyMode: 'hard' | 'soft' | 'disabled';
    readonly highestTierAllowed: number;
    readonly binpackWithTopologyEnabled: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_PLUGINS = new Set(['capacity', 'proportion']);
  const ALLOWED_TOPOLOGY_MODES = new Set(['hard', 'soft', 'disabled']);

  export const DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS: readonly VolcanoHypernodePolicyPresetOption[] =
    [
      {
        label:
          'Hardened Volcano v1.11+ Distributed Training (Capacity Ordered + Reclaim Protected + Hard HyperNode Tier-1 + Binpack)',
        volcanoHypernodePolicySpec:
          'queueProfile=volcano-llm-pretrain-h200; queuePluginMode=capacity; minMemberQuorum=16; guaranteeDeservedCapabilityOrdered=true; nonInterruptibleReclaimProtected=true; networkTopologyMode=hard; highestTierAllowed=1; binpackWithTopologyEnabled=true',
      },
      {
        label:
          'Soft HyperNode Tier-2 Topology & Reclaimable Elastic Borrowing Watch',
        volcanoHypernodePolicySpec:
          'queueProfile=volcano-finetune-roce; queuePluginMode=proportion; minMemberQuorum=8; guaranteeDeservedCapabilityOrdered=true; nonInterruptibleReclaimProtected=false; networkTopologyMode=soft; highestTierAllowed=2; binpackWithTopologyEnabled=true',
      },
      {
        label:
          'Unordered Queue Quota, Disabled HyperNode Topology & Gang Preemption Thrash Risk',
        volcanoHypernodePolicySpec:
          'queueProfile=volcano-unbounded-unsafe; queuePluginMode=capacity; minMemberQuorum=64; guaranteeDeservedCapabilityOrdered=false; nonInterruptibleReclaimProtected=false; networkTopologyMode=disabled; highestTierAllowed=6; binpackWithTopologyEnabled=false',
      },
    ];

  export function inspectVolcanoPodgroupHypernodeTopologyPolicySpec(
    raw: string | null | undefined,
  ): VolcanoHypernodePolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      queueProfile = '',
    ): VolcanoHypernodePolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      queueProfile,
      queuePluginMode: 'capacity',
      minMemberQuorum: 16,
      guaranteeDeservedCapabilityOrdered: true,
      nonInterruptibleReclaimProtected: true,
      networkTopologyMode: 'hard',
      highestTierAllowed: 1,
      binpackWithTopologyEnabled: true,
      error,
    });

    if (!trimmed) {
      return invalidBase('CNCF Volcano PodGroup & HyperNode network-topology policy spec is required.');
    }
    if (trimmed.length > 2048 || /[\r\n]/u.test(trimmed)) {
      return invalidBase('CNCF Volcano policy spec must be a single line <= 2048 chars.');
    }
    const lower = trimmed.toLowerCase();
    for (const bad of FORBIDDEN_TOKENS) {
      if (lower.includes(bad)) {
        return invalidBase(`Forbidden prototype keyword "${bad}" in CNCF Volcano policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const part of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = part.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed directive "${part}"; expected key=value.`);
      }
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,56}$/u.test(k) || !v) {
        return invalidBase(`Invalid directive key "${k}".`);
      }
      kv[k] = v;
    }

    const queueProfile = kv['queueProfile'] ?? '';
    if (!/^[a-z0-9][a-z0-9._-]{2,63}$/u.test(queueProfile)) {
      return invalidBase('queueProfile must be a lowercase slug (3..64 chars).');
    }

    const plugin = kv['queuePluginMode'] ?? '';
    if (!ALLOWED_PLUGINS.has(plugin)) {
      return invalidBase('queuePluginMode must be capacity or proportion.', queueProfile);
    }

    const topoMode = kv['networkTopologyMode'] ?? '';
    if (!ALLOWED_TOPOLOGY_MODES.has(topoMode)) {
      return invalidBase('networkTopologyMode must be hard, soft, or disabled.', queueProfile);
    }

    const minMember = Number(kv['minMemberQuorum']);
    const tier = Number(kv['highestTierAllowed']);
    if (
      !Number.isInteger(minMember) ||
      minMember < 1 ||
      minMember > 4096 ||
      !Number.isInteger(tier) ||
      tier < 1 ||
      tier > 8
    ) {
      return invalidBase(
        'minMemberQuorum (1..4096) and highestTierAllowed (1..8) must be valid integers.',
        queueProfile,
      );
    }

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const ordered = parseBool('guaranteeDeservedCapabilityOrdered');
    const reclaimProtected = parseBool('nonInterruptibleReclaimProtected');
    const binpack = parseBool('binpackWithTopologyEnabled');
    if (ordered === null || reclaimProtected === null || binpack === null) {
      return invalidBase(
        'guaranteeDeservedCapabilityOrdered, nonInterruptibleReclaimProtected, and binpackWithTopologyEnabled must be booleans.',
        queueProfile,
      );
    }

    let posture: VolcanoPodgroupHypernodeTopologyPosture =
      'gang-quorum-capacity-ordered-hard-hypernode-topology-hardened';
    if (!ordered || topoMode === 'disabled' || tier >= 4 || !binpack) {
      posture = 'gang-deadlock-preemption-thrash-or-unbounded-tier-risk';
    } else if (topoMode === 'soft' || tier >= 2 || !reclaimProtected) {
      posture = 'soft-topology-cross-spine-or-reclaimable-borrowing-watch';
    }

    return {
      valid: true,
      posture,
      queueProfile,
      queuePluginMode: plugin as VolcanoHypernodePolicyInspectResult['queuePluginMode'],
      minMemberQuorum: minMember,
      guaranteeDeservedCapabilityOrdered: ordered,
      nonInterruptibleReclaimProtected: reclaimProtected,
      networkTopologyMode: topoMode as VolcanoHypernodePolicyInspectResult['networkTopologyMode'],
      highestTierAllowed: tier,
      binpackWithTopologyEnabled: binpack,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface VolcanoPodgroupHypernodeTopologyPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly VolcanoHypernodePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          volcanoHypernodePolicySpec: string,
          analysis: VolcanoHypernodePolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_VOLCANO_SPEC =
    'queueProfile=volcano-llm-pretrain-h200; queuePluginMode=capacity; minMemberQuorum=16; guaranteeDeservedCapabilityOrdered=true; nonInterruptibleReclaimProtected=true; networkTopologyMode=hard; highestTierAllowed=1; binpackWithTopologyEnabled=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_VOLCANO_SPEC),
    presets = DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS,
    placeholder = DEFAULT_VOLCANO_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: VolcanoPodgroupHypernodeTopologyPolicyInputProps = $props();

  const analysis = $derived(inspectVolcanoPodgroupHypernodeTopologyPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectVolcanoPodgroupHypernodeTopologyPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: VolcanoPodgroupHypernodeTopologyPosture): string {
    if (p === 'gang-quorum-capacity-ordered-hard-hypernode-topology-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'soft-topology-cross-spine-or-reclaimable-borrowing-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: VolcanoPodgroupHypernodeTopologyPosture): string {
    if (p === 'gang-quorum-capacity-ordered-hard-hypernode-topology-hardened') {
      return 'VOLCANO HYPERNODE HARDENED';
    }
    if (p === 'soft-topology-cross-spine-or-reclaimable-borrowing-watch') {
      return 'SOFT TOPOLOGY / BORROW WATCH';
    }
    if (p === 'gang-deadlock-preemption-thrash-or-unbounded-tier-risk') {
      return 'GANG DEADLOCK / THRASH RISK';
    }
    return 'INVALID VOLCANO POLICY';
  }
</script>

<div
  class={cn('svadmin-volcano-hypernode-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="VolcanoPodgroupHypernodeTopologyPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-volcano-hypernode-policy-input-field"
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
      data-testid="svadmin-volcano-hypernode-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF Volcano HyperNode policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.volcanoHypernodePolicySpec)}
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
      queue={analysis.queueProfile} · plugin={analysis.queuePluginMode} · minMember={analysis.minMemberQuorum} · topo={analysis.networkTopologyMode}(tier&lt;={analysis.highestTierAllowed})
    </p>
  {/if}
</div>
