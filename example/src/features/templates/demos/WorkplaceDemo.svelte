<script lang="ts">
  import { AreaChart, DonutChart } from '@svadmin/charts';
  import {
    Badge,
    Button,
    ChartContainer,
    Grid,
    ProCard,
    Progress,
    Statistic,
    Timeline,
    WorkplaceTemplate,
    toast,
  } from '@svadmin/ui';
  import {
    CONTENT_MIX_SLICES,
    INITIAL_LEDGER_RECORDS,
    LEDGER_STATUS_ENUM,
    WORKSPACE_ACTIVITIES,
    WORKPLACE_TRAFFIC_SERIES,
  } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const trafficRows = WORKPLACE_TRAFFIC_SERIES[0]?.data ?? [];
  const projectTracks = [
    { name: 'Zero-Trust SSO Migration', owner: 'Platform Team', progress: 86, status: 'On Track' },
    { name: 'Billing Quota Metering v2', owner: 'FinOps Squad', progress: 64, status: 'In Review' },
    { name: 'EU Audit Export Pipeline', owner: 'Compliance Core', progress: 45, status: 'At Risk' },
  ];
</script>

<WorkplaceTemplate
  title="Executive Workplace"
  eyebrow="Good morning, Avery Chen"
  description="Daily approvals, active release tracks, and service health at a glance."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('search-table')}>Browse ledger</Button>
    <Button size="sm" onclick={() => onNavigate?.('group-form')}>Create workspace</Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={4} gap="sm">
      <Statistic title="Active workstreams" value={24} trend="up" trendLabel="+6 this week" />
      <Statistic title="Median approval" value={3.2} precision={1} suffix="d" trend="down" trendLabel="-0.4d" />
      <Statistic title="SLA satisfaction" value={96.4} precision={1} suffix="%" trend="up" trendLabel="+2.1%" />
      <Statistic title="Online reviewers" value={18} trend="up" trendLabel="3 queues active" />
    </Grid>
  {/snippet}

  {#snippet primary()}
    <div class="grid gap-4">
      <ProCard title="Active Delivery Tracks" subTitle="Live milestone completion" headerBordered>
        {#snippet extra()}
          <Button variant="ghost" size="sm" onclick={() => onNavigate?.('card-list')}>View catalog</Button>
        {/snippet}
        <div class="grid gap-3 md:grid-cols-3">
          {#each projectTracks as track (track.name)}
            <div class="rounded-md border border-border bg-background p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-foreground truncate">{track.name}</span>
                <Badge variant={track.status === 'At Risk' ? 'destructive' : 'secondary'}>{track.status}</Badge>
              </div>
              <p class="text-xs text-muted-foreground">{track.owner}</p>
              <Progress value={track.progress} max={100} />
              <div class="text-right text-xs tabular-nums text-muted-foreground">{track.progress}% complete</div>
            </div>
          {/each}
        </div>
      </ProCard>

      <ProCard title="Priority Approvals" subTitle="Recent requests awaiting sign-off" headerBordered>
        <div class="divide-y divide-border/60">
          {#each INITIAL_LEDGER_RECORDS.slice(0, 4) as record (record.id)}
            {@const entry = LEDGER_STATUS_ENUM[record.status]}
            <div class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div class="min-w-0">
                <p class="text-sm font-medium text-foreground truncate">{record.name}</p>
                <p class="text-xs text-muted-foreground">{record.owner} · {record.amount} · {record.updatedAt}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <Badge variant={record.status === 'approved' ? 'default' : record.status === 'rejected' ? 'destructive' : 'secondary'}>
                  {(typeof entry === 'string' ? entry : entry?.text) ?? record.status}
                </Badge>
                <Button variant="ghost" size="sm" onclick={() => onNavigate?.('advanced-detail')}>Inspect</Button>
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
      <Timeline items={WORKSPACE_ACTIVITIES} />
    </ProCard>
  {/snippet}

  {#snippet shortcuts()}
    <ProCard title="Quick Shortcuts" headerBordered>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('step-form')}>Launch wizard</Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('monitor')}>Service monitor</Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis')}>Revenue funnel</Button>
        <Button variant="outline" size="sm" onclick={() => toast.success('Sync completed locally')}>Sync queue</Button>
      </div>
    </ProCard>
  {/snippet}

  {#snippet announcements()}
    <ProCard title="Announcements" headerBordered>
      <div class="grid gap-2 text-xs">
        <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
          <span class="font-medium text-foreground">Q1 compliance cutoff Friday 18:00 UTC</span>
          <Badge variant="secondary">Pinned</Badge>
        </div>
        <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
          <span class="font-medium text-foreground">Dual-reviewer guard enabled for high-tier quotas</span>
          <Badge variant="outline">Policy</Badge>
        </div>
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
