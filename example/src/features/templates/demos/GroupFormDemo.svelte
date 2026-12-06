<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Badge,
    Button,
    Checkbox,
    GroupFormTemplate,
    Input,
    ProCard,
    ProFormGroup,
    Textarea,
    Timeline,
    toast,
  } from '@svadmin/ui';
  import type { TemplateLedgerRecord } from './demo-data';

  let {
    initialName = '',
    onNavigate,
    onPublished,
  }: {
    initialName?: string;
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string, record?: TemplateLedgerRecord) => void;
  } = $props();

  let workspaceName = $state(untrack(() => initialName));
  let owner = $state('Avery Chen');
  let region = $state('us-east-1');
  let quotaGb = $state('250');
  let description = $state('');
  let auditRequired = $state(true);
  let simulateFailure = $state(false);
  let statusKind = $state<'idle' | 'draft' | 'failed'>(untrack(() => (initialName.trim() ? 'draft' : 'idle')));
  let statusMessage = $state(
    untrack(() => (initialName.trim() ? `Started a new workspace draft for "${initialName.trim()}".` : '')),
  );

  const reviewTimeline = [
    { id: 't1', title: 'Draft opened', time: '09:12', tone: 'success' as const },
    { id: 't2', title: 'Security policy attached', time: '09:15', tone: 'info' as const },
    { id: 't3', title: 'Pending workspace submit', time: 'Now', tone: 'warning' as const, active: true },
  ];

  function saveDraft(): void {
    statusKind = 'draft';
    statusMessage = workspaceName.trim()
      ? `Draft saved for "${workspaceName.trim()}".`
      : 'Draft saved locally. Enter a workspace name before publishing.';
    toast.info('Draft saved locally');
  }

  function submitForm(): void {
    const cleanName = workspaceName.trim();
    if (!cleanName) {
      statusKind = 'failed';
      statusMessage = 'Workspace name is required before publishing.';
      return;
    }
    if (simulateFailure) {
      statusKind = 'failed';
      statusMessage = 'Simulated API rejection. Uncheck "Simulate failure" and retry.';
      return;
    }
    const numericAmount = Number(quotaGb) * 40 || 10000;
    onPublished?.(`Published workspace "${cleanName}" in ${region} (${quotaGb} GB quota).`, {
      id: `r-pub-${Date.now()}`,
      name: cleanName,
      owner: owner.trim() || 'Avery Chen',
      region: 'us-east',
      status: 'approved',
      amount: `$${numericAmount.toLocaleString()}`,
      numericAmount,
      updatedAt: '2026-12-06 12:30',
    });
    onNavigate?.('result');
  }
</script>

<GroupFormTemplate
  title="Create Operations Workspace"
  description="Multi-section ProFormGroup layout with draft persistence and rollout controls."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('step-form')}>Switch to wizard</Button>
  {/snippet}

  {#snippet form()}
    <div class="space-y-4">
      <ProFormGroup title="Core Metadata" subTitle="Identity & ownership" collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Workspace Name *</span>
            <Input aria-label="Workspace name" placeholder="e.g. prod-analytics" bind:value={workspaceName} />
          </label>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Primary Owner</span>
            <Input aria-label="Workspace owner" placeholder="Owner name" bind:value={owner} />
          </label>
        </div>
        <label class="grid gap-1 text-xs text-muted-foreground">
          <span>Description</span>
          <Textarea rows={3} aria-label="Workspace description" placeholder="Describe scope and SLO targets" bind:value={description} />
        </label>
      </ProFormGroup>

      <ProFormGroup title="Deployment & Quota" subTitle="Capacity guardrails" collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Target Region</span>
            <Input aria-label="Target region" bind:value={region} />
          </label>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Storage Quota (GB)</span>
            <Input type="number" aria-label="Storage quota" bind:value={quotaGb} />
          </label>
        </div>
        <div class="flex flex-wrap gap-4 pt-1">
          <Checkbox bind:checked={auditRequired}>Enforce audit trail export</Checkbox>
          <Checkbox bind:checked={simulateFailure}>Simulate publish failure</Checkbox>
        </div>
      </ProFormGroup>
    </div>
  {/snippet}

  {#snippet summary()}
    <ProCard title="Submission Checklist" headerBordered>
      {#snippet extra()}
        <Badge variant="secondary">{auditRequired ? 'Audited' : 'Standard'}</Badge>
      {/snippet}
      <p class="mb-3 text-xs text-muted-foreground">Notifications will be dispatched to reviewers upon submission.</p>
      <Timeline items={reviewTimeline} />
    </ProCard>
  {/snippet}

  {#snippet footer()}
    {#if statusMessage}
      <p class="text-xs {statusKind === 'failed' ? 'text-destructive' : 'text-muted-foreground'}" role="status">
        {statusMessage}
      </p>
    {/if}
    <Button variant="outline" size="sm" onclick={saveDraft}>Save draft</Button>
    <Button size="sm" onclick={submitForm}>{statusKind === 'failed' ? 'Retry publish' : 'Publish'}</Button>
  {/snippet}
</GroupFormTemplate>
