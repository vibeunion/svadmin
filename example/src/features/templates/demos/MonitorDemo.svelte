<script lang="ts">
  import { useList } from '@svadmin/core';
  import { AreaChart, GaugeChart, HeatmapChart } from '@svadmin/charts';
  import {
    Badge,
    Button,
    ChartContainer,
    DescriptionList,
    Grid,
    Input,
    MonitorTemplate,
    ProCard,
    toast,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { MONITOR_LATENCY_HEATMAP } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const servicesQuery = useList({ resource: demoContracts.store_services, pagination: { mode: 'off' } });
  const services = $derived(demoRenderers.store_services.records(servicesQuery.data?.data ?? []));

  let chatDraft = $state('');
  let incidentMessages = $state<Array<{ id: string; author: string; time: string; body: string }>>([
    { id: 'm1', author: 'Mina Park', time: '09:42', body: 'Transcode worker memory stabilized after autoscaling step.' },
    { id: 'm2', author: 'Noah Silva', time: '09:47', body: 'EU gateway latency dropped back below 45ms SLA threshold.' },
  ]);

  function postIncidentNote(): void {
    const body = chatDraft.trim();
    if (!body) return;
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    incidentMessages = [...incidentMessages, { id: `m-${Date.now()}`, author: 'On-Call Lead', time: stamp, body }];
    chatDraft = '';
    toast.success('Incident update posted');
  }

  let streaming = $state(false);
  let rps = $state(1420);
  let cpu = $state(68);
  let memory = $state(74);
  let brushRange = $state<[number, number] | null>(null);
  let seriesPoints = $state([
    { label: '09:40', value: 1210 },
    { label: '09:42', value: 1380 },
    { label: '09:44', value: 1295 },
    { label: '09:46', value: 1490 },
    { label: '09:48', value: 1360 },
    { label: '09:50', value: 1420 },
  ]);

  const visibleSeriesPoints = $derived.by(() => {
    if (!brushRange) return seriesPoints;
    const lo = Math.max(0, Math.min(brushRange[0], brushRange[1]));
    const hi = Math.min(seriesPoints.length - 1, Math.max(brushRange[0], brushRange[1]));
    return seriesPoints.slice(lo, hi + 1);
  });

  const availabilityThresholds = [
    { value: 95, tone: 'destructive' as const, label: 'Degraded' },
    { value: 99, tone: 'warning' as const, label: 'Watch' },
    { value: 100, tone: 'success' as const, label: 'Healthy' },
  ];

  $effect(() => {
    if (!streaming || typeof setInterval === 'undefined') return;
    const id = setInterval(() => {
      const nextRps = 1280 + Math.round((Date.now() % 320));
      const now = new Date();
      const stamp = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      rps = nextRps;
      cpu = 60 + (nextRps % 24);
      memory = 66 + (nextRps % 18);
      seriesPoints = [...seriesPoints.slice(-7), { label: stamp, value: nextRps }];
    }, 1500);
    return () => clearInterval(id);
  });

  const infoItems = $derived([
    { label: 'Cluster', value: 'prod-us-east-1' },
    { label: 'Ingress Channel', value: 'Web & Mobile Gateway' },
    { label: 'On-Call Rotation', value: 'Mina Park (Primary)' },
    { label: 'Throughput', value: `${rps.toLocaleString()} req/s nominal` },
  ]);
</script>

<MonitorTemplate
  title="Operations Live Monitor"
  description="Cluster SLA telemetry, regional P95 latency heatmap, and runtime controls."
>
  {#snippet actions()}
    <Button variant={streaming ? 'secondary' : 'outline'} size="sm" onclick={() => { streaming = !streaming; }}>
      {streaming ? 'Pause live feed' : 'Start live feed'}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('analysis')}>Open analytics</Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <GaugeChart value={cpu} max={100} unit="%" label="CPU Utilization" size="sm" subtext="Target < 80%" />
      <GaugeChart value={memory} max={100} unit="%" label="Memory Footprint" size="sm" subtext="32 GB pool" />
      <GaugeChart
        value={99.9}
        min={90}
        max={100}
        unit="%"
        label="API Availability"
        size="sm"
        thresholds={availabilityThresholds}
        subtext={`Current ${rps.toLocaleString()} req/s`}
      />
    </Grid>
  {/snippet}

  {#snippet chart()}
    <div class="grid gap-4">
      <ChartContainer
        title="Ingress Requests / sec"
        description="Rolling window with range brush and SVG/PNG export"
        data={seriesPoints}
        columns={[
          { key: 'label', label: 'Window' },
          { key: 'value', label: 'Ingress (req/s)' },
        ]}
        exportFilename="ingress-rps"
        bind:brushRange
        showExportPng
      >
        <AreaChart
          categories={visibleSeriesPoints.map((p) => p.label)}
          series={[{ name: 'Ingress RPS', data: visibleSeriesPoints.map((p) => p.value) }]}
          height={220}
          smooth
          showTooltip
        />
      </ChartContainer>

      <ProCard title="Regional Latency Matrix (ms)" subTitle="P95 edge response by window" headerBordered>
        <HeatmapChart data={MONITOR_LATENCY_HEATMAP} format={(v) => `${v}ms`} showTooltip class="w-full" />
      </ProCard>
    </div>
  {/snippet}

  {#snippet quickOperations()}
    <ProCard title="Quick Controls" headerBordered>
      <div class="flex flex-wrap gap-2">
        <Button size="sm" onclick={() => toast.success('Worker pool gracefully restarted')}>Restart workers</Button>
        <Button variant="outline" size="sm" onclick={() => toast.info('Edge signing token rotated')}>Rotate token</Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('advanced-detail')}>Open runbook</Button>
      </div>
    </ProCard>
  {/snippet}

  {#snippet status()}
    <ProCard title="Subsystem Health" headerBordered>
      <div class="grid gap-2 text-xs">
        {#each services as svc (svc.id)}
          <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
            <div><strong class="text-foreground">{svc.serviceName}</strong><p class="text-muted-foreground">{svc.notes}</p></div>
            <Badge variant={svc.status === 'review' ? 'secondary' : 'default'}>{svc.latencyBudgetMs}ms</Badge>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}

  {#snippet information()}
    <ProCard title="Cluster Metadata" headerBordered>
      <DescriptionList items={infoItems} columns={1} layout="horizontal" />
    </ProCard>
  {/snippet}

  {#snippet chat()}
    <ProCard title="Incident Room" headerBordered>
      <div class="space-y-2 text-xs">
        {#each incidentMessages as msg (msg.id)}
          <div class="rounded border border-border/60 p-2.5">
            <div class="flex justify-between font-medium"><span>{msg.author}</span><span class="text-muted-foreground">{msg.time}</span></div>
            <p class="mt-1 text-muted-foreground">{msg.body}</p>
          </div>
        {/each}
        {#if chatDraft.trim()}
          <div class="rounded border border-dashed border-primary/50 bg-primary/5 p-2 text-muted-foreground">
            <span class="font-medium text-foreground">Live preview:</span> {chatDraft}
          </div>
        {/if}
        <div class="flex gap-2 pt-1">
          <Input aria-label="Incident update" placeholder="Post status update..." bind:value={chatDraft} />
          <Button size="sm" onclick={postIncidentNote}>Send</Button>
        </div>
      </div>
    </ProCard>
  {/snippet}
</MonitorTemplate>
