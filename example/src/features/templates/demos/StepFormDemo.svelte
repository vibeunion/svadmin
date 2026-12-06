<script lang="ts">
  import {
    DescriptionList,
    Input,
    StepFormTemplate,
    toast,
  } from '@svadmin/ui';
  import type { FormStep } from '@svadmin/ui/components/StepForm.svelte';
  import type { TemplateLedgerRecord } from './demo-data';

  let {
    onNavigate,
    onPublished,
  }: {
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string, record?: TemplateLedgerRecord) => void;
  } = $props();

  const steps: FormStep[] = [
    { title: 'Basics', description: 'Workspace name and owner' },
    { title: 'Scope', description: 'Team access & visibility' },
    { title: 'Review', description: 'Verify before provisioning' },
  ];

  let stepName = $state('');
  let stepOwner = $state('Avery Chen');
  let stepTeam = $state('Platform Core');
  let stepVisibility = $state('Internal');
  let stepError = $state('');

  const reviewItems = $derived([
    { label: 'Workspace Name', value: stepName.trim() || 'Missing required name' },
    { label: 'Owner', value: stepOwner.trim() || 'Unassigned' },
    { label: 'Team', value: stepTeam.trim() || 'No team' },
    { label: 'Visibility', value: stepVisibility.trim() || 'Internal' },
  ]);

  function finishStep(): void {
    if (!stepName.trim()) {
      stepError = 'Workspace name is required to finish provisioning.';
      toast.error(stepError);
      return;
    }
    stepError = '';
    onPublished?.(`Provisioned "${stepName.trim()}" owned by ${stepOwner.trim() || 'Team'} (${stepTeam.trim()}).`, {
      id: `r-step-${Date.now()}`,
      name: stepName.trim(),
      owner: stepOwner.trim() || 'Avery Chen',
      region: 'us-east',
      status: 'approved',
      amount: '$9,600',
      numericAmount: 9600,
      updatedAt: '2026-12-06 12:45',
    });
    onNavigate?.('result');
  }
</script>

<StepFormTemplate
  title="Provisioning Wizard"
  description="Step-by-step configuration with validation and final parameter confirmation."
  {steps}
  onfinish={finishStep}
  oncancel={() => onNavigate?.('workplace')}
  submitText="Publish"
>
  {#snippet stepContent(index: number)}
    <div class="space-y-3">
      {#if stepError}
        <p class="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="status">
          {stepError}
        </p>
      {/if}
      {#if index === 0}
        <label class="grid gap-1 text-xs text-muted-foreground">
          <span>Workspace Name *</span>
          <Input aria-label="Step workspace name" placeholder="Enter workspace name" bind:value={stepName} />
        </label>
        <label class="grid gap-1 text-xs text-muted-foreground">
          <span>Owner</span>
          <Input aria-label="Step workspace owner" placeholder="Owner name" bind:value={stepOwner} />
        </label>
      {:else if index === 1}
        <label class="grid gap-1 text-xs text-muted-foreground">
          <span>Assigned Team</span>
          <Input aria-label="Step team" placeholder="Team or squad" bind:value={stepTeam} />
        </label>
        <label class="grid gap-1 text-xs text-muted-foreground">
          <span>Visibility Scope</span>
          <Input aria-label="Step visibility" placeholder="Private or Internal" bind:value={stepVisibility} />
        </label>
      {:else}
        <p class="text-xs text-muted-foreground">Review provisioning parameters below before creating the workspace.</p>
        <DescriptionList items={reviewItems} columns={2} bordered layout="horizontal" />
      {/if}
    </div>
  {/snippet}
</StepFormTemplate>
