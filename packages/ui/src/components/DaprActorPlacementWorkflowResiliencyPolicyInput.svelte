<script module lang="ts">
  export type DaprActorPlacementWorkflowResiliencyPosture =
    | 'placement-drain-bounded-transactional-outbox-cb-hardened'
    | 'reentrancy-deep-stack-or-wide-cb-halfopen-watch'
    | 'placement-disseminate-reset-or-outbox-projection-mismatch-risk'
    | 'invalid';

  export interface DaprActorWorkflowPolicyPresetOption {
    readonly label: string;
    readonly daprActorWorkflowPolicySpec: string;
  }

  export interface DaprActorWorkflowPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: DaprActorPlacementWorkflowResiliencyPosture;
    readonly actorTypeProfile: string;
    readonly actorIdleTimeoutMin: number;
    readonly actorScanIntervalSec: number;
    readonly drainRebalancedActors: boolean;
    readonly drainOngoingCallTimeoutSec: number;
    readonly placementDisseminateTimeoutSec: number;
    readonly actorsDisseminateTimeoutSec: number;
    readonly reentrancyEnabled: boolean;
    readonly maxStackDepth: number;
    readonly outboxEnabled: boolean;
    readonly stateStoreTransactional: boolean;
    readonly outboxProjectionKeyAligned: boolean;
    readonly circuitBreakerMaxRequests: number;
    readonly circuitBreakerTimeoutSec: number;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_DAPR_ACTOR_PLACEMENT_WORKFLOW_RESILIENCY_PRESETS: readonly DaprActorWorkflowPolicyPresetOption[] =
    [
      {
        label:
          'Hardened CNCF Dapr v1.15+ Actors & Workflow Outbox (4s Drain < 8s Placement Disseminate + Transactional Outbox Key-Aligned + CB maxRequests=1)',
        daprActorWorkflowPolicySpec:
          'actorTypeProfile=OrderFulfillmentSagaActor; actorIdleTimeoutMin=60; actorScanIntervalSec=30; drainRebalancedActors=true; drainOngoingCallTimeoutSec=4; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=false; maxStackDepth=32; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=true; circuitBreakerMaxRequests=1; circuitBreakerTimeoutSec=60',
      },
      {
        label:
          'Reentrancy Stack Depth 48 & Wide Half-Open Circuit Breaker Probe Watch',
        daprActorWorkflowPolicySpec:
          'actorTypeProfile=InventoryReservationActor; actorIdleTimeoutMin=30; actorScanIntervalSec=20; drainRebalancedActors=true; drainOngoingCallTimeoutSec=5; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=true; maxStackDepth=48; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=true; circuitBreakerMaxRequests=6; circuitBreakerTimeoutSec=45',
      },
      {
        label:
          'Drain Timeout >= 8s Placement Disseminate Stream Reset & Outbox Projection Key Mismatch Risk',
        daprActorWorkflowPolicySpec:
          'actorTypeProfile=PaymentSettlementActor; actorIdleTimeoutMin=60; actorScanIntervalSec=30; drainRebalancedActors=true; drainOngoingCallTimeoutSec=15; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=true; maxStackDepth=96; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=false; circuitBreakerMaxRequests=16; circuitBreakerTimeoutSec=10',
      },
    ];

  export function inspectDaprActorPlacementWorkflowResiliencyPolicySpec(
    raw: string | null | undefined,
  ): DaprActorWorkflowPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      actorTypeProfile = '',
    ): DaprActorWorkflowPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      actorTypeProfile,
      actorIdleTimeoutMin: 60,
      actorScanIntervalSec: 30,
      drainRebalancedActors: true,
      drainOngoingCallTimeoutSec: 4,
      placementDisseminateTimeoutSec: 8,
      actorsDisseminateTimeoutSec: 30,
      reentrancyEnabled: false,
      maxStackDepth: 32,
      outboxEnabled: true,
      stateStoreTransactional: true,
      outboxProjectionKeyAligned: true,
      circuitBreakerMaxRequests: 1,
      circuitBreakerTimeoutSec: 60,
      error,
    });

    if (!trimmed) {
      return invalidBase(
        'CNCF Dapr v1.15+ Actor Placement, Workflow & Resiliency policy specification is required.',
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

    const parseBool = (key: string): boolean | null => {
      const v = kv[key];
      if (v === 'true') return true;
      if (v === 'false') return false;
      return null;
    };

    const actorType = kv['actorTypeProfile'] ?? '';
    if (!/^[A-Za-z0-9_.-]{3,80}$/.test(actorType)) {
      return invalidBase(
        'actorTypeProfile must be 3..80 alphanumeric/dot/underscore/hyphen characters.',
      );
    }
    if (actorType.toLowerCase().startsWith('dapr.internal.')) {
      return invalidBase(
        'Reserved prefix "dapr.internal.*" is forbidden for custom actors (HTTP 403 ERR_ACTOR_TYPE_RESERVED; reserved for Dapr workflow engine).',
        actorType,
      );
    }

    const idleMin = Number(kv['actorIdleTimeoutMin']);
    const scanSec = Number(kv['actorScanIntervalSec']);
    if (
      !Number.isInteger(idleMin) ||
      idleMin < 1 ||
      idleMin > 1440 ||
      !Number.isInteger(scanSec) ||
      scanSec < 1 ||
      scanSec >= idleMin * 60
    ) {
      return invalidBase(
        'actorIdleTimeoutMin (1..1440) and actorScanIntervalSec (1..idle*60-1) must be valid integers.',
        actorType,
      );
    }

    const drainEnabled = parseBool('drainRebalancedActors');
    const reentrancy = parseBool('reentrancyEnabled');
    const outbox = parseBool('outboxEnabled');
    const txStore = parseBool('stateStoreTransactional');
    const projAligned = parseBool('outboxProjectionKeyAligned');
    if (
      drainEnabled === null ||
      reentrancy === null ||
      outbox === null ||
      txStore === null ||
      projAligned === null
    ) {
      return invalidBase(
        'drainRebalancedActors, reentrancyEnabled, outboxEnabled, stateStoreTransactional, and outboxProjectionKeyAligned must be explicit booleans.',
        actorType,
      );
    }

    const drainSec = Number(kv['drainOngoingCallTimeoutSec']);
    const placementSec = Number(kv['placementDisseminateTimeoutSec']);
    const actorsDissSec = Number(kv['actorsDisseminateTimeoutSec']);
    if (
      !Number.isInteger(drainSec) ||
      drainSec < 1 ||
      !Number.isInteger(placementSec) ||
      placementSec < 2 ||
      !Number.isInteger(actorsDissSec) ||
      actorsDissSec <= placementSec ||
      drainSec >= actorsDissSec
    ) {
      return invalidBase(
        'Dapr runtime requires integers 1 <= drainOngoingCallTimeoutSec < actorsDisseminateTimeoutSec and placementDisseminateTimeoutSec < actorsDisseminateTimeoutSec.',
        actorType,
      );
    }

    const stackDepth = Number(kv['maxStackDepth']);
    if (!Number.isInteger(stackDepth) || stackDepth < 1 || stackDepth > 128) {
      return invalidBase('maxStackDepth must be an integer in 1..128.', actorType);
    }

    if (outbox && !txStore) {
      return invalidBase(
        'Dapr Transactional Outbox strictly requires a transactional Multi-capable state store (stateStoreTransactional=true).',
        actorType,
      );
    }

    const cbMaxReq = Number(kv['circuitBreakerMaxRequests']);
    const cbTimeout = Number(kv['circuitBreakerTimeoutSec']);
    if (
      !Number.isInteger(cbMaxReq) ||
      cbMaxReq < 1 ||
      cbMaxReq > 64 ||
      !Number.isInteger(cbTimeout) ||
      cbTimeout < 5 ||
      cbTimeout > 600
    ) {
      return invalidBase(
        'circuitBreakerMaxRequests (1..64) and circuitBreakerTimeoutSec (5..600) must be integers.',
        actorType,
      );
    }

    let posture: DaprActorPlacementWorkflowResiliencyPosture =
      'placement-drain-bounded-transactional-outbox-cb-hardened';
    if (
      !drainEnabled ||
      drainSec >= placementSec ||
      (outbox && !projAligned) ||
      (reentrancy && stackDepth > 64)
    ) {
      posture = 'placement-disseminate-reset-or-outbox-projection-mismatch-risk';
    } else if ((reentrancy && stackDepth > 32) || cbMaxReq > 3 || drainSec > placementSec - 3) {
      posture = 'reentrancy-deep-stack-or-wide-cb-halfopen-watch';
    }

    return {
      valid: true,
      posture,
      actorTypeProfile: actorType,
      actorIdleTimeoutMin: idleMin,
      actorScanIntervalSec: scanSec,
      drainRebalancedActors: drainEnabled,
      drainOngoingCallTimeoutSec: drainSec,
      placementDisseminateTimeoutSec: placementSec,
      actorsDisseminateTimeoutSec: actorsDissSec,
      reentrancyEnabled: reentrancy,
      maxStackDepth: stackDepth,
      outboxEnabled: outbox,
      stateStoreTransactional: txStore,
      outboxProjectionKeyAligned: projAligned,
      circuitBreakerMaxRequests: cbMaxReq,
      circuitBreakerTimeoutSec: cbTimeout,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface DaprActorPlacementWorkflowResiliencyPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly DaprActorWorkflowPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          daprActorWorkflowPolicySpec: string,
          analysis: DaprActorWorkflowPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_DAPR_SPEC =
    'actorTypeProfile=OrderFulfillmentSagaActor; actorIdleTimeoutMin=60; actorScanIntervalSec=30; drainRebalancedActors=true; drainOngoingCallTimeoutSec=4; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=false; maxStackDepth=32; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=true; circuitBreakerMaxRequests=1; circuitBreakerTimeoutSec=60';

  let {
    id,
    name,
    value = $bindable(DEFAULT_DAPR_SPEC),
    presets = DEFAULT_DAPR_ACTOR_PLACEMENT_WORKFLOW_RESILIENCY_PRESETS,
    placeholder = DEFAULT_DAPR_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className,
    onchange,
  }: DaprActorPlacementWorkflowResiliencyPolicyInputProps = $props();

  const analysis = $derived(inspectDaprActorPlacementWorkflowResiliencyPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectDaprActorPlacementWorkflowResiliencyPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: DaprActorPlacementWorkflowResiliencyPosture): string {
    if (p === 'placement-drain-bounded-transactional-outbox-cb-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'reentrancy-deep-stack-or-wide-cb-halfopen-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: DaprActorPlacementWorkflowResiliencyPosture): string {
    if (p === 'placement-drain-bounded-transactional-outbox-cb-hardened') {
      return 'DAPR PLACEMENT+OUTBOX HARDENED';
    }
    if (p === 'reentrancy-deep-stack-or-wide-cb-halfopen-watch') {
      return 'REENTRANCY / CB HALF-OPEN WATCH';
    }
    if (p === 'placement-disseminate-reset-or-outbox-projection-mismatch-risk') {
      return 'PLACEMENT STREAM RESET / OUTBOX RISK';
    }
    return 'INVALID DAPR POLICY';
  }
</script>

<div
  class={cn('svadmin-dapr-actor-workflow-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="DaprActorPlacementWorkflowResiliencyPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-dapr-actor-workflow-policy-input-field"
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
      data-testid="svadmin-dapr-actor-workflow-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="CNCF Dapr Actor Placement and Outbox Resiliency presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.daprActorWorkflowPolicySpec)}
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
      actor={analysis.actorTypeProfile} · drain={analysis.drainOngoingCallTimeoutSec}s/{analysis.placementDisseminateTimeoutSec}s · outbox={analysis.outboxEnabled} (keyAligned={analysis.outboxProjectionKeyAligned}) · cb={analysis.circuitBreakerMaxRequests}/{analysis.circuitBreakerTimeoutSec}s
    </p>
  {/if}
</div>
