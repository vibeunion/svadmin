<script lang="ts">
  import { untrack } from 'svelte';
  import PgBouncerPoolConfigInput, {
    DEFAULT_PGBOUNCER_POOL_CONFIG_PRESETS,
    type PgBouncerPoolConfigInspectResult,
    type PgBouncerPoolConfigPresetOption,
  } from '../PgBouncerPoolConfigInput.svelte';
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

  export interface ProFormPgBouncerPoolConfigProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly PgBouncerPoolConfigPresetOption[] | undefined;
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
      | ((config: string, analysis: PgBouncerPoolConfigInspectResult) => void)
      | undefined;
  }

  const DEFAULT_CONFIG =
    'pool_mode=transaction; max_client_conn=2000; default_pool_size=40; max_prepared_statements=200; server_tls_sslmode=verify-full';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_CONFIG),
    presets = DEFAULT_PGBOUNCER_POOL_CONFIG_PRESETS,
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
  }: ProFormPgBouncerPoolConfigProps = $props();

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
    analysis: PgBouncerPoolConfigInspectResult,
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
    <PgBouncerPoolConfigInput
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
