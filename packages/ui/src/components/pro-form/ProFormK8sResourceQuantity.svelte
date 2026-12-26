<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import K8sResourceQuantityInput, {
    DEFAULT_K8S_RESOURCE_QUANTITY_PRESETS,
    type K8sResourceQuantityKind,
    type K8sResourceQuantityParseResult,
    type K8sResourceQuantityPresetOption,
  } from '../K8sResourceQuantityInput.svelte';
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

  export interface ProFormK8sResourceQuantityProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    resourceKind?: K8sResourceQuantityKind | undefined;
    presets?: readonly K8sResourceQuantityPresetOption[] | undefined;
    placeholder?: string | undefined;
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
      | ((quantity: string, analysis: K8sResourceQuantityParseResult) => void)
      | undefined;
  }

  const DEFAULT_QTY = '2Gi';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_QTY),
    resourceKind = 'memory',
    presets = DEFAULT_K8S_RESOURCE_QUANTITY_PRESETS,
    placeholder,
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
  }: ProFormK8sResourceQuantityProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentQty = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_QTY;
    })(),
  );

  function handleQtyChange(
    nextQty: string,
    analysis: K8sResourceQuantityParseResult,
  ): void {
    value = nextQty;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextQty);
    onchange?.(nextQty, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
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
  value={currentQty}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <K8sResourceQuantityInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentQty}
      {resourceKind}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Kubernetes resource quantity'}
      onchange={handleQtyChange}
    />
  {/snippet}
</ProFormFieldShell>
