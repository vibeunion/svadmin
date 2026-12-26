<script lang="ts">
  import { untrack } from 'svelte';
  import NginxUpstreamKeepaliveInput, {
    DEFAULT_NGINX_UPSTREAM_KEEPALIVE_PRESETS,
    type NginxUpstreamKeepaliveInspectResult,
    type NginxUpstreamKeepalivePresetOption,
  } from '../NginxUpstreamKeepaliveInput.svelte';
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

  export interface ProFormNginxUpstreamKeepaliveProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly NginxUpstreamKeepalivePresetOption[] | undefined;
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
      | ((
          config: string,
          analysis: NginxUpstreamKeepaliveInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_CONFIG =
    'upstream=ledger_api_backend; keepalive=64; keepalive_requests=1000; keepalive_timeout=60s; max_fails=3; proxy_http_version=1.1';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_CONFIG),
    presets = DEFAULT_NGINX_UPSTREAM_KEEPALIVE_PRESETS,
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
  }: ProFormNginxUpstreamKeepaliveProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentConfig = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_CONFIG;
    })(),
  );

  function handleConfigChange(
    nextConfig: string,
    analysis: NginxUpstreamKeepaliveInspectResult,
  ): void {
    value = nextConfig;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextConfig);
    onchange?.(nextConfig, analysis);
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
  value={currentConfig}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <NginxUpstreamKeepaliveInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentConfig}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleConfigChange}
    />
  {/snippet}
</ProFormFieldShell>
