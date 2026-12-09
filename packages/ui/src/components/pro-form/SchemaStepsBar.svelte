<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { SchemaFormLayoutGroup } from '@svadmin/core/schema-form';
  import { cn } from '../../utils.js';
  import type { BetaSchemaStepConfig } from '../beta-schema-helpers.js';

  export interface SchemaStepRenderItem extends BetaSchemaStepConfig {
    title: string;
    fields: string[];
  }

  interface Props {
    groups: readonly SchemaFormLayoutGroup[];
    stepMetas?: readonly BetaSchemaStepConfig[] | undefined;
    activeStepIndex: number;
    defaultStepPrefix: string;
    stepsRender?: Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]> | undefined;
    onSelectStep: (idx: number) => void;
  }

  let {
    groups,
    stepMetas,
    activeStepIndex,
    defaultStepPrefix,
    stepsRender,
    onSelectStep,
  }: Props = $props();

  const stepItems = $derived<SchemaStepRenderItem[]>(
    groups.map((stepGroup, sIdx) => {
      const meta = stepMetas?.[sIdx];
      const stepDesc = meta?.description ?? meta?.subTitle ?? stepGroup.description;
      return {
        title: meta?.title ?? stepGroup.title ?? `${defaultStepPrefix} ${sIdx + 1}`,
        ...(meta?.subTitle ? { subTitle: meta.subTitle } : {}),
        ...(stepDesc ? { description: stepDesc } : {}),
        fields: stepGroup.fields.map((f) => f.key),
      };
    }),
  );
</script>

{#if stepsRender}
  {@render stepsRender({ steps: stepItems, current: activeStepIndex, goto: onSelectStep })}
{:else}
  <div class="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3" data-svadmin-steps-bar role="tablist">
    {#each groups as stepGroup, sIdx (stepGroup.key || sIdx)}
      {@const stepMeta = stepMetas?.[sIdx]}
      {@const stepTitle = stepMeta?.title ?? stepGroup.title ?? `${defaultStepPrefix} ${sIdx + 1}`}
      {@const stepSubTitle = stepMeta?.subTitle ?? stepMeta?.description ?? stepGroup.description}
      {@const isActive = sIdx === activeStepIndex}
      {@const isDone = sIdx < activeStepIndex}
      <button
        type="button"
        role="tab"
        aria-selected={isActive}
        data-step-index={sIdx}
        data-step-active={isActive ? 'true' : undefined}
        data-step-completed={isDone ? 'true' : undefined}
        class={cn(
          'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
          isActive ? 'bg-primary text-primary-foreground' : isDone ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
        )}
        onclick={() => onSelectStep(sIdx)}
      >
        <span class="inline-flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px]">
          {sIdx + 1}
        </span>
        <span class="inline-flex flex-col items-start text-start leading-tight">
          <span>{stepTitle}</span>
          {#if stepSubTitle}
            <span class="text-[10px] font-normal opacity-80" data-step-subtitle>{stepSubTitle}</span>
          {/if}
        </span>
      </button>
    {/each}
  </div>
{/if}
