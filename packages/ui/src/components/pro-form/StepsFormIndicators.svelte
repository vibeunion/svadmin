<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../utils.js';
  import { Button } from '../ui/button/index.js';
  import { Progress } from '../ui/progress/index.js';
  import type { StepDef } from '../steps-form-types.js';

  interface Props {
    steps: StepDef[];
    currentStep: number;
    disabled?: boolean;
    stepsRender?: Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]> | undefined;
    onSelectStep: (idx: number) => void;
  }

  let {
    steps,
    currentStep,
    disabled = false,
    stepsRender,
    onSelectStep,
  }: Props = $props();

  const i18n = useTranslation();
  const progressValue = $derived(steps.length > 0 ? ((currentStep + 1) / steps.length) * 100 : 0);
  const progressLabel = $derived(i18n.locale.toLowerCase().startsWith('zh') ? '步骤进度' : 'Step progress');
</script>

{#if stepsRender}
  {@render stepsRender({ steps, current: currentStep, goto: onSelectStep })}
{:else}
  <div class="space-y-3">
    <div class="flex items-center justify-between text-sm">
      {#each steps as step, i (i)}
        <Button
          variant="ghost"
          type="button"
          class="flex items-center gap-2 transition-colors h-auto py-1 px-2 {i === currentStep ? 'text-primary font-semibold' : 'text-muted-foreground'}"
          aria-current={i === currentStep ? 'step' : undefined}
          {disabled}
          onclick={() => onSelectStep(i)}
        >
          <span
            class={cn('flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition-all duration-200', i === currentStep && 'ring-4 ring-primary/20')}
            class:bg-primary={i <= currentStep}
            class:text-primary-foreground={i <= currentStep}
            class:bg-muted={i > currentStep}
            class:text-muted-foreground={i > currentStep}
          >
            {#if i < currentStep}
              <Check class="h-3.5 w-3.5" />
            {:else}
              {i + 1}
            {/if}
          </span>
          <span class="hidden sm:inline">{step.title}</span>
        </Button>
        {#if i < steps.length - 1}
          <div class="flex-1 mx-2 h-px bg-border transition-colors duration-300" class:bg-primary={i < currentStep}></div>
        {/if}
      {/each}
    </div>
    <Progress value={progressValue} class="h-1.5" aria-label={progressLabel} />
  </div>
{/if}
