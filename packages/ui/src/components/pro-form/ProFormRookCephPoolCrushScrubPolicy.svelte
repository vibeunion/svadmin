<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import RookCephPoolCrushScrubPolicyInput, {
    DEFAULT_ROOK_CEPH_POOL_CRUSH_SCRUB_PRESETS,
    inspectRookCephPoolCrushScrubPolicySpec,
    type RookCephPoolCrushScrubInspectResult,
    type RookCephPoolCrushScrubPresetOption,
  } from '../RookCephPoolCrushScrubPolicyInput.svelte';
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

  export interface ProFormRookCephPoolCrushScrubPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly RookCephPoolCrushScrubPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowMinSize1OrUnboundedScrubRisk?: boolean | undefined;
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
      | ((rookCephSpec: string, analysis: RookCephPoolCrushScrubInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'poolName=rbd-nvme-prod; replicaSize=3; minSize=2; failureDomain=zone; pgAutoscaleMode=on; deepScrubIntervalHours=168';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_ROOK_CEPH_POOL_CRUSH_SCRUB_PRESETS,
    placeholder,
    disallowMinSize1OrUnboundedScrubRisk = false,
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
  }: ProFormRookCephPoolCrushScrubPolicyProps = $props();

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

  const builtinRookCephRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectRookCephPoolCrushScrubPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Rook-Ceph CRUSH & scrub policy spec.';
      }
      if (
        disallowMinSize1OrUnboundedScrubRisk &&
        res.posture === 'minsize1-splitbrain-or-no-scrub-risk'
      ) {
        return 'Rook-Ceph pool policy rejects replicaSize<3, minSize<2, failureDomain=osd, pgAutoscaleMode=off, or >720h deep scrub interval.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinRookCephRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: RookCephPoolCrushScrubInspectResult,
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
    <RookCephPoolCrushScrubPolicyInput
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
