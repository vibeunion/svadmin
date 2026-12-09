<script lang="ts">
  import { useList } from '@svadmin/core';
  import { AreaChart, DonutChart } from '@svadmin/charts';
  import {
    Badge,
    Button,
    ChartContainer,
    DescriptionList,
    DetailDrawer,
    Grid,
    Input,
    Modal,
    ProCard,
    Progress,
    SegmentedControl,
    Statistic,
    Timeline,
    WorkplaceTemplate,
    toast,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import {
    CONTENT_MIX_SLICES,
    INITIAL_LEDGER_RECORDS,
    LEDGER_STATUS_ENUM,
    WORKSPACE_ACTIVITIES,
    WORKPLACE_TRAFFIC_SERIES,
    type TemplateLedgerRecord,
  } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const projectsQuery = useList({ resource: demoContracts.project_planning, pagination: { mode: 'off' } });
  const liveProjects = $derived(demoRenderers.project_planning.records(projectsQuery.data?.data ?? []));

  let trackFilter = $state<'all' | 'On Track' | 'In Review' | 'At Risk'>('all');
  let projectTracks = $state([
    { id: 't1', name: 'Zero-Trust SSO Migration', owner: 'Platform Team', progress: 86, status: 'On Track' as const },
    { id: 't2', name: 'Billing Quota Metering v2', owner: 'FinOps Squad', progress: 64, status: 'In Review' as const },
    { id: 't3', name: 'EU Audit Export Pipeline', owner: 'Compliance Core', progress: 45, status: 'At Risk' as const },
  ]);
  let approvals = $state<TemplateLedgerRecord[]>(INITIAL_LEDGER_RECORDS.slice(0, 4).map((r) => ({ ...r })));
  let activities = $state([...WORKSPACE_ACTIVITIES]);
  let inspectedApproval = $state<TemplateLedgerRecord | null>(null);
  let announcementModalOpen = $state(false);
  let newAnnouncementText = $state('');
  let announcementsList = $state([
    { title: 'Q1 compliance cutoff Friday 18:00 UTC', tag: 'Pinned' },
    { title: 'Dual-reviewer guard enabled for high-tier quotas', tag: 'Policy' },
  ]);

  const trackFilterOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'On Track' as const, label: 'On Track' },
    { value: 'In Review' as const, label: 'In Review' },
    { value: 'At Risk' as const, label: 'At Risk' },
  ];

  const visibleTracks = $derived(
    trackFilter === 'all' ? projectTracks : projectTracks.filter((t) => t.status === trackFilter),
  );
  const pendingCount = $derived(approvals.filter((r) => r.status === 'review').length);
  const trafficRows = WORKPLACE_TRAFFIC_SERIES[0]?.data ?? [];

  function advanceTrack(id: string): void {
    projectTracks = projectTracks.map((t) => {
      if (t.id !== id) return t;
      const nextProgress = Math.min(100, t.progress + 10);
      return { ...t, progress: nextProgress, status: nextProgress >= 80 ? 'On Track' : t.status };
    });
    toast.success('Milestone progress updated');
  }

  function decideApproval(id: string, decision: 'approved' | 'rejected'): void {
    const target = approvals.find((a) => a.id === id);
    approvals = approvals.map((a) => (a.id === id ? { ...a, status: decision } : a));
    if (target) {
      activities = [
        {
          id: `act-${Date.now()}`,
          title: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${target.name}`,
          time: 'Just now',
          tone: decision === 'approved' ? ('success' as const) : ('warning' as const),
        },
        ...activities.slice(0, 4),
      ];
      toast.success(`${target.name} marked as ${decision}`);
    }
    if (inspectedApproval?.id === id) {
      inspectedApproval = { ...inspectedApproval, status: decision };
    }
  }

  function addAnnouncement(): void {
    const text = newAnnouncementText.trim();
    if (!text) return;
    announcementsList = [{ title: text, tag: 'New' }, ...announcementsList];
    newAnnouncementText = '';
    announcementModalOpen = false;
    toast.success('Announcement published');
  }
</script>

<WorkplaceTemplate
  title="Executive Workplace"
  eyebrow="Good morning, Avery Chen"
  description="Interactive approvals, live milestone tracking, workflow telemetry, and team announcements."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('search-table')}>Browse ledger</Button>
    <Button size="sm" onclick={() => onNavigate?.('group-form')}>Create workspace</Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={4} gap="sm">
      <Statistic title="Active workstreams" value={liveProjects.length || projectTracks.length} trend="up" trendLabel="+6 this week" />
      <Statistic title="Pending approvals" value={pendingCount} trend={pendingCount === 0 ? 'down' : 'up'} trendLabel={pendingCount === 0 ? 'Queue clear' : 'Needs sign-off'} />
      <Statistic title="SLA satisfaction" value={96.4} precision={1} suffix="%" trend="up" trendLabel="+2.1%" />
      <Statistic title="Online reviewers" value={18} trend="up" trendLabel="3 queues active" />
    </Grid>
  {/snippet}

  {#snippet primary()}
    <div class="grid gap-4">
      <ProCard title="Active Delivery Tracks" subTitle="Filter or bump milestone completion" headerBordered>
        {#snippet extra()}
          <div class="flex flex-wrap items-center gap-2">
            <SegmentedControl options={trackFilterOptions} bind:value={trackFilter} ariaLabel="Filter delivery tracks" />
            <Button variant="ghost" size="sm" onclick={() => onNavigate?.('card-list')}>Catalog</Button>
          </div>
        {/snippet}
        <div class="grid gap-3 md:grid-cols-3">
          {#each visibleTracks as track (track.id)}
            <div class="rounded-md border border-border bg-background p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-foreground truncate">{track.name}</span>
                <Badge variant={track.status === 'At Risk' ? 'destructive' : 'secondary'}>{track.status}</Badge>
              </div>
              <p class="text-xs text-muted-foreground">{track.owner}</p>
              <Progress value={track.progress} max={100} />
              <div class="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                <span>{track.progress}% complete</span>
                <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={() => advanceTrack(track.id)}>+10%</Button>
              </div>
            </div>
          {/each}
        </div>
      </ProCard>

      <ProCard title="Priority Approvals" subTitle="Inline sign-off & inspection drawer" headerBordered>
        <div class="divide-y divide-border/60">
          {#each approvals as record (record.id)}
            {@const entry = LEDGER_STATUS_ENUM[record.status]}
            <div class="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div class="min-w-0">
                <p class="text-sm font-medium text-foreground truncate">{record.name}</p>
                <p class="text-xs text-muted-foreground">{record.owner} · {record.amount} · {record.updatedAt}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <Badge variant={record.status === 'approved' ? 'default' : record.status === 'rejected' ? 'destructive' : 'secondary'}>
                  {(typeof entry === 'string' ? entry : entry?.text) ?? record.status}
                </Badge>
                {#if record.status !== 'approved'}
                  <Button variant="outline" size="sm" onclick={() => decideApproval(record.id, 'approved')}>Approve</Button>
                {/if}
                <Button variant="ghost" size="sm" onclick={() => { inspectedApproval = record; }}>Inspect</Button>
              </div>
            </div>
          {/each}
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet contentPercentage()}
    <div class="grid gap-4">
      <ChartContainer
        title="Weekly Workflow Volume"
        description="Daily processed items across clusters"
        data={trafficRows}
        showExportPng
        showBrush={false}
      >
        <AreaChart
          categories={trafficRows.map((d) => d.label)}
          series={WORKPLACE_TRAFFIC_SERIES.map((s) => ({ name: s.name, data: s.data.map((d) => d.value) }))}
          height={190}
          smooth
          showTooltip
        />
      </ChartContainer>
      <ProCard title="Traffic Mix" headerBordered>
        <div class="flex justify-center">
          <DonutChart data={CONTENT_MIX_SLICES} size={185} showTooltip />
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet secondary()}
    <ProCard title="Recent Activity" headerBordered>
      <Timeline items={activities} />
    </ProCard>
  {/snippet}

  {#snippet shortcuts()}
    <ProCard title="Quick Shortcuts" headerBordered>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('step-form')}>Launch wizard</Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('monitor')}>Service monitor</Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis')}>Revenue funnel</Button>
        <Button variant="outline" size="sm" onclick={() => { announcementModalOpen = true; }}>Post notice</Button>
      </div>
    </ProCard>
  {/snippet}

  {#snippet announcements()}
    <ProCard title="Announcements" headerBordered>
      {#snippet extra()}
        <Button variant="ghost" size="sm" onclick={() => { announcementModalOpen = true; }}>+ Add</Button>
      {/snippet}
      <div class="grid gap-2 text-xs">
        {#each announcementsList as notice (notice.title)}
          <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
            <span class="font-medium text-foreground">{notice.title}</span>
            <Badge variant={notice.tag === 'Pinned' ? 'secondary' : 'outline'}>{notice.tag}</Badge>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}

  {#snippet docs()}
    <ProCard title="Runbooks & Playbooks" headerBordered>
      <div class="flex flex-col gap-1.5 text-xs">
        <button type="button" class="text-left text-primary hover:underline" onclick={() => onNavigate?.('basic-detail')}>Operations onboarding guide</button>
        <button type="button" class="text-left text-primary hover:underline" onclick={() => onNavigate?.('advanced-detail')}>Incident escalation matrix</button>
        <button type="button" class="text-left text-primary hover:underline" onclick={() => onNavigate?.('user-settings')}>Security & token rotation</button>
      </div>
    </ProCard>
  {/snippet}
</WorkplaceTemplate>

<DetailDrawer
  open={inspectedApproval !== null}
  title={inspectedApproval?.name ?? 'Approval Inspection'}
  description={inspectedApproval ? `${inspectedApproval.owner} · ${inspectedApproval.region}` : ''}
  statusLabel={inspectedApproval?.status ?? ''}
  statusTone={inspectedApproval?.status === 'approved' ? 'success' : inspectedApproval?.status === 'rejected' ? 'danger' : 'warning'}
  onClose={() => { inspectedApproval = null; }}
>
  {#if inspectedApproval}
    <DescriptionList
      columns={1}
      bordered
      layout="horizontal"
      items={[
        { label: 'Record ID', value: inspectedApproval.id },
        { label: 'Owner', value: inspectedApproval.owner },
        { label: 'Budget Amount', value: inspectedApproval.amount },
        { label: 'Updated At', value: inspectedApproval.updatedAt },
      ]}
    />
  {/if}
  {#snippet footer()}
    {#if inspectedApproval}
      <div class="flex justify-end gap-2">
        <Button variant="destructive" size="sm" onclick={() => { if (inspectedApproval) decideApproval(inspectedApproval.id, 'rejected'); }}>Reject</Button>
        <Button size="sm" onclick={() => { if (inspectedApproval) decideApproval(inspectedApproval.id, 'approved'); }}>Approve</Button>
      </div>
    {/if}
  {/snippet}
</DetailDrawer>

<Modal.Root bind:open={announcementModalOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>Publish Workspace Announcement</Modal.Title>
      <Modal.Description>Broadcast an operational update to all workspace operators.</Modal.Description>
    </Modal.Header>
    <div class="py-3">
      <Input aria-label="Announcement text" placeholder="Enter announcement notice..." bind:value={newAnnouncementText} />
    </div>
    <Modal.Footer>
      <Button variant="outline" size="sm" onclick={() => { announcementModalOpen = false; }}>Cancel</Button>
      <Button size="sm" onclick={addAnnouncement}>Publish</Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
