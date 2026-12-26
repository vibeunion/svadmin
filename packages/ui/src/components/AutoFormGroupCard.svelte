<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import { ChevronDown, ChevronRight } from '@lucide/svelte';
  import { definedOptions } from '@svadmin/core/options';
  import * as Card from './ui/card/index.js';
  import FieldRenderer from './FieldRenderer.svelte';
  import FormEditableTableField from './FormEditableTableField.svelte';
  import { gridClassFor, isFullWidthField, spanClass, type FormLayoutGroup } from './auto-form-layout.js';
  import { gridColStyle, gridRowStyle, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';
  import type { UploadCancelHandler, UploadHandler } from './file-upload-types.js';
  import { cn } from '../utils.js';

  interface UploadState {
    busy: boolean;
    unresolved: boolean;
  }

  interface Props {
    group: FormLayoutGroup;
    index: number;
    values: Record<string, unknown>;
    errors: Record<string, string | undefined>;
    spanByKey: Map<string, number>;
    isReadonly: boolean;
    fileScopeKey: string | number | object;
    upload?: UploadHandler | undefined;
    cancelUpload?: UploadCancelHandler | undefined;
    collapsible?: boolean | undefined;
    defaultCollapsed?: boolean | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    fields?: Record<
      string,
      Snippet<[{
        field: FieldDefinition;
        value: unknown;
        onchange: (v: unknown) => void;
        disabled: boolean;
        invalid: boolean;
      }]>
    > | undefined;
    fieldRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void }]> | undefined;
    groupExtra?: Snippet<[{ group: FormLayoutGroup; index: number }]> | undefined;
    errorDisplay?: 'inline' | 'popover' | undefined;
    fieldChange: (key: string) => (value: unknown) => void;
    fieldErrorId: (key: string) => string;
    onUploadStateChange: (key: string, state: UploadState) => void;
  }

  let {
    group,
    index,
    values,
    errors,
    spanByKey,
    isReadonly,
    fileScopeKey,
    upload,
    cancelUpload,
    collapsible = false,
    defaultCollapsed = false,
    grid = false,
    rowProps,
    colProps,
    fields,
    fieldRenderer,
    groupExtra,
    errorDisplay = 'inline',
    fieldChange,
    fieldErrorId,
    onUploadStateChange,
  }: Props = $props();

  const isCollapsible = $derived(group.collapsible ?? collapsible);
  let collapsed = $state(false);
  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      collapsed = group.defaultCollapsed ?? defaultCollapsed;
    }
  });
</script>

<Card.Root class="border-border/40 shadow-sm" data-svadmin-form-group={group.name || String(index)}>
  {#if group.name || groupExtra}
    <Card.Header class="flex flex-row items-center justify-between gap-2">
      <div class="min-w-0 flex-1">
        {#if group.name}
          {#if isCollapsible}
            <button
              type="button"
              class="flex w-full items-center gap-2 text-start"
              aria-expanded={!collapsed}
              data-svadmin-group-toggle={group.name}
              onclick={() => { collapsed = !collapsed; }}
            >
              {#if collapsed}
                <ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              {:else}
                <ChevronDown class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              {/if}
              <Card.Title class="text-lg">{group.name}</Card.Title>
            </button>
          {:else}
            <Card.Title class="text-lg">{group.name}</Card.Title>
          {/if}
        {/if}
        {#if group.description}<p class="text-[11px] text-muted-foreground">{group.description}</p>{/if}
      </div>
      {#if groupExtra}
        <div class="shrink-0">{@render groupExtra({ group, index })}</div>
      {/if}
    </Card.Header>
  {/if}
  {#if !isCollapsible || !collapsed}
    <Card.Content class="px-4 sm:px-6 pb-4 sm:pb-6 pt-0">
      <div
        class={cn(grid ? 'grid grid-cols-24 gap-4' : gridClassFor(group.columns), 'group-data-[form-layout=inline]/form:flex group-data-[form-layout=inline]/form:flex-wrap group-data-[form-layout=inline]/form:items-end group-data-[form-layout=inline]/form:gap-[var(--svadmin-space-3)]')}
        style={grid ? gridRowStyle(rowProps) : undefined}
        data-svadmin-form-grid
        data-grid={grid ? 'true' : undefined}
        data-columns={group.columns}
      >
        {#each group.fields as field (field.key)}
          {@const customField = fields?.[field.key]}
          <div
            data-svadmin-form-field
            data-svadmin-field-key={field.key}
            data-svadmin-field={field.key}
            data-svadmin-field-type={field.type}
            style={grid ? (gridColStyle(field.colProps ?? colProps) ?? 'grid-column: span 24 / span 24;') : undefined}
            class={cn('relative group-data-[form-layout=inline]/form:flex-[0_1_auto] [[data-form-layout=horizontal]_&>div:not([data-svadmin-field-error])]:grid [[data-form-layout=horizontal]_&>div:not([data-svadmin-field-error])]:grid-cols-[minmax(5.5rem,var(--svadmin-form-label-width,7.5rem))_minmax(0,1fr)] [[data-form-layout=horizontal]_&>div:not([data-svadmin-field-error])]:items-start [[data-form-layout=horizontal]_&>div:not([data-svadmin-field-error])]:gap-x-[var(--svadmin-space-3)] [[data-form-layout=horizontal]_&>div:not([data-svadmin-field-error])]:gap-y-[var(--svadmin-space-2)] [[data-form-layout=horizontal][data-label-align=right]_&_label]:justify-end [[data-form-layout=horizontal][data-label-align=right]_&_label]:text-end', !grid && group.columns > 1 && isFullWidthField(field) && 'col-span-full', !grid && spanClass(spanByKey.get(field.key)), !!errors[field.key] && 'border-destructive')}
          >
            {#if customField}
              {@render customField({
                field,
                value: values[field.key],
                onchange: fieldChange(field.key),
                disabled: isReadonly,
                invalid: !!errors[field.key],
              })}
            {:else if fieldRenderer}
              {@render fieldRenderer({ field, value: values[field.key], onchange: fieldChange(field.key) })}
            {:else if (field.type as string) === 'editable-table'}
              <FormEditableTableField
                {field}
                value={values[field.key]}
                onchange={fieldChange(field.key)}
                disabled={isReadonly}
                invalid={!!errors[field.key]}
              />
            {:else}
              <FieldRenderer
                {field}
                value={values[field.key]}
                onchange={fieldChange(field.key)}
                invalid={!!errors[field.key]}
                {...definedOptions({ errorId: errors[field.key] ? fieldErrorId(field.key) : undefined })}
                disabled={isReadonly}
                fileReferenceMode
                {fileScopeKey}
                {...definedOptions({ upload, cancelUpload })}
                onUploadStateChange={(state: UploadState) => onUploadStateChange(field.key, state)}
              />
            {/if}
            {#if errors[field.key]}
              <p id={fieldErrorId(field.key)} data-svadmin-field-error data-error-mode={errorDisplay} class={errorDisplay === 'popover' ? 'pointer-events-none absolute end-0 -top-1 z-20 max-w-[16rem] truncate rounded border border-destructive/40 bg-popover px-2 py-0.5 text-xs text-destructive shadow-md' : 'mt-1 min-h-5 text-[0.8125rem] leading-[1.667] text-destructive'} role="alert" aria-live="polite">{errors[field.key]}</p>
            {/if}
          </div>
        {/each}
      </div>
    </Card.Content>
  {/if}
</Card.Root>
