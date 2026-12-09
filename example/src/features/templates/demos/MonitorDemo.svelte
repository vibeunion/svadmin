<script lang="ts">
  import { useList } from '@svadmin/core';
  import { AreaChart, GaugeChart, HeatmapChart } from '@svadmin/charts';
  import { Radio, Signal } from '@lucide/svelte';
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
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  const servicesQuery = useList({ resource: demoContracts.store_services, pagination: { mode: 'off' } });
  const services = $derived(demoRenderers.store_services.records(servicesQuery.data?.data ?? []));

  let chatDraft = $state('');
  let customMessages = $state<Array<{ id: string; author: string; time: string; body: string }>>([]);
  const baseMessages = $derived([
    {
      id: 'm1',
      author: 'Mina Park',
      time: '09:42',
      body: ti.text('Transcode worker memory stabilized after autoscaling step.', '转码节点扩容后内存占用已回落至安全水位。'),
    },
    {
      id: 'm2',
      author: 'Noah Silva',
      time: '09:47',
      body: ti.text('EU gateway latency dropped back below 45ms SLA threshold.', '欧洲网关延迟已恢复至 45ms SLA 阈值以下。'),
    },
  ]);
  const incidentMessages = $derived([...baseMessages, ...customMessages]);

  function postIncidentNote(): void {
    const body = chatDraft.trim();
    if (!body) return;
    const seq = customMessages.length + 1;
    const stamp = `09:${String(50 + seq).padStart(2, '0')}`;
    customMessages = [
      ...customMessages,
      { id: `m-custom-${seq}`, author: ti.text('On-Call Lead', '值班负责人'), time: stamp, body },
    ];
    chatDraft = '';
    toast.success(ti.text('Incident update posted', '值守动态已发送'));
  }

  // Deterministic seeded waveform instead of naive Date.now() jitter
  const DETERMINISTIC_RPS_STREAM = [1310, 1465, 1390, 1525, 1440, 1580, 1495, 1365];
  let tickIndex = $state(0);
  let streaming = $state(false);
  let rps = $state(1420);
  let cpu = $state(68);
  let memory = $state(74);
  let brushRange = $state<[number, number] | null>(null);
  let selectedTelemetry = $state<{ title: string; detail: string } | null>(null);
  let seriesPoints = $state([
    { label: '09:40', value: 1210 },
    { label: '09:42', value: 1380 },
    { label: '09:44', value: 1295 },
    { label: '09:46', value: 1490 },
    { label: '09:48', value: 1360 },
    { label: '09:50', value: 1420 },
  ]);

  const ingressSeries = $derived([
    { name: ti.text('Ingress RPS', '实时请求速率'), data: seriesPoints.map((p) => p.value) },
  ]);
  const latencyColumns = $derived([
    { key: 'y', label: ti.text('Region', '区域') },
    { key: 'x', label: ti.text('Window', '时段') },
    { key: 'value', label: ti.text('P95 (ms)', 'P95 延迟 (ms)') },
  ]);

  const availabilityThresholds = $derived([
    { value: 95, tone: 'destructive' as const, label: ti.text('Degraded', '降级') },
    { value: 99, tone: 'warning' as const, label: ti.text('Watch', '预警') },
    { value: 100, tone: 'success' as const, label: ti.text('Healthy', '健康') },
  ]);

  $effect(() => {
    if (!streaming || typeof setInterval === 'undefined') return;
    const id = setInterval(() => {
      const nextIdx = (tickIndex + 1) % DETERMINISTIC_RPS_STREAM.length;
      const nextRps = DETERMINISTIC_RPS_STREAM[nextIdx] ?? 1420;
      const totalSeconds = 52 + tickIndex * 2;
      const min = String(Math.floor(totalSeconds / 60) + 9).padStart(2, '0');
      const sec = String(totalSeconds % 60).padStart(2, '0');
      tickIndex += 1;
      rps = nextRps;
      cpu = 60 + (nextRps % 24);
      memory = 66 + (nextRps % 18);
      seriesPoints = [...seriesPoints.slice(-7), { label: `${min}:${sec}`, value: nextRps }];
    }, 1500);
    return () => clearInterval(id);
  });

  const echartsPromise = import('@svadmin/charts/echarts');
  const layerChartPromise = import('@svadmin/charts/layerchart');

  const infoItems = $derived([
    { label: ti.text('Cluster', '集群标识'), value: 'prod-us-east-1' },
    { label: ti.text('Ingress Channel', '接入通道'), value: ti.text('Web & Mobile Gateway', 'Web 与移动端网关') },
    { label: ti.text('On-Call Rotation', '当前值守'), value: 'Mina Park' },
    { label: ti.text('Throughput', '实时吞吐'), value: `${rps.toLocaleString()} req/s` },
  ]);
</script>

<MonitorTemplate
  title={ti.text('Operations Live Monitor', '实时监控中心')}
  description={ti.text(
    'Cluster SLA telemetry, live stream preview, regional P95 latency heatmap, and runtime controls.',
    '集成实时流预览、集群 SLA 仪表盘、区域 P95 延迟热力图与值守事件流。',
  )}
