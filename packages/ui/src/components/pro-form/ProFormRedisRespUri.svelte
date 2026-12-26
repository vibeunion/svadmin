<script lang="ts">
  import { untrack } from 'svelte';
  import RedisRespUriInput, {
    DEFAULT_REDIS_RESP_URI_PRESETS,
    type RedisRespUriInspectResult,
    type RedisRespUriPresetOption,
  } from '../RedisRespUriInput.svelte';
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

  export interface ProFormRedisRespUriProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly RedisRespUriPresetOption[] | undefined;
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
      | ((uri: string, analysis: RedisRespUriInspectResult) => void)
      | undefined;
  }

  const DEFAULT_REDIS_URI =
    'rediss://svc_ledger@cache-eu1.corp.internal:6379/0?protocol=3';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_REDIS_URI),
    presets = DEFAULT_REDIS_RESP_URI_PRESETS,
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
  }: ProFormRedisRespUriProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentUri = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_REDIS_URI;
    })(),
  );

  function handleUriChange(
    nextUri: string,
    analysis: RedisRespUriInspectResult,
  ): void {
    value = nextUri;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextUri);
    onchange?.(nextUri, analysis);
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
  value={currentUri}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <RedisRespUriInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentUri}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Redis RESP connection URI'}
      onchange={handleUriChange}
    />
  {/snippet}
</ProFormFieldShell>
