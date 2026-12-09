<script lang="ts">
  import { useCreate } from '@svadmin/core';
  import {
    AdvancedFormTemplate,
    Badge,
    Button,
    DynamicFormList,
    FooterToolbar,
    Input,
    Modal,
    ProCard,
    ProFormGroup,
    SegmentedControl,
    toast,
  } from '@svadmin/ui';
  import type { FooterToolbarErrorItem } from '@svadmin/ui/components/FooterToolbar.svelte';
  import { demoContracts } from '../../../resource-contracts';

  let {
    onNavigate,
    onPublished,
  }: {
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string) => void;
  } = $props();

  const createTodo = useCreate({ resource: demoContracts.todos });

  let warehouseName = $state('Primary Warehouse');
  let scheduleCron = $state('0 */2 * * *');
  let replicationMode = $state<'sync' | 'async' | 'snapshot'>('async');
  let retentionDays = $state('30');
  let approvers = $state<Array<{ id: string; name: string; role: string }>>([
    { id: 'u1', name: 'Mina Park', role: 'Lead Approver' },
    { id: 'u2', name: 'Noah Silva', role: 'Security Reviewer' },
  ]);
  let submitted = $state(false);
  let payloadModalOpen = $state(false);

  const replicationOptions = [
    { value: 'sync' as const, label: 'Synchronous' },
    { value: 'async' as const, label: 'Async Stream' },
    { value: 'snapshot' as const, label: 'Hourly Snapshot' },
  ];

  const errors = $derived.by<FooterToolbarErrorItem[]>(() => {
    if (!submitted) return [];
    const list: FooterToolbarErrorItem[] = [];
    if (!warehouseName.trim()) {
      list.push({ field: 'warehouseName', label: 'Warehouse Name', message: 'Warehouse name is required' });
    }
    if (!scheduleCron.trim()) {
      list.push({ field: 'scheduleCron', label: 'Sync Schedule', message: 'Cron schedule is required' });
    }
    return list;
  });

  const payloadPreview = $derived(
    JSON.stringify(
      {
        warehouseName: warehouseName.trim(),
        scheduleCron: scheduleCron.trim(),
        replicationMode,
        retentionDays: Number(retentionDays) || 30,
        approvers,
      },
      null,
      2,
    ),
  );

  function applyPreset(preset: 'latency' | 'cost' | 'compliance'): void {
    if (preset === 'latency') {
      replicationMode = 'sync';
      scheduleCron = '*/5 * * * *';
      retentionDays = '14';
    } else if (preset === 'cost') {
      replicationMode = 'snapshot';
      scheduleCron = '0 2 * * *';
      retentionDays = '7';
    } else {
      replicationMode = 'async';
      scheduleCron = '0 * * * *';
      retentionDays = '365';
    }
    toast.info(`Applied ${preset} pipeline preset`);
  }

  function addApprover(): void {
    const idx = approvers.length + 1;
    approvers = [...approvers, { id: `u-${idx}`, name: `Reviewer ${idx}`, role: 'Auditor' }];
  }

  async function submitAdvanced(): Promise<void> {
    submitted = true;
    if (!warehouseName.trim() || !scheduleCron.trim()) {
      toast.error('Resolve highlighted validation errors in the toolbar popover.');
      return;
    }
    try {
      await createTodo.mutation.mutateAsync({
        variables: {
          title: `Pipeline ${warehouseName.trim()}`,
          assigneeId: 1,
          dueDate: '2026-12-20',
          priority: 'high',
          status: 'pending',
          completed: false,
          notes: `Cron ${scheduleCron.trim()} · ${replicationMode} (${approvers.length} approvers)`,
        },
      });
    } catch {
      // Allow offline/local preview even if standalone harness uses read-only provider
    }
    onPublished?.(`Saved pipeline "${warehouseName.trim()}" (${replicationMode}, ${approvers.length} approvers, cron ${scheduleCron.trim()}).`);
    onNavigate?.('result');
  }
