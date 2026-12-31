<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ValkeyMemoryEvictionLuaAclPolicyInput, {
    DEFAULT_VALKEY_MEMORY_EVICTION_LUA_ACL_PRESETS,
    inspectValkeyMemoryEvictionLuaAclPolicySpec,
    type ValkeyMemoryEvictionPolicyInspectResult,
    type ValkeyMemoryEvictionPolicyPresetOption,
  } from '../ValkeyMemoryEvictionLuaAclPolicyInput.svelte';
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

  export interface ProFormValkeyMemoryEvictionLuaAclPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly ValkeyMemoryEvictionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowNoevictionUnlimitedBufferOrLuaRceRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: ValkeyMemoryEvictionPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'clusterProfile=valkey9-session-cache-prod; maxmemoryPolicy=allkeys-lfu; activeDefragIgnoreMb=128; activeDefragThresholdLowerPct=10; replicaOutputBufferHardMb=1024; pubsubOutputBufferHardMb=64; luaEvalScriptingDisabledForApps=true; valkeyVersionCve202549844Patched=true; tlsResp3Enforced=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_VALKEY_MEMORY_EVICTION_LUA_ACL_PRESETS,
    placeholder,
    disallowNoevictionUnlimitedBufferOrLuaRceRisk = false,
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
  }: ProFormValkeyMemoryEvictionLuaAclPolicyProps = $props();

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
      const res = inspectValkeyMemoryEvictionLuaAclPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowNoevictionUnlimitedBufferOrLuaRceRisk && res.posture === 'noeviction-cache-unlimited-buffer-or-cve2025-49844-lua-risk') {
        return 'Valkey policy rejects noeviction cache write-stalls, unlimited (0 MB) replica/pubsub output buffers, <5% defrag thrash, disabled TLS/RESP3, or unpatched CVE-2025-49844 Lua EVAL exposure.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: ValkeyMemoryEvictionPolicyInspectResult): void {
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
    <ValkeyMemoryEvictionLuaAclPolicyInput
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
