<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import NvidiaDynamoDisaggregatedKvRouterPolicyInput, {
    DEFAULT_NVIDIA_DYNAMO_DISAGGREGATED_KV_ROUTER_PRESETS,
    inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec,
    type NvidiaDynamoKvRouterInspectResult,
    type NvidiaDynamoKvRouterPresetOption,
  } from '../NvidiaDynamoDisaggregatedKvRouterPolicyInput.svelte';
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

  export interface ProFormNvidiaDynamoDisaggregatedKvRouterPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly NvidiaDynamoKvRouterPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowTcpFallbackOrDecodeKvReuseUndercountRisk?: boolean | undefined;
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
    onchange?:
      | ((spec: string, analysis: NvidiaDynamoKvRouterInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'routerProfile=dynamo-pd-deepseek-v3-prod; nixlTransportBackend=ucx_rdma; kvOverlapScoreCredit=1.0; routerQueueThreshold=16; kvTransferTimeoutMs=30000; predictedTtlSec=5; disableAssumeKvReuseOnDecode=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_NVIDIA_DYNAMO_DISAGGREGATED_KV_ROUTER_PRESETS,
    placeholder,
    disallowTcpFallbackOrDecodeKvReuseUndercountRisk = false,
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
  }: ProFormNvidiaDynamoDisaggregatedKvRouterPolicyProps = $props();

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
      const res = inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowTcpFallbackOrDecodeKvReuseUndercountRisk && res.posture === 'tcp-fallback-or-decode-kv-reuse-undercount-risk') {
        return 'NVIDIA Dynamo KV router policy rejects silent TCP fallback, decode KV reuse block undercounting, or excessive transfer timeouts.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: NvidiaDynamoKvRouterInspectResult): void {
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
    <NvidiaDynamoDisaggregatedKvRouterPolicyInput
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
