<script lang="ts">
  import {
    Badge,
    Button,
    Checkbox,
    DescriptionList,
    Input,
    ProCard,
    SegmentedControl,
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
    { title: 'Scope', description: 'Tier, region & visibility' },
    { title: 'Review', description: 'Estimate & verify' },
  ];

  let stepName = $state('');
  let stepOwner = $state('Avery Chen');
  let stepTeam = $state('Platform Core');
  let stepVisibility = $state<'Internal' | 'Private' | 'Restricted'>('Internal');
  let stepTier = $state<'standard' | 'pro' | 'enterprise'>('pro');
  let stepRegion = $state<'us-east' | 'eu-west' | 'ap-south'>('us-east');
  let enableAudit = $state(true);
  let stepError = $state('');

  const estimatedBudget = $derived(
    (stepTier === 'enterprise' ? 14400 : stepTier === 'pro' ? 9600 : 4800) + (enableAudit ? 1200 : 0),
  );

  const reviewItems = $derived([
    { label: 'Workspace Name', value: stepName.trim() || 'Missing required name' },
    { label: 'Owner', value: stepOwner.trim() || 'Unassigned' },
    { label: 'Team', value: stepTeam.trim() || 'No team' },
    { label: 'Tier & Region', value: `${stepTier.toUpperCase()} · ${stepRegion}` },
    { label: 'Visibility', value: stepVisibility },
    { label: 'Estimated Budget', value: `$${estimatedBudget.toLocaleString()} / yr` },
  ]);

  function resetWizard(): void {
    stepName = '';
    stepOwner = 'Avery Chen';
    stepTeam = 'Platform Core';
    stepVisibility = 'Internal';
    stepTier = 'pro';
    stepRegion = 'us-east';
    enableAudit = true;
    stepError = '';
    toast.info('Wizard reset to defaults');
  }

  function finishStep(): void {
    if (!stepName.trim()) {
      stepError = 'Workspace name is required to finish provisioning.';
      toast.error(stepError);
      return;
    }
    stepError = '';
    onPublished?.(`Provisioned "${stepName.trim()}" (${stepTier} in ${stepRegion}) owned by ${stepOwner.trim() || 'Team'}.`, {
      id: `r-step-${Date.now()}`,
      name: stepName.trim(),
      owner: stepOwner.trim() || 'Avery Chen',
      region: stepRegion,
      status: 'approved',
      amount: `$${estimatedBudget.toLocaleString()}`,
      numericAmount: estimatedBudget,
      updatedAt: '2026-12-06 12:45',
    });
    onNavigate?.('result');
  }
</script>

<StepFormTemplate
  title="Provisioning Wizard"
  description="Step-by-step configuration with validation, live tier pricing, and final confirmation."
  {steps}
  onfinish={finishStep}
  oncancel={() => onNavigate?.('workplace')}
  submitText="Publish"
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={resetWizard}>Reset wizard</Button>
  {/snippet}

  {#snippet stepContent(index: number)}
    <div class="space-y-4">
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
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Assigned Team</span>
            <Input aria-label="Step team" placeholder="Team or squad" bind:value={stepTeam} />
          </label>
          <div class="grid gap-1 text-xs text-muted-foreground">
            <span>Visibility Scope</span>
            <SegmentedControl
              options={[
                { value: 'Internal' as const, label: 'Internal' },
                { value: 'Private' as const, label: 'Private' },
                { value: 'Restricted' as const, label: 'Restricted' },
              ]}
              bind:value={stepVisibility}
              ariaLabel="Step visibility"
            />
          </div>
        </div>
        <div class="grid gap-3 md:grid-cols-2">
          <div class="grid gap-1 text-xs text-muted-foreground">
            <span>Resource Tier</span>
            <SegmentedControl
              options={[
                { value: 'standard' as const, label: 'Standard' },
                { value: 'pro' as const, label: 'Pro' },
                { value: 'enterprise' as const, label: 'Enterprise' },
              ]}
              bind:value={stepTier}
              ariaLabel="Step tier"
            />
          </div>
          <div class="grid gap-1 text-xs text-muted-foreground">
            <span>Primary Region</span>
            <SegmentedControl
              options={[
                { value: 'us-east' as const, label: 'us-east' },
                { value: 'eu-west' as const, label: 'eu-west' },
                { value: 'ap-south' as const, label: 'ap-south' },
              ]}
              bind:value={stepRegion}
              ariaLabel="Step region"
            />
          </div>
        </div>
        <Checkbox bind:checked={enableAudit}>Enable immutable audit stream (+$1,200/yr)</Checkbox>
      {:else}
        <ProCard title="Provisioning Summary" headerBordered>
          {#snippet extra()}
            <Badge variant="secondary">${estimatedBudget.toLocaleString()} / yr</Badge>
          {/snippet}
          <p class="mb-3 text-xs text-muted-foreground">Review provisioning parameters below before creating the workspace.</p>
          <DescriptionList items={reviewItems} columns={2} bordered layout="horizontal" />
        </ProCard>
      {/if}
    </div>
  {/snippet}
</StepFormTemplate>
