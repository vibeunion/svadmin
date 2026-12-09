<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import FieldRenderer from '../FieldRenderer.svelte';
  import { buildBetaFieldDefinition, type BetaSchemaFormSetMeta } from '../beta-schema-columns.js';
  import type { ProFormInstance } from './pro-form-context.svelte.js';

  interface Props {
    id: string;
    path: string[];
    fieldKey: string;
    title: string;
    current: unknown;
    currentRoot: Record<string, unknown>;
    fieldLocked: boolean;
    formSetMeta: BetaSchemaFormSetMeta;
    schemaFormApi: ProFormInstance;
    onWritePath: (path: string[], next: unknown) => void;
  }

  let {
    id,
    path,
    fieldKey,
    title,
    current,
    currentRoot,
    fieldLocked,
    formSetMeta,
    schemaFormApi,
    onWritePath,
  }: Props = $props();

  const tupleVal = $derived(Array.isArray(current) ? current : []);
</script>

<fieldset disabled={fieldLocked} data-svadmin-schema-formset={fieldKey} class="space-y-1.5 rounded-md border border-border/60 p-3">
  <legend class="px-1 text-xs font-medium text-foreground">{title}</legend>
  <div class="flex flex-wrap items-start gap-2">
    {#each formSetMeta.columns as setCol, setIdx (setIdx)}
      {@const setColFp = typeof setCol.fieldProps === 'function' ? setCol.fieldProps(schemaFormApi, { entity: currentRoot, rowKey: `${fieldKey}.${setIdx}` }) : (setCol.fieldProps ?? {})}
      {@const setFieldDef = buildBetaFieldDefinition({
        fieldKey: `${fieldKey}.${setIdx}`,
        title: setCol.title ?? setCol.label ?? String(setIdx),
        valueType: setCol.valueType ?? 'text',
        required: Boolean(setCol.required || setCol.formItemProps?.required),
        description: setCol.description ?? setCol.tooltip,
        placeholder: setCol.placeholder,
        valueEnum: setCol.valueEnum,
        column: setCol,
        resolvedFieldProps: setColFp,
      })}
      <div class="min-w-28 flex-1">
        <FieldRenderer
          id={`${id}-set-${setIdx}`}
          field={setFieldDef}
          value={tupleVal[setIdx]}
          disabled={fieldLocked || Boolean(setCol.readonly)}
          nativeSubmit={false}
          fieldProps={setColFp}
          {...definedOptions({
            request: setCol.request,
            params: setCol.params,
            dependencies: setCol.dependencies?.map((d) => (Array.isArray(d) ? d.map(String).join('.') : String(d))),
          })}
          onchange={(nextVal: unknown) => {
            const nextTuple = [...tupleVal];
            nextTuple[setIdx] = nextVal === null ? undefined : nextVal;
            onWritePath(path, nextTuple);
          }}
        />
      </div>
    {/each}
  </div>
</fieldset>
