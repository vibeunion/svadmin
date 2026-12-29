<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import VespaHybridHnswProtonFeedBlockPolicyInput, {
    DEFAULT_VESPA_HYBRID_HNSW_PROTON_FEED_BLOCK_PRESETS,
    inspectVespaHybridHnswProtonFeedBlockPolicySpec,
    type VespaHybridHnswProtonInspectResult,
    type VespaHybridHnswProtonPresetOption,
  } from '../VespaHybridHnswProtonFeedBlockPolicyInput.svelte';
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

  export interface ProFormVespaHybridHnswProtonFeedBlockPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly VespaHybridHnswProtonPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowProtonFeedExhaustionOrUnfilteredAnnRisk?: boolean | undefined;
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
      | ((vespaSpec: string, analysis: VespaHybridHnswProtonInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'rankProfile=hybrid-bm25-hnsw-prod; tensorCellPrecision=bfloat16; hnswMaxLinksPerNode=16; diskFeedBlockLimit=0.75; memoryFeedBlockLimit=0.80; targetHitsPerNode=100; enforceTenantFilterFirstAnn=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_VESPA_HYBRID_HNSW_PROTON_FEED_BLOCK_PRESETS,
    placeholder,
    disallowProtonFeedExhaustionOrUnfilteredAnnRisk = false,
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
  }: ProFormVespaHybridHnswProtonFeedBlockPolicyProps = $props();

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
      const res = inspectVespaHybridHnswProtonFeedBlockPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowProtonFeedExhaustionOrUnfilteredAnnRisk && res.posture === 'proton-feed-exhaustion-or-unfiltered-ann-risk') {
        return 'Vespa Proton policy rejects feed-block headroom exhaustion or unfiltered multi-tenant ANN search risk.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: VespaHybridHnswProtonInspectResult): void {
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
    <VespaHybridHnswProtonFeedBlockPolicyInput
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