</script>

<AdvancedFormTemplate
  title="Advanced Pipeline Request"
  description="Multi-card ProFormGroups, preset profiles, editable reviewer roster, JSON preview modal, and FooterToolbar error summary."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => applyPreset('latency')}>Low latency</Button>
    <Button variant="outline" size="sm" onclick={() => applyPreset('compliance')}>Compliance</Button>
    <Button variant="outline" size="sm" onclick={() => { payloadModalOpen = true; }}>Preview payload</Button>
  {/snippet}

  {#snippet form()}
    <div class="space-y-4">
      <ProFormGroup title="Warehouse & Replication" collapsible>
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-xs text-muted-foreground" data-svadmin-field-key="warehouseName">
            <span>Warehouse Name *</span>
            <Input id="warehouseName" bind:value={warehouseName} placeholder="Required" />
          </label>
          <label class="grid gap-1 text-xs text-muted-foreground" data-svadmin-field-key="scheduleCron">
            <span>Sync Schedule (Cron) *</span>
            <Input id="scheduleCron" bind:value={scheduleCron} placeholder="0 */2 * * *" />
          </label>
          <div class="grid gap-1 text-xs text-muted-foreground">
            <span>Replication Mode</span>
            <SegmentedControl options={replicationOptions} bind:value={replicationMode} ariaLabel="Replication mode" />
          </div>
          <label class="grid gap-1 text-xs text-muted-foreground">
            <span>Snapshot Retention (Days)</span>
            <Input type="number" bind:value={retentionDays} />
          </label>
        </div>
      </ProFormGroup>

      <ProCard title="Assigned Reviewers" subTitle="Inline roster management" headerBordered>
        {#snippet extra()}
          <Button variant="outline" size="sm" onclick={addApprover}>+ Add reviewer</Button>
        {/snippet}
        <div class="space-y-3">
          <DynamicFormList
            items={approvers}
            onchange={(next: Array<{ id: string; name: string; role: string }>) => { approvers = next; }}
            createItem={() => ({ id: `u-${approvers.length + 1}`, name: `Reviewer ${approvers.length + 1}`, role: 'Auditor' })}
            addButtonLabel="Add reviewer"
          >
            {#snippet children({ item: member })}
              <div class="grid flex-1 items-center gap-2 sm:grid-cols-2">
                <Input aria-label="Reviewer name" bind:value={member.name} />
                <Input aria-label="Reviewer role" bind:value={member.role} />
              </div>
            {/snippet}
          </DynamicFormList>
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet summary()}
    <ProCard title="Policy Guardrails" headerBordered>
      <div class="space-y-2 text-xs text-muted-foreground">
        <p>Changes affecting production clusters require at least 1 security reviewer.</p>
        <div class="flex flex-wrap gap-2">
          <Badge variant={approvers.length >= 2 ? 'default' : 'secondary'}>
            {approvers.length} reviewers active
          </Badge>
          <Badge variant="outline">{replicationMode} · {retentionDays}d</Badge>
        </div>
      </div>
    </ProCard>
  {/snippet}

  {#snippet footer()}
    <div class="w-full">
      <FooterToolbar fixed={false} {errors}>
        {#snippet extra()}
          <span class="text-xs text-muted-foreground">Draft synced · {approvers.length} approvers</span>
        {/snippet}
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('result-error')}>Preview error state</Button>
        <Button size="sm" onclick={submitAdvanced}>Submit pipeline</Button>
      </FooterToolbar>
    </div>
  {/snippet}
</AdvancedFormTemplate>

<Modal.Root bind:open={payloadModalOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>Pipeline Request Payload</Modal.Title>
      <Modal.Description>Serialized JSON payload validated before DataProvider submission.</Modal.Description>
    </Modal.Header>
    <pre class="max-h-72 overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs text-foreground">{payloadPreview}</pre>
    <Modal.Footer>
      <Button size="sm" onclick={() => { payloadModalOpen = false; }}>Close</Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
