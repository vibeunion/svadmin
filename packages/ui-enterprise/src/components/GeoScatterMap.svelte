<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { GeoProjectionType } from '@svadmin/charts/components/geo-maps.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    GEO_MACRO_CONTOURS,
    projectGeoJsonToContours,
    type GeoScatterFeatureCollection,
  } from './geo-map-paths.js';
  import { getRegisteredGeoAtlas, loadGeoAtlas, type GeoAtlasInput } from './geo-atlas-loader.js';

  const i18n = useTranslation();

  export interface GeoRegionData {
    id: string;
    name: string;
    value: number;
    subtext?: string | undefined;
    status?: 'normal' | 'warning' | 'critical' | 'highlight' | undefined;
    x?: number | undefined;
    y?: number | undefined;
    subRegions?: GeoRegionData[] | undefined;
    geoJson?: GeoScatterFeatureCollection | undefined;
  }

  export interface GeoScatterMapProps {
    title?: string | undefined;
    subtitle?: string | undefined;
    regions?: GeoRegionData[] | undefined;
    metricLabel?: string | undefined;
    selectedRegionId?: string | undefined;
    showBubbles?: boolean | undefined;
    geoJson?: GeoScatterFeatureCollection | undefined;
    atlas?: string | GeoAtlasInput | undefined;
    atlasFetcher?: typeof fetch | undefined;
    projection?: GeoProjectionType | undefined;
    zoomable?: boolean | undefined;
    pannable?: boolean | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    onretry?: (() => void) | undefined;
    class?: string | undefined;
    onSelectRegion?: ((region: GeoRegionData) => void) | undefined;
  }

  function createDefaultRegions(zh: boolean): GeoRegionData[] {
    if (zh) {
      return [
        { id: 'east', name: '华东大区 (上海/江浙)', value: 4820, x: 78, y: 58, status: 'highlight', subtext: '含5个超级算力中心' },
        { id: 'south', name: '华南大区 (广深/港澳)', value: 3650, x: 68, y: 82, status: 'normal', subtext: '跨境核心中继集群' },
        { id: 'north', name: '华北大区 (京津冀)', value: 4120, x: 72, y: 35, status: 'normal', subtext: '主核心控制节点' },
        { id: 'central', name: '华中大区 (两湖/河南)', value: 2450, x: 60, y: 60, status: 'normal', subtext: '灾备冷备存储仓' },
        { id: 'southwest', name: '西南大区 (成渝/云贵)', value: 3100, x: 42, y: 68, status: 'warning', subtext: '水冷水电高能效算力' },
        { id: 'northwest', name: '西北大区 (陕甘宁青新)', value: 1850, x: 30, y: 38, status: 'normal', subtext: '西数东算绿色基地' },
        { id: 'northeast', name: '东北大区 (黑吉辽)', value: 1280, x: 86, y: 22, status: 'normal', subtext: '北方边缘缓存池' },
      ];
    }
    return [
      { id: 'east', name: 'East Cluster (Shanghai)', value: 4820, x: 78, y: 58, status: 'highlight', subtext: '5 supercompute hubs' },
      { id: 'south', name: 'South Cluster (Shenzhen)', value: 3650, x: 68, y: 82, status: 'normal', subtext: 'Cross-border relay edge' },
      { id: 'north', name: 'North Cluster (Beijing)', value: 4120, x: 72, y: 35, status: 'normal', subtext: 'Primary control plane' },
      { id: 'central', name: 'Central Cluster (Wuhan)', value: 2450, x: 60, y: 60, status: 'normal', subtext: 'Cold disaster recovery' },
      { id: 'southwest', name: 'Southwest Cluster (Chengdu)', value: 3100, x: 42, y: 68, status: 'warning', subtext: 'Hydro-cooled AI cluster' },
      { id: 'northwest', name: 'Northwest Cluster (Xi-an)', value: 1850, x: 30, y: 38, status: 'normal', subtext: 'Green energy compute base' },
      { id: 'northeast', name: 'Northeast Cluster (Shenyang)', value: 1280, x: 86, y: 22, status: 'normal', subtext: 'Northern edge cache pool' },
    ];
  }

  const uid = $props.id();

  const {
    title,
    subtitle,
    regions: regionsProp = undefined,
    metricLabel,
    selectedRegionId = undefined,
    showBubbles = true,
    geoJson = undefined,
    atlas = undefined,
    atlasFetcher = undefined,
    projection = 'equirectangular',
    zoomable = true,
    pannable = true,
    loading = false,
    error = null,
    onretry = undefined,
    class: className = '',
    onSelectRegion = undefined,
  }: GeoScatterMapProps = $props();

  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);
  const baseRegions = $derived(regionsProp ?? createDefaultRegions(isZh));

  let drillStack = $state<GeoRegionData[]>([]);
  let activeRegionId = $state<string | undefined>(untrack(() => selectedRegionId ?? regionsProp?.[0]?.id));
  let hoveredRegionId = $state<string | null>(null);
  let zoomLevel = $state(1);
  let panX = $state(0);
  let panY = $state(0);
  let mapViewportEl = $state<HTMLDivElement | null>(null);
  let viewportWidth = $state(400);
  let viewportHeight = $state(280);
  let panDrag = $state<{
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);

  let resolvedAtlasGeoJson = $state<GeoScatterFeatureCollection | undefined>(
    untrack(() => (typeof atlas === 'string' ? getRegisteredGeoAtlas(atlas) : undefined)),
  );
  let atlasLoadError = $state<string>('');

  $effect(() => {
    if (!atlas) {
      resolvedAtlasGeoJson = undefined;
      atlasLoadError = '';
      return;
    }
    if (typeof atlas === 'string') {
      const syncAtlas = getRegisteredGeoAtlas(atlas);
      if (syncAtlas) {
        resolvedAtlasGeoJson = syncAtlas;
        atlasLoadError = '';
        return;
      }
    }
    let cancelled = false;
    loadGeoAtlas(atlas, atlasFetcher)
      .then((collection) => {
        if (!cancelled) {
          resolvedAtlasGeoJson = collection;
          atlasLoadError = '';
        }
      })
      .catch((err) => {
        if (!cancelled) {
          atlasLoadError = err instanceof Error ? err.message : String(err);
        }
      });
    return () => {
      cancelled = true;
    };
  });

  const currentDrillRegion = $derived(
    drillStack.length > 0 ? drillStack[drillStack.length - 1] ?? null : null,
  );
  const currentLevelRegions = $derived(
    currentDrillRegion?.subRegions ?? baseRegions,
  );
  const activeGeoJson = $derived(currentDrillRegion?.geoJson ?? geoJson ?? resolvedAtlasGeoJson);

  const resolvedTitle = $derived(
    title ?? (isZh ? '业务地域空间分布拓扑图' : 'Regional Spatial Distribution Map'),
  );
  const resolvedSubtitle = $derived(
    subtitle ?? (isZh ? '轻量原生 SVG 矢量区划与散点热力分布' : 'Native SVG regional contours with proportional scatter heatmap'),
  );
  const resolvedMetricLabel = $derived(
    metricLabel ?? (isZh ? '并发连接数' : 'Concurrent Connections'),
  );
  const errorMessage = $derived(
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : error === true
          ? (isZh ? '地图数据加载失败' : 'Failed to load map data')
          : atlasLoadError,
  );

  $effect(() => {
    if (selectedRegionId !== undefined) {
      activeRegionId = selectedRegionId;
    }
  });

  onMount(() => {
    if (!mapViewportEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
        viewportWidth = entry.contentRect.width;
        viewportHeight = entry.contentRect.height;
      }
    });
    observer.observe(mapViewportEl);
    return () => observer.disconnect();
  });

  const gridPatternId = $derived(`geo-grid-${uid}`);
  const glowGradId = $derived(`geo-glow-${uid}`);

  const customContours = $derived(
    activeGeoJson ? projectGeoJsonToContours(activeGeoJson, projection) : null,
  );
  const activeContours = $derived(
    customContours && customContours.length > 0 ? customContours : GEO_MACRO_CONTOURS,
  );

  const contourCenterById = $derived.by(() => {
    const map = new Map<string, { x: number; y: number }>();
    if (!customContours) return map;
    for (const c of customContours) {
      map.set(c.id, { x: c.cx, y: c.cy });
      map.set(c.label, { x: c.cx, y: c.cy });
    }
    return map;
  });

  const resolvedRegions = $derived(
    currentLevelRegions.map((r) => {
      if (r.x !== undefined && r.y !== undefined) return r;
      const center = contourCenterById.get(r.id) ?? contourCenterById.get(r.name);
      return {
        ...r,
        x: r.x ?? center?.x ?? 50,
        y: r.y ?? center?.y ?? 50,
      };
    }),
  );

  const sortedRegions = $derived([...resolvedRegions].sort((a, b) => b.value - a.value));
  const maxValue = $derived(Math.max(...resolvedRegions.map((r) => r.value), 1));
  const totalValue = $derived(resolvedRegions.reduce((sum, r) => sum + Math.max(0, r.value), 0) || 1);

  const currentActiveRegion = $derived(
    resolvedRegions.find((r) => r.id === activeRegionId) ?? resolvedRegions[0],
  );
  const hoveredRegion = $derived(
    hoveredRegionId ? resolvedRegions.find((r) => r.id === hoveredRegionId) ?? null : null,
  );

  const viewBoxRect = $derived.by(() => {
    const size = 100 / zoomLevel;
    const baseOffset = (100 - size) / 2;
    const minCoord = -40;
    const maxCoord = Math.max(minCoord, 140 - size);
    const x = Math.max(minCoord, Math.min(maxCoord, baseOffset - panX));
    const y = Math.max(minCoord, Math.min(maxCoord, baseOffset - panY));
    return { x, y, width: size, height: size };
  });

  const viewBoxStr = $derived(
    `${viewBoxRect.x.toFixed(2)} ${viewBoxRect.y.toFixed(2)} ${viewBoxRect.width.toFixed(2)} ${viewBoxRect.height.toFixed(2)}`,
  );

  // 与 SVG `preserveAspectRatio="xMidYMid meet"` 完全对齐的浮层坐标投影
  function projectSvgToOverlayPct(svgX: number, svgY: number): { leftPct: number; topPct: number } {
    const boxW = Math.max(1, viewportWidth);
    const boxH = Math.max(1, viewportHeight);
    const scale = Math.min(boxW / viewBoxRect.width, boxH / viewBoxRect.height);
    const renderedW = viewBoxRect.width * scale;
    const renderedH = viewBoxRect.height * scale;
    const letterboxX = (boxW - renderedW) / 2;
    const letterboxY = (boxH - renderedH) / 2;
    const pxX = letterboxX + (svgX - viewBoxRect.x) * scale;
    const pxY = letterboxY + (svgY - viewBoxRect.y) * scale;
    return {
      leftPct: (pxX / boxW) * 100,
      topPct: (pxY / boxH) * 100,
    };
  }

  // 选取核心枢纽节点（优先 highlight，其次最大负载区域）绘制跨区骨干拓扑连线
  const hubRegion = $derived(
    resolvedRegions.find((r) => r.status === 'highlight') ?? sortedRegions[0] ?? null,
  );

  function drillIntoRegion(region: GeoRegionData) {
    if (!region.subRegions || region.subRegions.length === 0) return;
    drillStack = [...drillStack, region];
    activeRegionId = region.subRegions[0]?.id;
    hoveredRegionId = null;
    panX = 0;
    panY = 0;
    zoomLevel = 1;
  }

  function drillToLevel(index: number) {
    if (index < 0) {
      drillStack = [];
      activeRegionId = baseRegions[0]?.id;
    } else {
      drillStack = drillStack.slice(0, index + 1);
      activeRegionId = drillStack[drillStack.length - 1]?.subRegions?.[0]?.id;
    }
    hoveredRegionId = null;
    panX = 0;
    panY = 0;
    zoomLevel = 1;
  }

  function handleSelect(region: GeoRegionData) {
    if (panDrag?.moved) return;
    activeRegionId = region.id;
    onSelectRegion?.(region);
    if (region.subRegions && region.subRegions.length > 0) {
      drillIntoRegion(region);
    }
  }

  function zoomIn() {
    zoomLevel = Math.min(4, Number((zoomLevel + 0.5).toFixed(2)));
  }

  function zoomOut() {
    zoomLevel = Math.max(1, Number((zoomLevel - 0.5).toFixed(2)));
    if (zoomLevel <= 1) {
      panX = 0;
      panY = 0;
    }
  }

  function resetZoom() {
    zoomLevel = 1;
    panX = 0;
    panY = 0;
  }

  function handleSvgPointerDown(e: PointerEvent) {
    if (!pannable || e.button > 0) return;
    const target = e.target as Element | null;
    if (target?.closest?.('[data-geo-bubble]')) return;
    panDrag = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: panX,
      origPanY: panY,
      moved: false,
    };
  }

  function handleSvgPointerMove(e: PointerEvent) {
    if (!panDrag) return;
    const dxPx = e.clientX - panDrag.startClientX;
    const dyPx = e.clientY - panDrag.startClientY;
    if (!panDrag.moved && Math.hypot(dxPx, dyPx) > 3) {
      panDrag = { ...panDrag, moved: true };
    }
    const boxW = Math.max(1, viewportWidth);
    const boxH = Math.max(1, viewportHeight);
    const scale = Math.min(boxW / viewBoxRect.width, boxH / viewBoxRect.height);
    panX = Math.max(-40, Math.min(40, panDrag.origPanX + dxPx / scale));
    panY = Math.max(-40, Math.min(40, panDrag.origPanY + dyPx / scale));
  }

  function handleSvgPointerUp() {
    panDrag = null;
  }

  function statusColorVar(status?: string): string {
    switch (status) {
      case 'warning':
        return 'var(--warning)';
      case 'critical':
        return 'var(--destructive)';
      case 'normal':
        return 'var(--chart-2, var(--primary))';
      default:
        return 'var(--primary)';
    }
  }

  function getStatusBadge(status?: string): { label: string; class: string } {
    switch (status) {
      case 'highlight':
        return {
          label: isZh ? '重点区域' : 'Highlight',
          class: 'bg-primary/10 text-primary border-primary/20',
        };
      case 'warning':
        return {
          label: isZh ? '算力预警' : 'Warning',
          class: 'bg-warning/10 text-warning border-warning/20',
        };
      case 'critical':
        return {
          label: isZh ? '负载超限' : 'Critical',
          class: 'bg-destructive/10 text-destructive border-destructive/20',
        };
      default:
        return {
          label: isZh ? '运行正常' : 'Healthy',
          class: 'bg-success/10 text-success border-success/20',
        };
    }
  }
