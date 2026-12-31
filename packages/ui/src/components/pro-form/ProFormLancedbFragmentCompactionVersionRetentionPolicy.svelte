<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import LancedbFragmentCompactionVersionRetentionPolicyInput, {
    DEFAULT_LANCEDB_FRAGMENT_COMPACTION_VERSION_RETENTION_PRESETS,
    inspectLancedbFragmentCompactionVersionRetentionPolicySpec,
    type LancedbCompactionPolicyInspectResult,
    type LancedbCompactionPolicyPresetOption,
  } from '../LancedbFragmentCompactionVersionRetentionPolicyInput.svelte';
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

  export interface ProFormLancedbFragmentCompactionVersionRetentionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly LancedbCompactionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowDeleteUnverifiedOrUnstableV23Risk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: LancedbCompactionPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'datasetProfile=lance-rag-embeddings-prod; dataStorageVersion=2.1; targetRowsPerFragment=1048576; materializeDeletionsThreshold=0.10; maxOverlaysPerFragment=8; cleanupOlderThanHours=168; deleteUnverifiedEnabled=false; shallowCloneSourceTagged=true; vectorIndexType=IVF_HNSW_SQ';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_LANCEDB_FRAGMENT_COMPACTION_VERSION_RETENTION_PRESETS,
    placeholder,
    disallowDeleteUnverifiedOrUnstableV23Risk = false,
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
  }: ProFormLancedbFragmentCompactionVersionRetentionPolicyProps = $props();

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
      const res = inspectLancedbFragmentCompactionVersionRetentionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowDeleteUnverifiedOrUnstableV23Risk && res.posture === 'delete-unverified-active-writer-corruption-or-unstable-v23-risk') {
        return 'LanceDB V2 policy rejects delete_unverified=true active-writer corruption, unstable V2.3 storage format, <2h cleanup window, or untagged shallow clones.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: LancedbCompactionPolicyInspectResult): void {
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
    <LancedbFragmentCompactionVersionRetentionPolicyInput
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
