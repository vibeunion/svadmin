<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../utils.js';
  import { Button } from '../ui/button/index.js';
  import { Progress } from '../ui/progress/index.js';
  import type { StepDef } from '../steps-form-types.js';
  import type { StepsFormStepProps, StepsFormStepsProps } from './pro-form-context.svelte.js';

  interface Props {
    steps: StepDef[];
    currentStep: number;
    disabled?: boolean;
    stepsProps?: StepsFormStepsProps | undefined;
    stepPropsList?: readonly (StepsFormStepProps | undefined)[] | undefined;
    stepsRender?: Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]> | undefined;
    onSelectStep: (idx: number) => void;
  }

  let {
    steps,
    currentStep,
    disabled = false,
    stepsProps,
    stepPropsList,
    stepsRender,
    onSelectStep,
  }: Props = $props();

  const i18n = useTranslation();
  const progressValue = $derived(steps.length > 0 ? ((currentStep + 1) / steps.length) * 100 : 0);
  const progressLabel = $derived(i18n.locale.toLowerCase().startsWith('zh') ? '步骤进度' : 'Step progress');
  const isVertical = $derived(stepsProps?.direction === 'vertical');
  const isSmall = $derived(stepsProps?.size === 'small');
  const showProgress = $derived(stepsProps?.showProgress !== false);
</script>

{#if stepsRender}
  {@render stepsRender({ steps, current: currentStep, goto: onSelectStep })}
{:else}
  <div
    class={cn('space-y-3', stepsProps?.class)}
    style={stepsProps?.style}
    data-steps-direction={stepsProps?.direction ?? 'horizontal'}
    data-steps-size={stepsProps?.size ?? 'default'}
  >
    <div class={cn('flex text-sm', isVertical ? 'flex-col items-stretch gap-2' : 'items-center justify-between')}>
      {#each steps as step, i (i)}
        {@const itemProps = stepPropsList?.[i]}
        {@const stepDisabled = disabled || Boolean(itemProps?.disabled)}
        {@const subTitle = itemProps?.subTitle ?? itemProps?.description ?? step.description}
        <Button
          variant="ghost"
          type="button"
          class={cn(
            'flex items-center gap-2 transition-colors h-auto py-1 px-2',
            i === currentStep ? 'text-primary font-semibold' : 'text-muted-foreground',
            isVertical && 'justify-start',
            itemProps?.class,
          )}
          aria-current={i === currentStep ? 'step' : undefined}
          data-step-disabled={stepDisabled ? 'true' : undefined}
          disabled={stepDisabled}
          onclick={() => onSelectStep(i)}
        >
          <span
            class={cn(
              'flex items-center justify-center rounded-full text-xs font-medium transition-all duration-200',
              stepsProps?.progressDot
                ? 'h-3 w-3'
                : isSmall
                  ? 'h-6 w-6'
                  : 'h-7 w-7',
              i === currentStep && 'ring-4 ring-primary/20',
            )}
            class:bg-primary={i <= currentStep}
            class:text-primary-foreground={i <= currentStep}
            class:bg-muted={i > currentStep}
            class:text-muted-foreground={i > currentStep}
          >
            {#if !stepsProps?.progressDot}
              {#if i < currentStep}
                <Check class="h-3.5 w-3.5" />
              {:else}
                {i + 1}
              {/if}
            {/if}
          </span>
          <span class={cn(isVertical ? 'inline' : 'svadmin-show-sm-inline hidden sm:inline')}>{step.title}</span>
          {#if subTitle}
            <span class="hidden text-xs font-normal text-muted-foreground md:inline">{subTitle}</span>
          {/if}
        </Button>
        {#if i < steps.length - 1 && !isVertical}
          <div class="flex-1 mx-2 h-px bg-border transition-colors duration-300" class:bg-primary={i < currentStep}></div>
        {/if}
      {/each}
    </div>
    {#if showProgress}
      <Progress value={progressValue} class="h-1.5" aria-label={progressLabel} />
    {/if}
  </div>
{/if}
