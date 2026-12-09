<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Plus, Trash2 } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import type { JsonSchema } from '../json-schema-form-helpers.js';

  interface Props {
    path: string[];
    title: string;
    node: JsonSchema;
    items: unknown[];
    fieldLocked: boolean;
    error: boolean;
    errorId?: string | undefined;
    descriptionId?: string | undefined;
    errorText: string;
    labels: { add: string; remove: string; empty: string };
    onAdd: (path: string[], itemSchema: JsonSchema) => void;
    onRemove: (path: string[], index: number) => void;
    renderItem: Snippet<[number]>;
  }

  let {
    path,
    title,
    node,
    items,
    fieldLocked,
    error,
    errorId,
    descriptionId,
    errorText,
    labels,
    onAdd,
    onRemove,
    renderItem,
  }: Props = $props();
</script>

<fieldset disabled={fieldLocked} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} class="space-y-1 rounded-md">
  <legend class="block font-medium">{title}</legend>
  {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
  {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
  {#each items as _, index (index)}
    {@render renderItem(index)}
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={fieldLocked || (node.minItems !== undefined && items.length <= node.minItems)}
      onclick={() => onRemove(path, index)}
    >
      <Trash2 class="h-3.5 w-3.5" /> {labels.remove}
    </Button>
  {:else}
    <span class="text-muted-foreground">{labels.empty}</span>
  {/each}
  <Button
    type="button"
    variant="outline"
    size="sm"
    disabled={fieldLocked || (node.maxItems !== undefined && items.length >= node.maxItems)}
    onclick={() => onAdd(path, node.items ?? { type: 'string' })}
  >
    <Plus class="h-3.5 w-3.5" /> {labels.add}
  </Button>
</fieldset>
