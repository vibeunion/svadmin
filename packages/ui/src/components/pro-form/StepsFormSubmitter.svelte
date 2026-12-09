<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Save, ArrowLeft, ArrowRight, Loader2 } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from '../ui/button/index.js';

  interface Props {
    currentStep: number;
    totalSteps: number;
    isLastStep: boolean;
    submitting: boolean;
    disabled: boolean;
    submitter?: Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting: boolean }]> | false | undefined;
    onBack: () => void;
    onSubmit: () => void;
  }

  let {
    currentStep,
    totalSteps,
    isLastStep,
    submitting,
    disabled,
    submitter,
    onBack,
    onSubmit,
  }: Props = $props();

  const i18n = useTranslation();
</script>

{#if submitter === false}
  <!-- submitter suppressed by caller -->
{:else if submitter}
  {@render submitter({
    step: currentStep,
    total: totalSteps,
    prev: onBack,
    next: onSubmit,
    submit: onSubmit,
    submitting,
  })}
{:else}
  <div class="flex items-center justify-between pt-4">
    <Button type="button" variant="outline" {disabled} onclick={onBack}>
      <ArrowLeft class="h-4 w-4" data-icon="inline-start" />
      {currentStep === 0 ? i18n.t('common.cancel') : i18n.t('common.back')}
    </Button>

    <Button type="submit" {disabled}>
      {#if submitting}
        <Loader2 class="h-4 w-4 animate-spin" data-icon="inline-start" />
      {:else if isLastStep}
        <Save class="h-4 w-4" data-icon="inline-start" />
      {:else}
        <ArrowRight class="h-4 w-4" data-icon="inline-start" />
      {/if}
      {isLastStep ? i18n.t('common.save') : i18n.t('common.next')}
    </Button>
  </div>
{/if}
