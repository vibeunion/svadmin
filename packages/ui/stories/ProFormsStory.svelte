<script lang="ts">
  import ModalForm from '../src/components/ModalForm.svelte';
  import DrawerForm from '../src/components/DrawerForm.svelte';
  import StepForm, { type FormStep } from '../src/components/StepForm.svelte';
  import Input from '../src/components/ui/input/input.svelte';

  type StoryKind = 'modal-form' | 'drawer-form' | 'step-form';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  let modalOpen = $state(false);
  let drawerOpen = $state(false);
  let currentStep = $state(0);

  const steps: FormStep[] = [
    { title: 'Metadata', description: 'Identify the target rule' },
    { title: 'Conditions', description: 'Configure matching thresholds' },
    { title: 'Confirm', description: 'Review & publish' },
  ];
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'modal-form'}
    <ModalForm
      bind:open={modalOpen}
      title="Create Environment"
      triggerText="Open ModalForm"
      showSaveAndContinue
      resetOnOpen
      autoFocusFirst
    >
      <Input aria-label="Environment name" placeholder="staging-ap" />
    </ModalForm>
  {:else if kind === 'drawer-form'}
    <DrawerForm
      bind:open={drawerOpen}
      title="Configure Webhook"
      triggerText="Open DrawerForm"
      showSaveAndContinue
      resetOnOpen
    >
      <Input aria-label="Target URL" placeholder="https://hooks.example.test/events" />
    </DrawerForm>
  {:else}
    <StepForm {steps} bind:currentStep>
      {#snippet stepContent(step)}
        <div class="rounded-md border border-border bg-card p-4 text-sm">
          Active step {step + 1}: {steps[step]?.title}
        </div>
      {/snippet}
    </StepForm>
  {/if}
</div>
