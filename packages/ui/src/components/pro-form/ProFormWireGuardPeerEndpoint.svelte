<script lang="ts">
  import { untrack } from 'svelte';
  import WireGuardPeerEndpointInput, {
    DEFAULT_WIREGUARD_PEER_ENDPOINT_PRESETS,
    type WireGuardPeerInspectResult,
    type WireGuardPeerPresetOption,
  } from '../WireGuardPeerEndpointInput.svelte';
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

  export interface ProFormWireGuardPeerEndpointProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly WireGuardPeerPresetOption[] | undefined;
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
      | ((peerConfig: string, analysis: WireGuardPeerInspectResult) => void)
      | undefined;
  }

  const DEFAULT_PEER_CONFIG =
    'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=wg-sgp1.mesh.internal:51820; allowedIPs=10.88.12.0/24,fd42:88:12::/64; psk=enabled; keepaliveSec=25';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_PEER_CONFIG),
    presets = DEFAULT_WIREGUARD_PEER_ENDPOINT_PRESETS,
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
  }: ProFormWireGuardPeerEndpointProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentPeerConfig = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_PEER_CONFIG;
    })(),
  );

  function handlePeerChange(
    nextPeerConfig: string,
    analysis: WireGuardPeerInspectResult,
  ): void {
    value = nextPeerConfig;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextPeerConfig);
    onchange?.(nextPeerConfig, analysis);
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
  value={currentPeerConfig}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <WireGuardPeerEndpointInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentPeerConfig}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handlePeerChange}
    />
  {/snippet}
</ProFormFieldShell>
