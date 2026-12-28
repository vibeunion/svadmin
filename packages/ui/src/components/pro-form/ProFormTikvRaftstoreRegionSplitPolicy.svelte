<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import TikvRaftstoreRegionSplitPolicyInput, {
    DEFAULT_TIKV_RAFTSTORE_REGION_SPLIT_PRESETS,
    inspectTikvRaftstoreRegionSplitPolicySpec,
    type TikvRaftstoreRegionSplitInspectResult,
    type TikvRaftstoreRegionSplitPresetOption,
  } from '../TikvRaftstoreRegionSplitPolicyInput.svelte';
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

  export interface ProFormTikvRaftstoreRegionSplitPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly TikvRaftstoreRegionSplitPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnhibernatedOrCompactionStallRisk?: boolean | undefined;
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
      | ((tikvSpec: string, analysis: TikvRaftstoreRegionSplitInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'keyspaceCluster=tidb-ledger-prod; regionSplitSizeMb=96; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=5000; flowControlHardPendingCompactionGb=256';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_TIKV_RAFTSTORE_REGION_SPLIT_PRESETS,
    placeholder,
    disallowUnhibernatedOrCompactionStallRisk = false,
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
  }: ProFormTikvRaftstoreRegionSplitPolicyProps = $props();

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

  const builtinTikvRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectTikvRaftstoreRegionSplitPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid TiKV Raftstore region-split policy spec.';
      }
      if (
        disallowUnhibernatedOrCompactionStallRisk &&
        res.posture === 'unhibernated-hotspot-or-compaction-stall-risk'
      ) {
        return 'TiKV policy rejects hibernateRegions=false, raftStoreThreads<2, regionSplitSizeMb>384, or >30s coprocessor read timeout.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinTikvRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: TikvRaftstoreRegionSplitInspectResult,
  ): void {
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
    <TikvRaftstoreRegionSplitPolicyInput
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
