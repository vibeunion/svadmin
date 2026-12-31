<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KubevirtLiveMigrationNumaHugepagesPolicyInput, {
    DEFAULT_KUBEVIRT_LIVE_MIGRATION_NUMA_HUGEPAGES_PRESETS,
    inspectKubevirtLiveMigrationNumaHugepagesPolicySpec,
    type KubevirtLiveMigrationPolicyInspectResult,
    type KubevirtLiveMigrationPolicyPresetOption,
  } from '../KubevirtLiveMigrationNumaHugepagesPolicyInput.svelte';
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

  export interface ProFormKubevirtLiveMigrationNumaHugepagesPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KubevirtLiveMigrationPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowBridgeUnboundedNicOrPlaintextTlsRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: KubevirtLiveMigrationPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'migrationPolicyProfile=kubevirt-ai-vgpu-prod; parallelMigrationsPerCluster=5; parallelOutboundMigrationsPerNode=2; bandwidthPerMigrationMiB=512; completionTimeoutPerGiBSec=150; allowAutoConverge=true; allowPostCopy=false; unprivilegedUserfaultfdEnabled=true; numaGuestMappingPassthrough=true; dedicatedCpuPlacement=true; hugepagesPageSize=1Gi; podNetworkBinding=masquerade; disableMigrationTls=false';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_KUBEVIRT_LIVE_MIGRATION_NUMA_HUGEPAGES_PRESETS,
    placeholder,
    disallowBridgeUnboundedNicOrPlaintextTlsRisk = false,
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
  }: ProFormKubevirtLiveMigrationNumaHugepagesPolicyProps = $props();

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
      const res = inspectKubevirtLiveMigrationNumaHugepagesPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowBridgeUnboundedNicOrPlaintextTlsRisk && res.posture === 'bridge-non-migratable-unbounded-nic-or-plaintext-tls-risk') {
        return 'CNCF KubeVirt policy rejects non-migratable bridge bindings, unbounded 0Mi migration bandwidth, or disabled migration TLS.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: KubevirtLiveMigrationPolicyInspectResult): void {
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
    <KubevirtLiveMigrationNumaHugepagesPolicyInput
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
