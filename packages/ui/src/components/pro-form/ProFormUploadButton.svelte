<script lang="ts">
  import FileUpload from '../FileUpload.svelte';
  import type { UploadHandler, UploadItem } from '../file-upload-types.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    fileList?: UploadItem[] | undefined;
    accept?: string | undefined;
    multiple?: boolean | undefined;
    maxFiles?: number | undefined;
    upload?: UploadHandler | undefined;
    action?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((items: UploadItem[]) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    fileList = $bindable<UploadItem[]>([]),
    accept = '',
    multiple = false,
    maxFiles,
    upload,
    action,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const currentList = $derived<UploadItem[]>(
    (() => {
      const raw = name && ctx ? ctx.getValue(name) : fileList;
      return Array.isArray(raw) ? (raw as UploadItem[]) : [];
    })(),
  );

  function updateValue(next: UploadItem[]): void {
    fileList = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentList}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <FileUpload
      id={controlId}
      {name}
      {accept}
      {multiple}
      {maxFiles}
      {upload}
      {action}
      disabled={fieldDisabled}
      {invalid}
      drag={false}
      fileList={currentList}
      onchange={updateValue}
    />
  {/snippet}
  {#snippet renderReadonly({ value: list })}
    {@const items = Array.isArray(list) ? (list as UploadItem[]) : []}
    <span>{items.length > 0 ? items.map((i) => i.file?.name ?? i.id).join(', ') : '—'}</span>
  {/snippet}
</ProFormFieldShell>
