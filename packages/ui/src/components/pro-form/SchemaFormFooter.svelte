<script lang="ts">
  import { Loader2 } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import type { ProFormSubmitterConfig } from './pro-form-context.svelte.js';

  interface Props {
    formId: string;
    submitter?: ProFormSubmitterConfig | false | undefined;
    showResetBtn: boolean;
    locked: boolean;
    isSubmitting: boolean;
    isOverlayLayout: boolean;
    resetLabel: string;
    submitLabel: string;
    values: Record<string, unknown>;
    onSubmit: () => void;
    onReset: () => void;
  }

  let {
    formId,
    submitter,
    showResetBtn,
    locked,
    isSubmitting,
    isOverlayLayout,
    resetLabel,
    submitLabel,
    values,
    onSubmit,
    onReset,
  }: Props = $props();
</script>

{#if typeof submitter === 'object' && submitter.render}
  {@render submitter.render({ submit: onSubmit, reset: onReset, submitting: isSubmitting, values })}
{:else}
  {#if showResetBtn}
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={locked || (typeof submitter === 'object' && Boolean(submitter.resetButtonProps?.disabled))}
      onclick={onReset}
    >
      {resetLabel}
    </Button>
  {/if}
  <Button
    type="submit"
    form={formId}
    size="sm"
    disabled={locked || (typeof submitter === 'object' && Boolean(submitter.submitButtonProps?.disabled))}
    class="gap-1 min-w-24"
    onclick={(e: MouseEvent) => {
      if (isOverlayLayout) {
        e.preventDefault();
        onSubmit();
      }
    }}
  >
    {#if isSubmitting || (typeof submitter === 'object' && Boolean(submitter.submitButtonProps?.loading))}
      <Loader2 class="h-3.5 w-3.5 animate-spin" />
    {/if}
    {submitLabel}
  </Button>
{/if}
