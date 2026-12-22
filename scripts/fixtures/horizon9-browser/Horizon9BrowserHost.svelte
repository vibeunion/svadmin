<script lang="ts">
  import TableTransfer from '../../../packages/ui/src/components/TableTransfer.svelte';
  import Watermark, { type WatermarkTamperDetail } from '../../../packages/ui/src/components/Watermark.svelte';
  import TypographyText from '../../../packages/ui/src/components/TypographyText.svelte';
  import SplitGroup from '../../../packages/ui/src/components/SplitGroup.svelte';
  import LineChart from '../../../packages/charts/src/components/LineChart.svelte';

  const ROWS_5000 = Array.from({ length: 5000 }, (_, i) => ({
    key: `row-${i}`,
    title: `Node-${String(i).padStart(4, '0')}`,
    region: i % 2 === 0 ? 'ap-east' : 'eu-west',
  }));

  let transferTargets = $state<(string | number)[]>(['row-1', 'row-3']);
  let tamperEvents = $state<WatermarkTamperDetail[]>([]);
  let syncedBrushRange = $state<[number, number] | null>(null);
  let editableHeading = $state('初始标题');
  let splitRatios = $state<number[]>([0.25, 0.5, 0.25]);

  const categories = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const cpuSeries = [{ name: 'CPU %', data: [22, 36, 48, null, 61, 55, 42, 38] }];
  const latencySeries = [{ name: 'P99 ms', data: [110, 145, 190, 240, 210, 175, 132, 118] }];
</script>

<main class="mx-auto max-w-6xl space-y-8 p-6">
  <section data-testid="section-virtual-transfer" class="space-y-2">
    <h2 class="text-sm font-semibold">1. 5,000-row Virtualized TableTransfer</h2>
    <div data-testid="transfer-target-count">{transferTargets.length}</div>
    <TableTransfer
      dataSource={ROWS_5000}
      targetKeys={transferTargets}
      virtual={true}
      itemHeight={36}
      viewportHeight={280}
      columns={[
        { dataIndex: 'title', title: '实例名称' },
        { dataIndex: 'region', title: '可用区' },
      ]}
      onchange={(next) => {
        transferTargets = next;
      }}
    />
  </section>

  <section data-testid="section-watermark" class="space-y-2">
    <h2 class="text-sm font-semibold">2. Anti-Tamper Watermark Self-Healing</h2>
    <div data-testid="watermark-tamper-count">{tamperEvents.length}</div>
    <div data-testid="watermark-last-tamper">{tamperEvents.at(-1)?.kind ?? 'none'}</div>
    <Watermark
      content={['INTERNAL AUDIT', 'ZHD-OPS-2026']}
      antiTamper={true}
      lineStyles={[
        { fontWeight: 'bold', fontSize: 15 },
        { fontStyle: 'italic', fontSize: 12 },
      ]}
      onTamper={(detail) => {
        tamperEvents = [...tamperEvents, detail];
      }}
      class="h-40 rounded-md border border-border p-4"
    >
      <p class="text-xs text-muted-foreground">Protected financial ledger viewport</p>
    </Watermark>
  </section>

  <section data-testid="section-chart-sync" class="space-y-3">
    <h2 class="text-sm font-semibold">3. Cross-Chart Sync &amp; Brush Writeback</h2>
    <div data-testid="synced-brush-output">
      {syncedBrushRange ? `${syncedBrushRange[0]}..${syncedBrushRange[1]}` : 'none'}
    </div>
    <div class="grid grid-cols-2 gap-4">
      <div data-testid="chart-primary">
        <LineChart
          {categories}
          series={cpuSeries}
          syncId="ops-telemetry-sync"
          connectNulls={false}
          brush={true}
          height={180}
          onBrushChange={(range) => {
            syncedBrushRange = range;
          }}
        />
      </div>
      <div data-testid="chart-secondary">
        <LineChart
          {categories}
          series={latencySeries}
          syncId="ops-telemetry-sync"
          brush={true}
          height={180}
        />
      </div>
    </div>
  </section>

  <section data-testid="section-ime-split" class="space-y-4">
    <h2 class="text-sm font-semibold">4. IME Guard &amp; Normalized SplitGroup</h2>
    <div data-testid="editable-value">{editableHeading}</div>
    <div data-testid="editable-host">
      <TypographyText
        editable={{
          triggerType: 'both',
          onChange: (next) => {
            editableHeading = next;
          },
        }}
      >
        {editableHeading}
      </TypographyText>
    </div>

    <div data-testid="split-ratios-readout">
      {splitRatios.map((r) => r.toFixed(4)).join(',')}
    </div>
    <div class="h-40 w-[800px]" data-testid="split-host">
      <SplitGroup
        bind:ratios={splitRatios}
        cascade={true}
        panes={[
          { id: 'nav', label: 'Nav', defaultRatio: 0.25, minRatio: 0.1 },
          { id: 'editor', label: 'Editor', defaultRatio: 0.5, minRatio: 0.2 },
          { id: 'inspector', label: 'Inspector', defaultRatio: 0.25, minRatio: 0.1 },
        ]}
      >
        {#snippet pane({ pane, ratio })}
          <div class="p-3 text-xs">{pane.label}: {(ratio * 100).toFixed(1)}%</div>
        {/snippet}
      </SplitGroup>
    </div>
  </section>
</main>
