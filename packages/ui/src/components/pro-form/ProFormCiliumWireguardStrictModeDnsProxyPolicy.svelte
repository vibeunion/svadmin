<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CiliumWireguardStrictModeDnsProxyPolicyInput, {
    DEFAULT_CILIUM_WIREGUARD_STRICT_MODE_DNS_PROXY_PRESETS,
    inspectCiliumWireguardStrictModeDnsProxyPolicySpec,
    type CiliumWireguardPolicyInspectResult,
    type CiliumWireguardPolicyPresetOption,
  } from '../CiliumWireguardStrictModeDnsProxyPolicyInput.svelte';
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

  export interface ProFormCiliumWireguardStrictModeDnsProxyPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CiliumWireguardPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnencryptedLeakOrDnsStallOrCve202649445Risk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: CiliumWireguardPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'dataplaneProfile=cilium-wg-prod; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=true; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=100; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_CILIUM_WIREGUARD_STRICT_MODE_DNS_PROXY_PRESETS,
    placeholder,
    disallowUnencryptedLeakOrDnsStallOrCve202649445Risk = false,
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
  }: ProFormCiliumWireguardStrictModeDnsProxyPolicyProps = $props();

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
      const res = inspectCiliumWireguardStrictModeDnsProxyPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnencryptedLeakOrDnsStallOrCve202649445Risk && res.posture === 'unencrypted-leak-dns-proxy-10s-stall-or-cve2026-49445-risk') {
        return 'Cilium WireGuard policy rejects unencrypted egress leak, wildcard toFQDNs without world rule, >1500ms L7 DNS proxy stall, or CVE-2026-49445 world-accessible Envoy admin socket.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: CiliumWireguardPolicyInspectResult): void {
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
    <CiliumWireguardStrictModeDnsProxyPolicyInput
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