>
  {#snippet actions()}
    <Button variant={streaming ? 'secondary' : 'outline'} size="sm" onclick={() => { streaming = !streaming; }}>
      {streaming ? ti.text('Pause live feed', '暂停推送') : ti.text('Start live feed', '开启实时流')}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('analysis')}>
      {ti.text('Open analytics', '进入分析页')}
    </Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <GaugeChart value={cpu} max={100} unit="%" label={ti.text('CPU Utilization', 'CPU 使用率')} size="sm" locale={ti.locale} subtext={ti.text('Target < 80%', '目标阈值 < 80%')} />
      <GaugeChart value={memory} max={100} unit="%" label={ti.text('Memory Footprint', '内存占用率')} size="sm" locale={ti.locale} subtext={ti.text('32 GB pool', '32 GB 节点池')} />
      <GaugeChart
        value={99.9}
        min={90}
        max={100}
        unit="%"
        label={ti.text('API Availability', '接口可用性')}
        size="sm"
        locale={ti.locale}
        thresholds={availabilityThresholds}
        subtext={`${rps.toLocaleString()} req/s`}
      />
    </Grid>
  {/snippet}

  {#snippet chart()}
    <div class="grid gap-4">
      <ProCard
        title={ti.text('Studio & Stream Preview', '推流通道状态预览')}
        subTitle={ti.text('Primary edge ingest encoder', '主干边缘推流与编码链路')}
        headerBordered
      >
        {#snippet extra()}
          <Badge variant={streaming ? 'default' : 'secondary'} class="inline-flex items-center gap-1">
            <Radio class="h-3 w-3" aria-hidden="true" />
            {streaming ? ti.text('LIVE', '推流中') : ti.text('STANDBY', '待机')}
          </Badge>
        {/snippet}
        <div class="grid gap-3 sm:grid-cols-4 text-xs">
          <div class="rounded-md border border-border/70 bg-muted/20 p-3">
            <span class="text-muted-foreground">{ti.text('Resolution', '分辨率')}</span>
            <p class="mt-1 font-semibold text-foreground">1920 × 1080</p>
          </div>
          <div class="rounded-md border border-border/70 bg-muted/20 p-3">
            <span class="text-muted-foreground">{ti.text('Frame Rate', '帧率')}</span>
            <p class="mt-1 font-semibold text-foreground tabular-nums">60 fps</p>
          </div>
          <div class="rounded-md border border-border/70 bg-muted/20 p-3">
            <span class="text-muted-foreground">{ti.text('Bitrate', '码率')}</span>
            <p class="mt-1 font-semibold text-foreground tabular-nums">{(rps * 3.2).toFixed(0)} kbps</p>
          </div>
          <div class="rounded-md border border-border/70 bg-muted/20 p-3">
            <span class="text-muted-foreground">{ti.text('Signal Health', '链路质量')}</span>
            <p class="mt-1 inline-flex items-center gap-1 font-semibold text-primary">
              <Signal class="h-3.5 w-3.5" aria-hidden="true" />
              {ti.text('Optimal', '极佳')}
            </p>
          </div>
        </div>
      </ProCard>

      {#if selectedTelemetry}
        <div class="flex items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs" role="status">
          <div>
            <span class="font-semibold text-foreground">{selectedTelemetry.title}</span>
            <span class="ms-2 text-muted-foreground">{selectedTelemetry.detail}</span>
          </div>
          <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={() => { selectedTelemetry = null; }}>
            {ti.text('Clear', '清除')}
          </Button>
        </div>
      {/if}

      <ChartContainer
        title={ti.text('Ingress Requests / sec', '入口请求速率 (req/s)')}
        description={ti.text('Rolling window with range brush and SVG/PNG export', '支持区间刷选与 SVG/PNG 导出')}
        data={seriesPoints}
        columns={[
          { key: 'label', label: ti.text('Window', '时间窗口') },
          { key: 'value', label: ti.text('Ingress (req/s)', '请求数 (req/s)') },
        ]}
        exportFilename="ingress-rps"
        bind:brushRange
        showExportPng
      >
        <AreaChart
          categories={seriesPoints.map((p) => p.label)}
          series={ingressSeries}
          height={220}
          smooth
          locale={ti.locale}
          showLegend
          showTooltip
          onBrushChange={(next) => { brushRange = next; }}
          onSelect={(payload) => {
            const val = payload.values[0]?.value ?? 0;
            selectedTelemetry = {
              title: `${ti.text('Window', '窗口')} ${payload.label}`,
              detail: `${val.toLocaleString()} req/s`,
            };
          }}
        />
      </ChartContainer>

      <ChartContainer
        title={ti.text('Regional Latency Matrix (ms)', '区域延迟热力矩阵 (ms)')}
        description={ti.text('P95 edge response by window', '各时段边缘节点 P95 响应耗时')}
        data={MONITOR_LATENCY_HEATMAP}
        columns={latencyColumns}
        exportFilename="regional-latency-matrix"
        showBrush={false}
        showExportPng
      >
        <HeatmapChart
          data={MONITOR_LATENCY_HEATMAP}
          format={(v) => `${v}ms`}
          locale={ti.locale}
          showTooltip
          onSelect={(cell) => {
            selectedTelemetry = {
              title: `${cell.y} · ${cell.x}`,
              detail: `P95 ${cell.value}ms`,
            };
          }}
          class="w-full"
        />
      </ChartContainer>
      <div class="grid gap-4 lg:grid-cols-2">
        <ProCard
          title={ti.text('ECharts SLA Latency Spectrum', 'ECharts 延迟分布曲线')}
          subTitle={ti.text('Lazy-loaded @svadmin/charts/echarts runtime', '按需加载 ECharts 渲染器')}
          headerBordered
        >
          {#await echartsPromise}
            <div class="h-52 animate-pulse rounded bg-muted/40"></div>
          {:then ec}
            <ec.EChart
              height={210}
              locale={ti.locale}
              dir={ti.dir}
              showExport
              exportFilename="monitor-echarts-latency"
              option={ec.createAreaOption({
                categories: seriesPoints.map((p) => p.label),
                showLegend: true,
                series: [
                  { name: ti.text('Ingress RPS', '请求速率'), data: seriesPoints.map((p) => p.value), smooth: true, area: true },
                ],
              })}
            />
          {:catch}
            <p class="py-8 text-center text-xs text-muted-foreground">{ti.text('ECharts adapter unavailable', 'ECharts 加载失败')}</p>
          {/await}
        </ProCard>

        <ProCard
          title={ti.text('LayerChart Throughput Envelope', 'LayerChart 吞吐包络图')}
          subTitle={ti.text('Lazy-loaded @svadmin/charts/layerchart runtime', '按需加载 LayerChart 渲染器')}
          headerBordered
        >
          {#await layerChartPromise}
            <div class="h-52 animate-pulse rounded bg-muted/40"></div>
          {:then lc}
            <lc.LayerAreaChart
              data={seriesPoints.map((p) => ({ label: p.label, ingress: p.value, target: 1350 }))}
              seriesKeys={['ingress', 'target']}
              height={210}
              locale={ti.locale}
              dir={ti.dir}
              showExport
              exportFilename="monitor-layerchart-throughput"
              smooth
              showLegend
              showTooltip
            />
          {:catch}
            <p class="py-8 text-center text-xs text-muted-foreground">{ti.text('LayerChart adapter unavailable', 'LayerChart 加载失败')}</p>
          {/await}
        </ProCard>
      </div>
    </div>
  {/snippet}

  {#snippet quickOperations()}
    <ProCard title={ti.text('Quick Controls', '快捷控制')} headerBordered>
      <div class="flex flex-wrap gap-2">
        <Button size="sm" onclick={() => toast.success(ti.text('Worker pool gracefully restarted', '工作节点池已完成平滑重启'))}>
          {ti.text('Restart workers', '重启工作节点')}
        </Button>
        <Button variant="outline" size="sm" onclick={() => toast.info(ti.text('Edge signing token rotated', '边缘签名密钥已轮换'))}>
          {ti.text('Rotate token', '轮换密钥')}
        </Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('advanced-detail')}>
          {ti.text('Open runbook', '应急预案')}
        </Button>
      </div>
    </ProCard>
  {/snippet}

  {#snippet status()}
    <ProCard title={ti.text('Subsystem Health', '子系统健康度')} headerBordered>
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
    <ProCard title={ti.text('Cluster Metadata', '集群信息')} headerBordered>
      <DescriptionList items={infoItems} columns={1} layout="horizontal" />
    </ProCard>
  {/snippet}

  {#snippet chat()}
    <ProCard title={ti.text('Incident Room', '值守沟通流')} headerBordered>
      <div class="space-y-2 text-xs">
        {#each incidentMessages as msg (msg.id)}
          <div class="rounded border border-border/60 p-2.5">
            <div class="flex justify-between font-medium"><span>{msg.author}</span><span class="text-muted-foreground">{msg.time}</span></div>
            <p class="mt-1 text-muted-foreground">{msg.body}</p>
          </div>
        {/each}
        {#if chatDraft.trim()}
          <div class="rounded border border-dashed border-primary/50 bg-primary/5 p-2 text-muted-foreground">
            <span class="font-medium text-foreground">{ti.text('Live preview:', '实时预览：')}</span> {chatDraft}
          </div>
        {/if}
        <div class="flex gap-2 pt-1">
          <Input
            aria-label={ti.text('Incident update', '值守消息')}
            placeholder={ti.text('Post status update...', '输入处理进展…')}
            bind:value={chatDraft}
          />
          <Button size="sm" onclick={postIncidentNote}>{ti.text('Send', '发送')}</Button>
        </div>
      </div>
    </ProCard>
  {/snippet}
</MonitorTemplate>
