<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Badge,
    Button,
    Checkbox,
    GroupFormTemplate,
    Input,
    Modal,
    ProCard,
    ProFormGroup,
    SegmentedControl,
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
  let retentionPolicy = $state<'30d' | '90d' | '365d'>('90d');
  let alertEmail = $state('ops-alerts@example.com');
  let auditRequired = $state(true);
  let simulateFailure = $state(false);
  let previewOpen = $state(false);
  let statusKind = $state<'idle' | 'draft' | 'failed'>(untrack(() => (initialName.trim() ? 'draft' : 'idle')));
  let statusMessage = $state(
    untrack(() => (initialName.trim() ? `Started a new workspace draft for "${initialName.trim()}".` : '')),
  );

  const retentionOptions = [
    { value: '30d' as const, label: '30 Days' },
    { value: '90d' as const, label: '90 Days' },
    { value: '365d' as const, label: '1 Year' },
  ];

  const estimatedAnnualCost = $derived((Number(quotaGb) || 250) * 40 + (auditRequired ? 1000 : 0));

  const reviewTimeline = [
    { id: 't1', title: 'Draft opened', time: '09:12', tone: 'success' as const },
    { id: 't2', title: 'Security policy attached', time: '09:15', tone: 'info' as const },
    { id: 't3', title: 'Pending workspace submit', time: 'Now', tone: 'warning' as const, active: true },
  ];

  function saveDraft(): void {
    statusKind = 'draft';
    statusMessage = workspaceName.trim()
      ? `Draft saved for "${workspaceName.trim()}" (${retentionPolicy} retention).`
      : 'Draft saved locally. Enter a workspace name before publishing.';
    toast.info('Draft saved locally');
  }

  function resetForm(): void {
    workspaceName = '';
    owner = 'Avery Chen';
    region = 'us-east-1';
    quotaGb = '250';
    description = '';
    retentionPolicy = '90d';
    alertEmail = 'ops-alerts@example.com';
    auditRequired = true;
    simulateFailure = false;
    statusKind = 'idle';
    statusMessage = '';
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
    const numericAmount = estimatedAnnualCost;
    onPublished?.(`Published workspace "${cleanName}" in ${region} (${quotaGb} GB, ${retentionPolicy} retention).`, {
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
  description="Multi-section ProFormGroup layout with retention policies, draft persistence, and rollout controls."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => { previewOpen = true; }}>Preview payload</Button>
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

      <ProFormGroup title="Access & Alerting Rules" subTitle="Retention & incident routing" collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <div class="grid gap-1 text-xs text-muted-foreground">
            <span>Audit Retention Policy</span>
            <SegmentedControl options={retentionOptions} bind:value={retentionPolicy} ariaLabel="Retention policy" />
          </div>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Alert Routing Email</span>
            <Input type="email" aria-label="Alert email" bind:value={alertEmail} />
          </label>
        </div>
      </ProFormGroup>
    </div>
  {/snippet}

  {#snippet summary()}
    <ProCard title="Submission Checklist" headerBordered>
      {#snippet extra()}
        <Badge variant="secondary">${estimatedAnnualCost.toLocaleString()} / yr</Badge>
      {/snippet}
      <p class="mb-3 text-xs text-muted-foreground">Notifications will be dispatched to {alertEmail || 'reviewers'} upon submission.</p>
      <Timeline items={reviewTimeline} />
    </ProCard>
  {/snippet}

  {#snippet footer()}
    {#if statusMessage}
      <p class="text-xs {statusKind === 'failed' ? 'text-destructive' : 'text-muted-foreground'}" role="status">
        {statusMessage}
      </p>
    {/if}
    <Button variant="ghost" size="sm" onclick={resetForm}>Reset</Button>
    <Button variant="outline" size="sm" onclick={saveDraft}>Save draft</Button>
    <Button size="sm" onclick={submitForm}>{statusKind === 'failed' ? 'Retry publish' : 'Publish'}</Button>
  {/snippet}
</GroupFormTemplate>

<Modal.Root bind:open={previewOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>Workspace Provisioning Spec</Modal.Title>
      <Modal.Description>Review computed configuration before publishing.</Modal.Description>
    </Modal.Header>
    <pre class="max-h-72 overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs text-foreground">{JSON.stringify({ workspaceName, owner, region, quotaGb: Number(quotaGb) || 250, retentionPolicy, alertEmail, auditRequired, estimatedAnnualCost }, null, 2)}</pre>
    <Modal.Footer>
      <Button size="sm" onclick={() => { previewOpen = false; }}>Close</Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
