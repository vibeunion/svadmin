<script lang="ts">
  import { untrack } from 'svelte';
  import KyvernoClusterPolicyInput, {
    DEFAULT_KYVERNO_CLUSTER_POLICY_PRESETS,
    type KyvernoClusterPolicyInspectResult,
    type KyvernoClusterPolicyPresetOption,
  } from '../KyvernoClusterPolicyInput.svelte';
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

  export interface ProFormKyvernoClusterPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KyvernoClusterPolicyPresetOption[] | undefined;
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
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((policy: string, analysis: KyvernoClusterPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_POLICY =
    'policy=require-non-root-digests; validationFailureAction=Enforce; failurePolicy=Fail; background=true; excludeNamespaces=kube-system';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_POLICY),
    presets = DEFAULT_KYVERNO_CLUSTER_POLICY_PRESETS,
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
    fieldProps,
    onchange,
  }: ProFormKyvernoClusterPolicyProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentPolicy = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_POLICY;
    })(),
  );

  function handlePolicyChange(
    nextPolicy: string,
    analysis: KyvernoClusterPolicyInspectResult,
  ): void {
    value = nextPolicy;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextPolicy);
    onchange?.(nextPolicy, analysis);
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
  {fieldProps}
  value={currentPolicy}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <KyvernoClusterPolicyInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentPolicy}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handlePolicyChange}
    />
  {/snippet}
</ProFormFieldShell>
