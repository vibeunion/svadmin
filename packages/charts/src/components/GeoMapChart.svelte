<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import {
    CHINA_BOUNDS,
    CHINA_GEO_FEATURES,
    WORLD_BOUNDS,
    WORLD_GEO_FEATURES,
    featuresToGeoJsonCollection,
    projectGeoCoord,
    projectGeoJsonCollection,
    type GeoFeaturePolygon,
    type GeoJsonFeatureCollection,
    type GeoProjectionType,
  } from './geo-maps.js';

  export interface GeoRegionDatum {
    id: string;
    name: string;
    value: number;
    path?: string;
    cx?: number;
    cy?: number;
  }

  export interface GeoBubbleDatum {
    label: string;
    x?: number;
    y?: number;
    lng?: number;
    lat?: number;
    value: number;
    color?: string;
  }

  interface Props {
    regions?: GeoRegionDatum[];
    points?: GeoBubbleDatum[];
    map?: 'custom' | 'world' | 'china';
    features?: readonly GeoFeaturePolygon[];
    geojson?: GeoJsonFeatureCollection;
    projection?: GeoProjectionType;
    viewBox?: string;
    height?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    onRegionClick?: (region: GeoRegionDatum) => void;
    onSelect?: (region: GeoRegionDatum) => void;
    class?: string;
  }

  let {
    regions = [],
    points = [],
    map = 'custom',
    features,
    geojson,
    projection = 'equirectangular',
    viewBox = '0 0 400 240',
    height = 260,
    locale,
    dir,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'geo-map',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onRegionClick,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let zoom = $state(1);
  let pan = $state({ x: 0, y: 0 });
  let dragStart = $state<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  let didDrag = $state(false);
  let hovered = $state<{ id?: string; label: string; value: number; screenX: number; screenY: number } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const vbParts = $derived.by(() => {
    const nums = viewBox.split(/\s+/).map(Number);
    if (nums.length === 4 && nums.every(Number.isFinite)) {
      return { x: nums[0] ?? 0, y: nums[1] ?? 0, w: nums[2] ?? 400, h: nums[3] ?? 240 };
    }
    return { x: 0, y: 0, w: 400, h: 240 };
  });

  const activeCollection = $derived.by<GeoJsonFeatureCollection | null>(() => {
    if (geojson && geojson.features.length > 0) return geojson;
    if (features && features.length > 0) return featuresToGeoJsonCollection(features);
    if (map === 'world') return featuresToGeoJsonCollection(WORLD_GEO_FEATURES);
    if (map === 'china') return featuresToGeoJsonCollection(CHINA_GEO_FEATURES);
    return null;
  });

  const activeBounds = $derived(map === 'china' ? CHINA_BOUNDS : WORLD_BOUNDS);

  const projectedCollection = $derived(
    activeCollection
      ? projectGeoJsonCollection(activeCollection, vbParts.w, vbParts.h, projection, 12)
      : null,
  );

  const resolvedRegions = $derived.by<Array<GeoRegionDatum & { path: string; cx: number; cy: number }>>(() => {
    if (projectedCollection) {
      return projectedCollection.features
        .filter((feat) => feat.path.length > 0)
        .map((feat) => {
          const match = regions.find(
            (r) =>
              r.id.toLowerCase() === feat.id.toLowerCase() ||
              r.name.toLowerCase() === feat.name.toLowerCase(),
          );
          return {
            id: match?.id ?? feat.id,
            name: match?.name ?? feat.name,
            value: match?.value ?? 0,
            path: match?.path ?? feat.path,
            cx: match?.cx ?? feat.cx,
            cy: match?.cy ?? feat.cy,
          };
        });
    }
    return regions
      .filter((r): r is GeoRegionDatum & { path: string } => Boolean(r.path))
      .map((r) => ({
        ...r,
        cx: r.cx ?? vbParts.w / 2,
        cy: r.cy ?? vbParts.h / 2,
      }));
  });

  const resolvedPoints = $derived(
    points.map((pt) => {
      if (pt.lng !== undefined && pt.lat !== undefined) {
        const d3Pt = projectedCollection?.projection([pt.lng, pt.lat]);
        if (d3Pt && Number.isFinite(d3Pt[0]) && Number.isFinite(d3Pt[1])) {
          return { ...pt, px: d3Pt[0], py: d3Pt[1] };
        }
        const projected = projectGeoCoord(pt.lng, pt.lat, vbParts.w, vbParts.h, activeBounds, projection);
        return { ...pt, px: projected.x, py: projected.y };
      }
      return { ...pt, px: pt.x ?? vbParts.w / 2, py: pt.y ?? vbParts.h / 2 };
    }),
  );

  const maxVal = $derived(
    Math.max(1, ...resolvedRegions.map((r) => Math.max(0, Number.isFinite(r.value) ? r.value : 0)), ...resolvedPoints.map((p) => Math.max(0, Number.isFinite(p.value) ? p.value : 0))),
  );
  const isEmpty = $derived(resolvedRegions.length === 0 && resolvedPoints.length === 0);

  function regionOpacity(value: number): number {
    if (!Number.isFinite(value) || value <= 0) return 0.14;
    return Math.min(0.96, 0.24 + (value / maxVal) * 0.72);
  }

  function svgPointToContainer(svgX: number, svgY: number, event?: MouseEvent): { x: number; y: number } {
    if (event && containerEl) {
      const cRect = containerEl.getBoundingClientRect();
      if (cRect.width > 0 && event.clientX > 0) {
        return {
          x: Math.max(8, event.clientX - cRect.left),
          y: Math.max(8, event.clientY - cRect.top),
        };
      }
    }
    if (svgEl && containerEl) {
      const sRect = svgEl.getBoundingClientRect();
      const cRect = containerEl.getBoundingClientRect();
      if (sRect.width > 0 && sRect.height > 0) {
        const cx = vbParts.w / 2;
        const cy = vbParts.h / 2;
        const zoomedX = (svgX - cx) * zoom + cx + pan.x;
        const zoomedY = (svgY - cy) * zoom + cy + pan.y;
        return {
          x: (sRect.left - cRect.left) + (zoomedX / vbParts.w) * sRect.width,
          y: (sRect.top - cRect.top) + (zoomedY / vbParts.h) * sRect.height,
        };
      }
    }
    return { x: (svgX / vbParts.w) * measuredWidth, y: (svgY / vbParts.h) * height };
  }

  function handlePointerDown(event: PointerEvent): void {
    didDrag = false;
    dragStart = { clientX: event.clientX, clientY: event.clientY, panX: pan.x, panY: pan.y };
  }

  function handlePointerMove(event: PointerEvent): void {
    if (dragStart && svgEl) {
      const dx = event.clientX - dragStart.clientX;
      const dy = event.clientY - dragStart.clientY;
      if (Math.hypot(dx, dy) > 4) {
        didDrag = true;
      }
      const rect = svgEl.getBoundingClientRect();
      const scaleX = rect.width > 0 ? vbParts.w / rect.width : 1;
      const scaleY = rect.height > 0 ? vbParts.h / rect.height : 1;
      pan = {
        x: dragStart.panX + dx * scaleX,
        y: dragStart.panY + dy * scaleY,
      };
      return;
    }
    if (hovered && containerEl && event.clientX > 0) {
      const cRect = containerEl.getBoundingClientRect();
      if (cRect.width > 0) {
        hovered = { ...hovered, screenX: event.clientX - cRect.left, screenY: event.clientY - cRect.top };
      }
    }
  }

  function handlePointerUp(): void {
    dragStart = null;
  }

  function resetView(): void {
    zoom = 1;
    pan = { x: 0, y: 0 };
  }

  function handleRegionActivate(region: GeoRegionDatum): void {
    if (didDrag) {
      didDrag = false;
      return;
    }
    onRegionClick?.(region);
    onSelect?.(region);
  }

  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived([
    ...resolvedRegions.map((r) => [r.name, r.value]),
    ...resolvedPoints.map((p) => [p.label, p.value]),
  ]);
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="GeoMapChart" data-map={map} data-projection={projection} {dir}>
  {#if loading || error || isEmpty}
    <ChartStatusState {loading} {error} empty={isEmpty} {emptyText} {onretry} {locale} {height} />
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div class="flex items-center gap-2 text-muted-foreground">
        <span>{msg.low}</span>
        <span class="flex overflow-hidden rounded-sm">
          {#each [0.2, 0.4, 0.6, 0.8, 1] as op (op)}
            <span class="h-2 w-4 bg-primary" style:opacity={op}></span>
          {/each}
        </span>
        <span>{msg.high}</span>
      </div>
      <div class="flex items-center gap-1.5">
        {#if showExport || showDataTable}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
        {/if}
        <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => { zoom = Math.min(4, Number((zoom + 0.35).toFixed(2))); }}>{msg.zoomIn}</button>
        <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => { zoom = Math.max(0.75, Number((zoom - 0.35).toFixed(2))); }}>{msg.zoomOut}</button>
        <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={resetView}>{msg.resetZoom}</button>
      </div>
    </div>
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <div class="overflow-hidden rounded border border-border/60 bg-muted/20">
      <svg
        bind:this={svgEl}
        {viewBox}
        style:height={`${height}px`}
        class="w-full cursor-grab active:cursor-grabbing"
        role="group"
        aria-label={map === 'china' ? msg.china : map === 'world' ? msg.world : 'Geo map chart'}
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointerleave={() => { dragStart = null; hovered = null; }}
      >
        <g transform={`translate(${pan.x} ${pan.y}) translate(${vbParts.w / 2} ${vbParts.h / 2}) scale(${zoom}) translate(${-vbParts.w / 2} ${-vbParts.h / 2})`}>
          {#each resolvedRegions as region, idx (region.id + '-' + idx)}
            <path
              d={region.path}
              role="button"
              tabindex="0"
              fill="var(--primary)"
              fill-opacity={hovered?.id === region.id ? 0.96 : regionOpacity(region.value)}
              stroke="var(--card)"
              stroke-width={1.2 / zoom}
              class="cursor-pointer transition-opacity"
              aria-label={`${region.name}: ${formatChartNumberLocale(region.value, locale)}`}
              onmouseenter={(e) => {
                const pos = svgPointToContainer(region.cx, region.cy, e);
                hovered = { id: region.id, label: region.name, value: region.value, screenX: pos.x, screenY: pos.y };
              }}
              onmouseleave={() => { hovered = null; }}
              onclick={() => handleRegionActivate(region)}
              onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleRegionActivate(region); } }}
            >
              <title>{region.name}: {formatChartNumberLocale(region.value, locale)}</title>
            </path>
          {/each}
          {#each resolvedPoints as pt, idx (pt.label + '-' + idx)}
            {@const radius = (4 + (Math.max(0, Number.isFinite(pt.value) ? pt.value : 0) / maxVal) * 9) / Math.sqrt(zoom)}
            <circle
              cx={pt.px}
              cy={pt.py}
              r={radius}
              fill={pt.color ?? 'var(--chart-2)'}
              fill-opacity="0.85"
              stroke="var(--background)"
              stroke-width={1.5 / zoom}
              role="button"
              tabindex="0"
              data-geo-bubble={pt.label}
              aria-label={`${pt.label}: ${formatChartNumberLocale(pt.value, locale)}`}
              class="cursor-pointer outline-none"
              onfocus={() => {
                hovered = { label: pt.label, value: pt.value, screenX: Math.round(measuredWidth / 2), screenY: Math.round(height / 2) };
              }}
              onblur={() => { hovered = null; }}
              onmouseenter={(e) => {
                const pos = svgPointToContainer(pt.px, pt.py, e);
                hovered = { label: pt.label, value: pt.value, screenX: pos.x, screenY: pos.y };
              }}
              onmouseleave={() => { hovered = null; }}
              onkeydown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  const nextIdx = (idx + 1) % resolvedPoints.length;
                  containerEl?.querySelectorAll<SVGElement>('[data-geo-bubble]')[nextIdx]?.focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const prevIdx = (idx - 1 + resolvedPoints.length) % resolvedPoints.length;
                  containerEl?.querySelectorAll<SVGElement>('[data-geo-bubble]')[prevIdx]?.focus();
                } else if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  hovered = { label: pt.label, value: pt.value, screenX: Math.round(measuredWidth / 2), screenY: Math.round(height / 2) };
                }
              }}
            >
              <title>{pt.label}: {formatChartNumberLocale(pt.value, locale)}</title>
            </circle>
          {/each}
        </g>
      </svg>
    </div>
    {#if showTooltip && hovered}
      <ChartInteractiveOverlay
        visible
        x={hovered.screenX}
        y={hovered.screenY}
        containerWidth={measuredWidth}
        rtl={isRtl}
        title={hovered.label}
        items={[{ name: msg.actual, value: hovered.value, color: 'var(--primary)' }]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
  {/if}
</div>
