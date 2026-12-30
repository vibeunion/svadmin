<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OpensearchOnDiskVectorRemoteStorePolicyInput, {
    DEFAULT_OPENSEARCH_ON_DISK_VECTOR_REMOTE_STORE_PRESETS,
    inspectOpensearchOnDiskVectorRemoteStorePolicySpec,
    type OpensearchOnDiskVectorPolicyInspectResult,
    type OpensearchOnDiskVectorPolicyPresetOption,
  } from '../OpensearchOnDiskVectorRemoteStorePolicyInput.svelte';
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

  export interface ProFormOpensearchOnDiskVectorRemoteStorePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpensearchOnDiskVectorPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedInMemoryKnnOrDisabledRemoteStoreRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: OpensearchOnDiskVectorPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'indexClusterProfile=opensearch-vector-rag-prod; vectorMemoryMode=on_disk; compressionLevel=16x; rescoreOversampleFactor=3.0; remoteStoreEnabled=true; segmentReplicationEnabled=true; maxRemoteStoreLagSec=15; knnCircuitBreakerLimitPct=50';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_OPENSEARCH_ON_DISK_VECTOR_REMOTE_STORE_PRESETS,
    placeholder,
    disallowUnboundedInMemoryKnnOrDisabledRemoteStoreRisk = false,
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
  }: ProFormOpensearchOnDiskVectorRemoteStorePolicyProps = $props();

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
      const res = inspectOpensearchOnDiskVectorRemoteStorePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnboundedInMemoryKnnOrDisabledRemoteStoreRisk && res.posture === 'unbounded-inmemory-knn-breaker-or-disabled-remote-store-risk') {
        return 'OpenSearch policy rejects uncompressed in_memory Faiss indices, >80% k-NN off-heap circuit breaker caps, >120s remote segment lag, or disabled remote-backed storage.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: OpensearchOnDiskVectorPolicyInspectResult): void {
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
    <OpensearchOnDiskVectorRemoteStorePolicyInput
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
