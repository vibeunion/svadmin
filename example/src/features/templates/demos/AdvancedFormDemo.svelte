<script lang="ts">
  import {
    AdvancedFormTemplate,
    Badge,
    Button,
    FooterToolbar,
    Input,
    ProCard,
    ProFormGroup,
    toast,
  } from '@svadmin/ui';
  import type { FooterToolbarErrorItem } from '@svadmin/ui/components/FooterToolbar.svelte';

  let {
    onNavigate,
    onPublished,
  }: {
    onNavigate?: (routeId: string) => void;
    onPublished?: (subtitle: string) => void;
  } = $props();

  let warehouseName = $state('Primary Warehouse');
  let scheduleCron = $state('0 */2 * * *');
  let approvers = $state([
    { id: 'u1', name: 'Mina Park', role: 'Lead Approver' },
    { id: 'u2', name: 'Noah Silva', role: 'Security Reviewer' },
  ]);
  let submitted = $state(false);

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

  function addApprover(): void {
    const idx = approvers.length + 1;
    approvers = [...approvers, { id: `u-${idx}`, name: `Reviewer ${idx}`, role: 'Auditor' }];
  }

  function submitAdvanced(): void {
    submitted = true;
    if (!warehouseName.trim() || !scheduleCron.trim()) {
      toast.error('Resolve highlighted validation errors in the toolbar popover.');
      return;
    }
    onPublished?.(`Saved pipeline "${warehouseName.trim()}" (${approvers.length} approvers, cron ${scheduleCron.trim()}).`);
    onNavigate?.('result');
  }
</script>

<AdvancedFormTemplate
  title="Advanced Pipeline Request"
  description="Multi-card ProFormGroups, editable reviewer roster, and FooterToolbar error summary."
>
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
        </div>
      </ProFormGroup>

      <ProCard title="Assigned Reviewers" subTitle="Inline roster management" headerBordered>
        {#snippet extra()}
          <Button variant="outline" size="sm" onclick={addApprover}>+ Add reviewer</Button>
        {/snippet}
        <div class="divide-y divide-border/60">
          {#each approvers as member, i (member.id)}
            <div class="grid items-center gap-2 py-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input aria-label="Reviewer name" bind:value={member.name} />
              <Input aria-label="Reviewer role" bind:value={member.role} />
              <Button
                variant="ghost"
                size="sm"
                onclick={() => { approvers = approvers.filter((_, idx) => idx !== i); }}
              >
                Remove
              </Button>
            </div>
          {/each}
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet summary()}
    <ProCard title="Policy Guardrails" headerBordered>
      <div class="space-y-2 text-xs text-muted-foreground">
        <p>Changes affecting production clusters require at least 1 security reviewer.</p>
        <Badge variant={approvers.length >= 2 ? 'default' : 'secondary'}>
          {approvers.length} reviewers active
        </Badge>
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
