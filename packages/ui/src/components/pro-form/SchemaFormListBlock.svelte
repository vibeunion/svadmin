<script lang="ts">
  import type { Snippet } from 'svelte';
  import ProFormList from './ProFormList.svelte';
  import type { BetaSchemaColumn } from '../beta-schema-columns.js';
  import type { JsonSchema } from '../json-schema-form-helpers.js';
  import { schemaFormArrayItem } from '../json-schema-form-state.js';

  interface Props {
    path: string[];
    fieldKey: string;
    title: string;
    node: JsonSchema;
    current: unknown;
    fieldLocked: boolean;
    fieldRequired: boolean;
    column?: BetaSchemaColumn | undefined;
    resolvedFp: Record<string, unknown>;
    error: boolean;
    errorId?: string | undefined;
    errorText: string;
    onWritePath: (path: string[], next: unknown) => void;
    renderItem: Snippet<[number]>;
  }

  let {
    path,
    fieldKey,
    title,
    node,
    current,
    fieldLocked,
    fieldRequired,
    column,
    resolvedFp,
    error,
    errorId,
    errorText,
    onWritePath,
    renderItem,
  }: Props = $props();

  const listItems = $derived((Array.isArray(current) ? current : []) as Record<string, unknown>[]);
  const listDraggable = $derived(Boolean(resolvedFp['draggable'] ?? column?.draggable ?? true));
  const listAlwaysLabel = $derived(Boolean(resolvedFp['alwaysShowItemLabel'] ?? column?.alwaysShowItemLabel ?? false));
  const listCreatorBtn = $derived(
    (resolvedFp['creatorButtonProps'] ?? column?.creatorButtonProps) as
      | { creatorButtonText?: string; position?: 'top' | 'bottom'; disabled?: boolean }
      | false
      | undefined,
  );
  const listCopyProps = $derived(
    (resolvedFp['copyIconProps'] ?? column?.copyIconProps) as
      | { tooltipText?: string; disabled?: boolean }
      | false
      | undefined,
  );
  const listDeleteProps = $derived(
    (resolvedFp['deleteIconProps'] ?? column?.deleteIconProps) as
      | { tooltipText?: string; disabled?: boolean }
      | false
      | undefined,
  );
  const listCreatorRec = $derived(
    (resolvedFp['creatorRecord'] ?? column?.creatorRecord) as
      | Record<string, unknown>
      | (() => Record<string, unknown>)
      | undefined,
  );
</script>

<div class="space-y-1" data-svadmin-schema-formlist={fieldKey}>
  <ProFormList
    name={path}
    items={listItems}
    label={title}
    {...(node.description ? { description: node.description } : {})}
    disabled={fieldLocked}
    readonly={fieldLocked}
    required={fieldRequired}
    minItems={column?.minItems ?? column?.min ?? node.minItems ?? 0}
    maxItems={column?.maxItems ?? column?.max ?? node.maxItems ?? Infinity}
    draggable={listDraggable}
    alwaysShowItemLabel={listAlwaysLabel}
    {...(listCreatorBtn !== undefined ? { creatorButtonProps: listCreatorBtn } : {})}
    {...(listCopyProps !== undefined ? { copyIconProps: listCopyProps } : {})}
    {...(listDeleteProps !== undefined ? { deleteIconProps: listDeleteProps } : {})}
    {...(listCreatorRec !== undefined
      ? { creatorRecord: listCreatorRec }
      : { createItem: () => schemaFormArrayItem(node.items ?? { type: 'object', properties: {} }) as Record<string, unknown> })}
    onchange={(nextItems) => { onWritePath(path, nextItems); }}
  >
    {#snippet children({ index })}
      {@render renderItem(index)}
    {/snippet}
  </ProFormList>
  {#if error}
    <p id={errorId} class="text-destructive text-[11px]">{errorText}</p>
  {/if}
</div>
