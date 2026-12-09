<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { FieldDefinition } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import * as Dialog from './ui/dialog/index.js';
  import { Button } from './ui/button/index.js';
  import StepsForm from './StepsForm.svelte';
  import type { StepDef } from './steps-form-types.js';

  interface Props {
    open?: boolean;
    defaultOpen?: boolean;
    title: string;
    description?: string;
    triggerText?: string;
    triggerVariant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive';
    triggerSize?: 'default' | 'sm' | 'lg' | 'icon';
    resourceName?: string;
    id?: string | number | undefined;
    mode?: 'create' | 'edit';
    steps: StepDef[];
    initialValues?: Record<string, unknown> | undefined;
    widthClass?: string;
    draggable?: boolean;
    fullscreenable?: boolean;
    fullscreen?: boolean;
    submitter?: Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting: boolean }]> | false | undefined;
    stepsRender?: Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]> | undefined;
    stepFormRender?: Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unknown) => void; fields: FieldDefinition[] }]> | undefined;
    onFinish?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    onStepFinish?: ((stepIndex: number, values: Record<string, unknown>) => Promise<boolean | undefined> | boolean | undefined) | undefined;
    onSuccess?: (() => void) | undefined;
    onStepChange?: ((step: number) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    triggerSnippet?: Snippet;
    class?: string;
  }

  let {
    defaultOpen = false,
    open = $bindable(defaultOpen),
    title,
    description,
    triggerText = 'Open Wizard',
    triggerVariant = 'default',
    triggerSize = 'sm',
    resourceName,
    id,
    mode = 'create',
    steps,
    initialValues,
    widthClass = 'sm:max-w-2xl',
    draggable = false,
    fullscreenable = false,
    fullscreen = $bindable(false),
    submitter,
    stepsRender,
    stepFormRender,
    onFinish,
    onStepFinish,
    onSuccess,
    onStepChange,
    onOpenChange,
    triggerSnippet,
    class: className = '',
  }: Props = $props();

  function setOpen(next: boolean): void {
    open = next;
    onOpenChange?.(next);
  }

  function handleSuccess(): void {
    setOpen(false);
    onSuccess?.();
  }
</script>

{#if triggerSnippet}
  <div role="button" tabindex="0" onclick={() => setOpen(true)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true); } }} class="inline-block">
    {@render triggerSnippet()}
  </div>
{:else if triggerText}
  <Button type="button" variant={triggerVariant} size={triggerSize} onclick={() => setOpen(true)}>
    {triggerText}
  </Button>
{/if}

<Dialog.Root bind:open onOpenChange={(next: boolean) => onOpenChange?.(next)}>
  <Dialog.Content
    class={`${widthClass} ${className}`}
    {draggable}
    {fullscreenable}
    bind:fullscreen
  >
    <Dialog.Header>
      <Dialog.Title>{title}</Dialog.Title>
      {#if description}
        <Dialog.Description>{description}</Dialog.Description>
      {/if}
    </Dialog.Header>
    {#if open}
      <div class="py-2">
        <StepsForm
          {...definedOptions({ resourceName, id, initialValues, submitter, stepsRender, stepFormRender, onFinish, onStepFinish, onStepChange })}
          {mode}
          {steps}
          onSuccess={handleSuccess}
        />
      </div>
    {/if}
  </Dialog.Content>
</Dialog.Root>
