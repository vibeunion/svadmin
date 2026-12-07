<script lang="ts">
  import { AreaChart, GaugeChart, HeatmapChart } from '@svadmin/charts';
  import {
    Badge,
    Button,
    ChartContainer,
    DescriptionList,
    Grid,
    MonitorTemplate,
    ProCard,
    toast,
  } from '@svadmin/ui';
  import { MONITOR_LATENCY_HEATMAP } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  let streaming = $state(false);
  let rps = $state(1420);
  let cpu = $state(68);
  let memory = $state(74);
  let seriesPoints = $state([
    { label: '09:40', value: 1210 },
    { label: '09:42', value: 1380 },
    { label: '09:44', value: 1295 },
    { label: '09:46', value: 1490 },
    { label: '09:48', value: 1360 },
    { label: '09:50', value: 1420 },
  ]);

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

  const infoItems = [
    { label: 'Cluster', value: 'prod-us-east-1' },
    { label: 'Ingress Channel', value: 'Web & Mobile Gateway' },
    { label: 'On-Call Rotation', value: 'Mina Park (Primary)' },
    { label: 'Throughput', value: '1,420 req/s nominal' },
  ];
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
      <GaugeChart value={99.9} min={90} max={100} unit="%" label="API Availability" size="sm" subtext="Current {rps} req/s" />
    </Grid>
  {/snippet}

  {#snippet chart()}
    <div class="grid gap-4">
      <ChartContainer
        title="Ingress Requests / sec"
        description="Rolling window with range brush and SVG/PNG export"
        data={seriesPoints}
        showExportPng
      >
        <AreaChart
          categories={seriesPoints.map((p) => p.label)}
          series={[{ name: 'Ingress RPS', data: seriesPoints.map((p) => p.value) }]}
          height={220}
          smooth
          showTooltip
        />
      </ChartContainer>

      <ProCard title="Regional Latency Matrix (ms)" subTitle="P95 edge response by window" headerBordered>
        <HeatmapChart data={MONITOR_LATENCY_HEATMAP} format={(v) => `${v}ms`} showTooltip />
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
        <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
          <div><strong class="text-foreground">Ingestion pipeline</strong><p class="text-muted-foreground">Zero consumer lag across partitions.</p></div>
          <Badge>Healthy</Badge>
        </div>
        <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
          <div><strong class="text-foreground">Transcode queue</strong><p class="text-muted-foreground">2 background jobs waiting on worker.</p></div>
          <Badge variant="secondary">Degraded</Badge>
        </div>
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
        <div class="rounded border border-border/60 p-2.5">
          <div class="flex justify-between font-medium"><span>Mina Park</span><span class="text-muted-foreground">09:42</span></div>
          <p class="mt-1 text-muted-foreground">Transcode worker memory stabilized after autoscaling step.</p>
        </div>
        <div class="rounded border border-border/60 p-2.5">
          <div class="flex justify-between font-medium"><span>Noah Silva</span><span class="text-muted-foreground">09:47</span></div>
          <p class="mt-1 text-muted-foreground">EU gateway latency dropped back below 45ms SLA threshold.</p>
        </div>
      </div>
    </ProCard>
  {/snippet}
</MonitorTemplate>
