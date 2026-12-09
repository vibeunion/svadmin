<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    selectRecursiveOneOfBranch,
    switchRecursiveOneOfBranch,
    type RecursiveSchemaFormNode,
  } from '../enterprise/recursive-schema-form.js';
  import {
    mergeDefaults,
    oneOfOptionIndex,
    parseOneOfToken,
    recordValue,
    type JsonSchema,
  } from '../json-schema-form-helpers.js';

  type OneOfNode = Extract<RecursiveSchemaFormNode, { kind: 'oneOf' }>;

  interface Props {
    id: string;
    path: string[];
    title: string;
    node: JsonSchema;
    oneOf: OneOfNode;
    current: unknown;
    required: boolean;
    fieldLocked: boolean;
    fieldRequired: boolean;
    selectorLocked: boolean;
    selectionError: boolean;
    descriptionId?: string | undefined;
    canEdit: boolean;
    onWritePath: (path: string[], next: unknown) => void;
    renderChildField: Snippet<[JsonSchema, RecursiveSchemaFormNode | undefined, string[], string, boolean]>;
  }

  let {
    id,
    path,
    title,
    node,
    oneOf,
    current,
    required,
    fieldLocked,
    fieldRequired,
    selectorLocked,
    selectionError,
    descriptionId,
    canEdit,
    onWritePath,
    renderChildField,
  }: Props = $props();

  const i18n = useTranslation();
  const oneOfSelection = $derived(selectRecursiveOneOfBranch(oneOf, current));
  const branchIndex = $derived(typeof oneOfSelection === 'number' ? oneOfSelection : -1);
  const branchSchema = $derived(branchIndex >= 0 ? node.oneOf?.[branchIndex] : undefined);
  const branchCompiled = $derived(branchIndex >= 0 ? oneOf.branches[branchIndex] : undefined);
  const oneOfValue = $derived(recordValue(current, oneOf.propertyName));
  const selectorId = $derived(`${id}:branch`);
</script>

<fieldset disabled={fieldLocked} aria-describedby={[descriptionId, selectionError ? `${selectorId}:error` : undefined].filter(Boolean).join(' ') || undefined} class="space-y-1 rounded-md">
  <legend class="block font-medium">{title}</legend>
  {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
  <div class="space-y-1">
    <label for={selectorId} class="block font-medium text-foreground">
      {oneOf.propertyName}{#if fieldRequired}<span class="text-destructive">*</span>{/if}
    </label>
    <select
      id={selectorId}
      disabled={selectorLocked}
      aria-invalid={selectionError ? 'true' : undefined}
      aria-describedby={selectionError ? `${selectorId}:error` : undefined}
      value={oneOfOptionIndex(oneOf.values, oneOfValue)}
      onchange={(event) => {
        if (selectorLocked || !canEdit) return;
        const parsedToken = parseOneOfToken(event.currentTarget.value);
        if (!parsedToken) return;
        const [branch, valueIndex] = parsedToken;
        const selected = oneOf.values[branch]?.[valueIndex];
        const next = switchRecursiveOneOfBranch(oneOf, current ?? {}, branch, selected);
        const targetBranch = next ? node.oneOf?.[branch] : undefined;
        const seeded = targetBranch ? mergeDefaults(targetBranch as JsonSchema, next, true) as Record<string, unknown> : next;
        if (next) onWritePath(path, seeded as Record<string, unknown>);
      }}
      class="svadmin-select"
      data-size="compact"
    >
      <option value="">{i18n.t('common.selectOption')}</option>
      {#each oneOf.values as branchValues, branch (branch)}
        {#each branchValues as v, valueIndex (valueIndex)}
          <option value={`${branch}:${valueIndex}`}>{String(v)}</option>
        {/each}
      {/each}
    </select>
    {#if selectionError}<p id={`${selectorId}:error`} class="text-destructive text-[11px]">{i18n.t('validation.invalidFormat')}</p>{/if}
  </div>
  {#if branchSchema && branchCompiled}
    {#if branchCompiled.kind === 'object'}
      <fieldset disabled={fieldLocked} class="space-y-1 rounded-md">
        <legend class="block font-medium">{branchSchema.title ?? title}</legend>
        {#if branchSchema.description}<p class="text-[11px] text-muted-foreground">{branchSchema.description}</p>{/if}
        <div class="space-y-3.5">
          {#each Object.entries(branchSchema.properties ?? {}) as [key, child] (key)}
            {#if key !== oneOf.propertyName}
              {@render renderChildField(child, branchCompiled.properties[key], [...path, key], child.title ?? key, branchSchema.required?.includes(key) ?? false)}
            {/if}
          {/each}
        </div>
      </fieldset>
    {:else}
      {@render renderChildField(branchSchema, branchCompiled, path, title, required)}
    {/if}
  {/if}
</fieldset>
