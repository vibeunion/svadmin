<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import GravitinoMetalakeFilesetCredentialVendingPolicyInput, {
    DEFAULT_GRAVITINO_METALAKE_FILESET_CREDENTIAL_VENDING_PRESETS,
    inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec,
    type GravitinoMetalakePolicyInspectResult,
    type GravitinoMetalakePolicyPresetOption,
  } from '../GravitinoMetalakeFilesetCredentialVendingPolicyInput.svelte';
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

  export interface ProFormGravitinoMetalakeFilesetCredentialVendingPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly GravitinoMetalakePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowDisabledAuthOwnerlessOrStaticAkskRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: GravitinoMetalakePolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'metalakeProfile=gravitino-ai-lakehouse-prod; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=s3-sts; vendedCredentialTtlSec=1800; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=register-link-v2';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_GRAVITINO_METALAKE_FILESET_CREDENTIAL_VENDING_PRESETS,
    placeholder,
    disallowDisabledAuthOwnerlessOrStaticAkskRisk = false,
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
  }: ProFormGravitinoMetalakeFilesetCredentialVendingPolicyProps = $props();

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
      const res = inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowDisabledAuthOwnerlessOrStaticAkskRisk && res.posture === 'authorization-disabled-passthrough-ownerless-or-static-aksk-risk') {
        return 'Apache Gravitino policy rejects disabled/PassThrough authorization, ownerless metalakes, unconfined fileset locations, or static AKSK secret leakage.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: GravitinoMetalakePolicyInspectResult): void {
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
    <GravitinoMetalakeFilesetCredentialVendingPolicyInput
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
