<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { schemaEnumIndex as enumIndex, schemaEnumToken, schemaEnumValue as enumValue } from '../beta-schema-columns.js';
  import type { JsonSchema } from '../json-schema-form-helpers.js';

  interface Props {
    id: string;
    path: string[];
    fieldKey: string;
    title: string;
    node: JsonSchema;
    type: string | undefined;
    current: unknown;
    options: JsonSchema['enum'];
    fieldLocked: boolean;
    fieldRequired: boolean;
    error: boolean;
    errorId?: string | undefined;
    descriptionId?: string | undefined;
    errorText: string;
    useEnumPrefix: boolean;
    onWritePath: (path: string[], next: unknown) => void;
    onWriteNumber: (path: string[], input: HTMLInputElement) => void;
  }

  let {
    id,
    path,
    fieldKey,
    title,
    node,
    type,
    current,
    options,
    fieldLocked,
    fieldRequired,
    error,
    errorId,
    descriptionId,
    errorText,
    useEnumPrefix,
    onWritePath,
    onWriteNumber,
  }: Props = $props();

  const i18n = useTranslation();
  const enumToken = (index: number): string => schemaEnumToken(index, useEnumPrefix);
  const describedBy = $derived([descriptionId, errorId].filter(Boolean).join(' ') || undefined);
</script>

<div class="space-y-1" data-svadmin-field data-svadmin-field-key={fieldKey}>
  <label for={id} class="block font-medium text-foreground">
    {title}{#if fieldRequired}<span class="text-destructive">*</span>{/if}
  </label>
  {#if node.description}
    <p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>
  {/if}
  {#if options}
    <select
      {id}
      name={fieldKey}
      disabled={fieldLocked}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      required={fieldRequired}
      value={enumIndex(current, options) < 0 ? '' : enumToken(enumIndex(current, options))}
      onchange={(event) => onWritePath(path, enumValue(event.currentTarget.value, options))}
      class="svadmin-select"
      data-size="compact"
    >
      <option value="">{i18n.t('common.selectOption')}</option>
      {#each options as option, index (index)}
        <option value={enumToken(index)}>{String(option)}</option>
      {/each}
    </select>
  {:else if node.type === 'null'}
    <input {id} disabled={fieldLocked} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} type="text" value="null" readonly />
  {:else if type === 'boolean'}
    <input
      {id}
      name={fieldKey}
      disabled={fieldLocked}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      type="checkbox"
      checked={Boolean(current)}
      onchange={(event) => onWritePath(path, event.currentTarget.checked)}
    />
  {:else if type === 'number' || type === 'integer'}
    <input
      {id}
      name={fieldKey}
      disabled={fieldLocked}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      type="number"
      step={type === 'integer' ? 1 : 'any'}
      min={node.minimum}
      max={node.maximum}
      required={fieldRequired}
      value={current == null ? '' : String(current)}
      oninput={(event) => onWriteNumber(path, event.currentTarget)}
      class="svadmin-select"
      data-size="compact"
    />
  {:else}
    <input
      {id}
      name={fieldKey}
      disabled={fieldLocked}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={describedBy}
      type="text"
      minlength={node.minLength}
      maxlength={node.maxLength}
      required={fieldRequired}
      value={String(current ?? '')}
      oninput={(event) => onWritePath(path, event.currentTarget.value)}
      class="svadmin-select"
      data-size="compact"
    />
  {/if}
  {#if error}
    <p id={errorId} class="text-destructive text-[11px]">{errorText}</p>
  {/if}
</div>
