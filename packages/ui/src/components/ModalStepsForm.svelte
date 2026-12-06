<script lang="ts">
  import type { Snippet } from 'svelte';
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
    resourceName: string;
    id?: string | number | undefined;
    mode?: 'create' | 'edit';
    steps: StepDef[];
    widthClass?: string;
    draggable?: boolean;
    fullscreenable?: boolean;
    fullscreen?: boolean;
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
    widthClass = 'sm:max-w-2xl',
    draggable = false,
    fullscreenable = false,
    fullscreen = $bindable(false),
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
          {resourceName}
          {id}
          {mode}
          {steps}
          onSuccess={handleSuccess}
          {onStepChange}
        />
      </div>
    {/if}
  </Dialog.Content>
</Dialog.Root>
