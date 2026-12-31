<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import DaprActorPlacementWorkflowResiliencyPolicyInput, {
    DEFAULT_DAPR_ACTOR_PLACEMENT_WORKFLOW_RESILIENCY_PRESETS,
    inspectDaprActorPlacementWorkflowResiliencyPolicySpec,
    type DaprActorWorkflowPolicyInspectResult,
    type DaprActorWorkflowPolicyPresetOption,
  } from '../DaprActorPlacementWorkflowResiliencyPolicyInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormDaprActorPlacementWorkflowResiliencyPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly DaprActorWorkflowPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowPlacementStreamResetOrOutboxProjectionMismatchRisk?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((spec: string, analysis: DaprActorWorkflowPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'actorTypeProfile=OrderFulfillmentSagaActor; actorIdleTimeoutMin=60; actorScanIntervalSec=30; drainRebalancedActors=true; drainOngoingCallTimeoutSec=4; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=false; maxStackDepth=32; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=true; circuitBreakerMaxRequests=1; circuitBreakerTimeoutSec=60';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_DAPR_ACTOR_PLACEMENT_WORKFLOW_RESILIENCY_PRESETS,
    placeholder,
    disallowPlacementStreamResetOrOutboxProjectionMismatchRisk = false,
    required,
    rules,
    readonly = false,
    disabled = false,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormDaprActorPlacementWorkflowResiliencyPolicyProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentSpec = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_SPEC;
    })(),
  );

  const builtinPolicyRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectDaprActorPlacementWorkflowResiliencyPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowPlacementStreamResetOrOutboxProjectionMismatchRisk && res.posture === 'placement-disseminate-reset-or-outbox-projection-mismatch-risk') {
        return 'CNCF Dapr v1.15+ policy rejects drainOngoingCallTimeout >= placementDisseminateTimeout (8s) gRPC stream resets or Outbox projection key mismatches.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: DaprActorWorkflowPolicyInspectResult): void {
    value = nextSpec;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextSpec);
    onchange?.(nextSpec, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  rules={mergedRules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentSpec}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <DaprActorPlacementWorkflowResiliencyPolicyInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentSpec}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleSpecChange}
    />
  {/snippet}
</ProFormFieldShell>
