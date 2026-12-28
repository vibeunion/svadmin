<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import VeleroClusterBackupSchedulePolicyInput, {
    DEFAULT_VELERO_CLUSTER_BACKUP_SCHEDULE_PRESETS,
    inspectVeleroClusterBackupSchedulePolicySpec,
    type VeleroClusterBackupScheduleInspectResult,
    type VeleroClusterBackupSchedulePresetOption,
  } from '../VeleroClusterBackupSchedulePolicyInput.svelte';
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

  export interface ProFormVeleroClusterBackupSchedulePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly VeleroClusterBackupSchedulePresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnlockedOrUnmovedSnapshotRisk?: boolean | undefined;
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
      | ((
          veleroSpec: string,
          analysis: VeleroClusterBackupScheduleInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'scheduleName=prod-cluster-hourly-dr; csiSnapshotDataMover=velero-kopia; ttlHours=720; rpoTargetMinutes=60; defaultVolumesToFsBackup=false; immutableObjectLockRequired=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_VELERO_CLUSTER_BACKUP_SCHEDULE_PRESETS,
    placeholder,
    disallowUnlockedOrUnmovedSnapshotRisk = false,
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
  }: ProFormVeleroClusterBackupSchedulePolicyProps = $props();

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

  const builtinVeleroRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectVeleroClusterBackupSchedulePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Velero cluster backup schedule policy spec.';
      }
      if (
        disallowUnlockedOrUnmovedSnapshotRisk &&
        res.posture === 'ransomware-unlocked-or-unmoved-snapshot-risk'
      ) {
        return 'Velero DR policy requires immutableObjectLockRequired=true, active CSI Data-Mover, and >=168h TTL.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinVeleroRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: VeleroClusterBackupScheduleInspectResult,
  ): void {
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
    <VeleroClusterBackupSchedulePolicyInput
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