</script>

<div
  class="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm {className}"
  data-svadmin-component="GeoScatterMap"
  data-zoom={zoomLevel}
  data-pan={`${panX.toFixed(1)},${panY.toFixed(1)}`}
  data-drill-depth={drillStack.length}
>
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
    <div class="flex items-center gap-2.5">
      <div class="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <div>
        <h3 class="text-sm font-medium text-foreground">{resolvedTitle}</h3>
        <p class="text-xs text-muted-foreground">{resolvedSubtitle}</p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <span class="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
        <span class="h-1.5 w-1.5 rounded-full bg-success"></span>
        {isZh ? '实时动态心跳' : 'Live Heartbeat'}
      </span>
    </div>
  </div>

  {#if drillStack.length > 0}
    <nav
      class="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 rounded-md px-3 py-1.5 border border-border/60"
      aria-label={isZh ? '地理区域层级导航' : 'Region drilldown breadcrumb'}
      data-geo-breadcrumb
    >
      <button
        type="button"
        class="hover:text-foreground font-medium cursor-pointer"
        data-geo-drill-root
        onclick={() => drillToLevel(-1)}
      >
        {isZh ? '全部区域' : 'All Regions'}
      </button>
      {#each drillStack as levelRegion, idx (levelRegion.id)}
        <span aria-hidden="true">/</span>
        <button
          type="button"
          class={idx === drillStack.length - 1 ? 'font-semibold text-primary' : 'hover:text-foreground cursor-pointer'}
          onclick={() => drillToLevel(idx)}
        >
          {levelRegion.name}
        </button>
      {/each}
      <button
        type="button"
        class="ms-auto rounded border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted cursor-pointer"
        data-geo-drill-up
        onclick={() => drillToLevel(drillStack.length - 2)}
      >
        {isZh ? '返回上级' : 'Back'}
      </button>
    </nav>
  {/if}

  {#if loading}
    <div class="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-md border border-border bg-muted/20 text-sm text-muted-foreground animate-pulse" data-geo-loading>
      <span>{isZh ? '正在加载地理空间数据…' : 'Loading spatial map data…'}</span>
    </div>
  {:else if errorMessage}
    <div class="flex min-h-[240px] flex-col items-center justify-center gap-2.5 rounded-md border border-destructive/30 bg-destructive/5 text-center p-4" data-geo-error>
      <p class="text-xs font-medium text-destructive">{errorMessage}</p>
      {#if onretry}
        <button
          type="button"
          class="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
          data-geo-retry
          onclick={onretry}
        >
          {isZh ? '重试加载' : 'Retry'}
        </button>
      {/if}
    </div>
  {:else if resolvedRegions.length === 0}
    <div class="flex min-h-[240px] items-center justify-center rounded-md border border-border bg-muted/20 text-sm text-muted-foreground" data-geo-empty>
      {isZh ? '暂无地域分布节点数据' : 'No regional distribution nodes available'}
    </div>
  {:else}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="lg:col-span-2 relative min-h-[320px] rounded-md border border-border bg-muted/20 p-4 flex flex-col justify-between overflow-hidden">
        {#if zoomable}
          <div class="absolute start-3 top-3 z-30 inline-flex items-center rounded-md border border-border bg-card/90 text-xs shadow-xs" data-geo-zoom-controls>
            <button
              type="button"
              class="px-2 py-0.5 hover:bg-muted cursor-pointer"
              aria-label={isZh ? '放大地图' : 'Zoom in'}
              data-geo-zoom-in
              onclick={zoomIn}
            >+</button>
            <button
              type="button"
              class="border-x border-border px-2 py-0.5 hover:bg-muted cursor-pointer font-mono text-[10px]"
              aria-label={isZh ? '重置缩放与平移' : 'Reset zoom and pan'}
              data-geo-zoom-reset
              onclick={resetZoom}
            >{zoomLevel.toFixed(1)}x</button>
            <button
              type="button"
              class="px-2 py-0.5 hover:bg-muted cursor-pointer"
              aria-label={isZh ? '缩小地图' : 'Zoom out'}
              data-geo-zoom-out
              disabled={zoomLevel <= 1}
              onclick={zoomOut}
            >-</button>
          </div>
        {/if}

        {#if hoveredRegion}
          {@const hoveredShare = ((hoveredRegion.value / totalValue) * 100).toFixed(1)}
          <div
            class="absolute end-3 top-3 z-30 rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
            role="status"
            data-geo-tooltip
          >
            <div class="font-semibold text-foreground">{hoveredRegion.name}</div>
            <div class="mt-1 flex items-center gap-2 font-mono">
              <span class="text-primary font-bold">{hoveredRegion.value.toLocaleString(i18n.locale)}</span>
              <span class="text-muted-foreground">{resolvedMetricLabel} ({hoveredShare}%)</span>
            </div>
          </div>
        {/if}

        <div
          bind:this={mapViewportEl}
          role="application"
          aria-label={resolvedTitle}
          class="relative h-full w-full min-h-[280px] overflow-hidden {pannable ? (panDrag ? 'cursor-grabbing' : 'cursor-grab') : ''}"
          onpointerdown={handleSvgPointerDown}
          onpointermove={handleSvgPointerMove}
          onpointerup={handleSvgPointerUp}
          onpointercancel={handleSvgPointerUp}
          data-geo-viewport
        >
          <svg
            class="h-full w-full min-h-[280px]"
            viewBox={viewBoxStr}
            preserveAspectRatio="xMidYMid meet"
            role="group"
            aria-label={resolvedTitle}
            data-geo-svg
          >
            <defs>
              <pattern id={gridPatternId} width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="var(--border)" stroke-width="0.25" stroke-opacity="0.5" />
              </pattern>
              <radialGradient id={glowGradId}>
                <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.32" />
                <stop offset="100%" stop-color="var(--primary)" stop-opacity="0" />
              </radialGradient>
            </defs>

            <!-- Graticule Grid -->
            <rect width="100" height="100" fill={`url(#${gridPatternId})`} />

            <!-- Vector Geo Region Contours -->
            {#each activeContours as contour (contour.id)}
              {@const isContourActive = activeRegionId === contour.id || hoveredRegionId === contour.id}
              <path
                d={contour.path}
                fill={isContourActive ? 'var(--primary)' : 'var(--muted)'}
                fill-opacity={isContourActive ? 0.16 : 0.45}
                stroke="var(--border)"
                stroke-width={0.5 / zoomLevel}
                stroke-linejoin="round"
                data-geo-contour={contour.id}
              />
            {/each}

            <!-- Backbone Topology Arcs from Hub -->
            {#if hubRegion}
              {@const hx = hubRegion.x ?? 50}
              {@const hy = hubRegion.y ?? 50}
              {#each resolvedRegions as region (region.id)}
                {#if region.id !== hubRegion.id}
                  {@const rx = region.x ?? 50}
                  {@const ry = region.y ?? 50}
                  {@const isConnected = activeRegionId === region.id || hoveredRegionId === region.id}
                  <line
                    x1={hx}
                    y1={hy}
                    x2={rx}
                    y2={ry}
                    stroke={isConnected ? 'var(--primary)' : 'var(--muted-foreground)'}
                    stroke-opacity={isConnected ? 0.7 : 0.28}
                    stroke-width={(isConnected ? 0.6 : 0.35) / zoomLevel}
                    stroke-dasharray="1.5,1.2"
                  />
                {/if}
              {/each}
            {/if}

            <!-- Area-Scaled Scatter Bubbles -->
            {#each resolvedRegions as region (region.id)}
              {@const rx = region.x ?? 50}
              {@const ry = region.y ?? 50}
              {@const rBubble = (2.4 + Math.sqrt(Math.max(0, region.value) / maxValue) * 6.0) / Math.sqrt(zoomLevel)}
              {@const isSelected = activeRegionId === region.id}
              {@const toneColor = statusColorVar(region.status)}
              <g
                role="button"
                tabindex="0"
                aria-label={`${region.name}: ${region.value}`}
                class="cursor-pointer outline-none"
                data-geo-bubble={region.id}
                onclick={() => handleSelect(region)}
                onkeydown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(region);
                  }
                }}
                onmouseenter={() => { hoveredRegionId = region.id; }}
                onmouseleave={() => { hoveredRegionId = null; }}
                onfocus={() => { hoveredRegionId = region.id; }}
                onblur={() => { hoveredRegionId = null; }}
              >
                {#if showBubbles}
                  <circle
                    cx={rx}
                    cy={ry}
                    r={rBubble}
                    fill={toneColor}
                    fill-opacity={isSelected ? 0.28 : 0.16}
                    stroke={toneColor}
                    stroke-opacity={isSelected ? 0.85 : 0.45}
                    stroke-width={(isSelected ? 0.6 : 0.35) / zoomLevel}
                  />
                {/if}
                {#if region.status === 'highlight' || region.status === 'critical'}
                  <circle
                    cx={rx}
                    cy={ry}
                    r={rBubble * 1.25}
                    fill={`url(#${glowGradId})`}
                  />
                {/if}
                <circle
                  cx={rx}
                  cy={ry}
                  r={(isSelected ? 1.8 : 1.3) / Math.sqrt(zoomLevel)}
                  fill={toneColor}
                  stroke="var(--card)"
                  stroke-width={0.45 / zoomLevel}
                />
              </g>
            {/each}
          </svg>

          <!-- Interactive Accessible Region Labels (Aligned to SVG xMidYMid meet viewport) -->
          {#each resolvedRegions as region (region.id)}
            {@const pos = projectSvgToOverlayPct(region.x ?? 50, region.y ?? 50)}
            {@const isSelected = activeRegionId === region.id}
            <button
              type="button"
              class="absolute -translate-x-1/2 translate-y-2 z-10 flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium shadow-xs transition-all cursor-pointer {isSelected ? 'border-primary bg-primary text-primary-foreground scale-105' : 'border-border bg-card/90 text-card-foreground hover:border-primary/60'}"
              style="left: {pos.leftPct.toFixed(2)}%; top: {pos.topPct.toFixed(2)}%;"
              data-geo-label={region.id}
              onclick={() => handleSelect(region)}
              onmouseenter={() => { hoveredRegionId = region.id; }}
              onmouseleave={() => { hoveredRegionId = null; }}
            >
              <span class="h-1.5 w-1.5 rounded-full {region.status === 'warning' ? 'bg-warning' : region.status === 'critical' ? 'bg-destructive' : 'bg-primary'}"></span>
              <span class="whitespace-nowrap">{region.name.split(' ')[0]}</span>
              <span class="opacity-80 text-[10px] font-mono tabular-nums">{region.value}</span>
            </button>
          {/each}
        </div>

        <div class="relative z-10 mt-2 flex flex-wrap items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-2">
          <div class="flex items-center gap-3">
            <span class="flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-primary"></span> {isZh ? '核心大区' : 'Core Region'}
            </span>
            <span class="flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-warning"></span> {isZh ? '高峰载荷' : 'Peak Load'}
            </span>
            <span class="flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-success"></span> {isZh ? '稳定低延时' : 'Low Latency'}
            </span>
          </div>
          <div>
            <span>{isZh ? '散点权重基准' : 'Weight Metric'}: {resolvedMetricLabel}</span>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-3">
        {#if currentActiveRegion}
          {@const badge = getStatusBadge(currentActiveRegion.status)}
          <div class="rounded-md border border-border bg-muted/30 p-3 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-foreground">{currentActiveRegion.name}</span>
              <span class="rounded border px-1.5 py-0.5 text-[10px] font-medium {badge.class}">
                {badge.label}
              </span>
            </div>
            <div class="flex items-baseline gap-2">
              <span class="text-2xl font-bold tracking-tight text-primary tabular-nums">
                {currentActiveRegion.value.toLocaleString(i18n.locale)}
              </span>
              <span class="text-xs text-muted-foreground">{resolvedMetricLabel}</span>
            </div>
            {#if currentActiveRegion.subtext}
              <p class="text-xs text-muted-foreground border-t border-border/40 pt-1.5">
                {currentActiveRegion.subtext}
              </p>
            {/if}
          </div>
        {/if}

        <div class="rounded-md border border-border bg-card p-3 flex-1 flex flex-col gap-2">
          <div class="flex items-center justify-between border-b border-border pb-2">
            <span class="text-xs font-medium text-foreground">{isZh ? '各区域综合负载排行' : 'Regional Load Ranking'}</span>
            <span class="text-[10px] text-muted-foreground">TOP {sortedRegions.length}</span>
          </div>
          <div class="flex flex-col gap-2 overflow-y-auto max-h-[220px] pe-1">
            {#each sortedRegions as r, idx (r.id)}
              {@const percent = Math.round((r.value / maxValue) * 100)}
              <div
                class="flex flex-col gap-1 cursor-pointer rounded p-1.5 transition-colors hover:bg-muted/50 {activeRegionId === r.id ? 'bg-muted/60 ring-1 ring-primary/40' : ''}"
                onclick={() => handleSelect(r)}
                onkeydown={(e) => { if (e.key === 'Enter') handleSelect(r); }}
                role="button"
                tabindex="0"
              >
                <div class="flex items-center justify-between text-xs">
                  <div class="flex items-center gap-1.5">
                    <span class="inline-flex h-4 w-4 items-center justify-center rounded text-[10px] font-bold {idx === 0 ? 'bg-primary text-primary-foreground' : idx < 3 ? 'bg-muted text-foreground' : 'text-muted-foreground'}">
                      {idx + 1}
                    </span>
                    <span class="font-medium text-foreground">{r.name}</span>
                  </div>
                  <span class="font-semibold text-foreground tabular-nums">{r.value.toLocaleString(i18n.locale)}</span>
                </div>
                <div class="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    class="h-full rounded-full bg-primary transition-all duration-300"
                    style="width: {percent}%"
                  ></div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>
