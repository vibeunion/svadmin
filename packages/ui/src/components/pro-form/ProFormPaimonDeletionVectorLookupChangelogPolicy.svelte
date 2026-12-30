<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import PaimonDeletionVectorLookupChangelogPolicyInput, {
    DEFAULT_PAIMON_DELETION_VECTOR_LOOKUP_CHANGELOG_PRESETS,
    inspectPaimonDeletionVectorLookupChangelogPolicySpec,
    type PaimonDeletionVectorPolicyInspectResult,
    type PaimonDeletionVectorPolicyPresetOption,
  } from '../PaimonDeletionVectorLookupChangelogPolicyInput.svelte';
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

  export interface ProFormPaimonDeletionVectorLookupChangelogPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly PaimonDeletionVectorPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedStopTriggerOrLookupChangelogConflictRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: PaimonDeletionVectorPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'tableProfile=paimon-orders-rt-prod; deletionVectorsEnabled=true; mergeEngine=deduplicate; changelogProducer=lookup; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=10; lookupCacheMaxMemoryMb=512; lookupCacheDiskBounded=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_PAIMON_DELETION_VECTOR_LOOKUP_CHANGELOG_PRESETS,
    placeholder,
    disallowUnboundedStopTriggerOrLookupChangelogConflictRisk = false,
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
  }: ProFormPaimonDeletionVectorLookupChangelogPolicyProps = $props();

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
      const res = inspectPaimonDeletionVectorLookupChangelogPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnboundedStopTriggerOrLookupChangelogConflictRisk && res.posture === 'unbounded-stop-trigger-infinite-lookup-disk-or-changelog-conflict-risk') {
        return 'Apache Paimon policy rejects unbounded INT_MAX sorted-run stop-trigger, infinite disk lookup cache, or incompatible lookup changelog + full-compaction delta commits.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: PaimonDeletionVectorPolicyInspectResult): void {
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
    <PaimonDeletionVectorLookupChangelogPolicyInput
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
