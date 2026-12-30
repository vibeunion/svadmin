<script lang="ts">
  import type { Snippet } from "svelte";
  import { RefreshCw, Columns3 } from "@lucide/svelte";
  import { definedOptions } from "@svadmin/core/options";
  import { Button } from "./ui/button/index.js";
  import ColumnSettings, { type ColumnItem, type ColumnPreset } from "./ColumnSettings.svelte";
  import FullscreenButton from "./FullscreenButton.svelte";
  import LightFilter from "./LightFilter.svelte";
  import AutoTableToolbarTabs from "./AutoTableToolbarTabs.svelte";
  import type { LightFilterItem } from "./light-filter-types.js";
  import type { AutoTableToolbarTab } from "./auto-table-enhancements.js";
  import { cn } from "../utils.js";
  import { useTranslation } from "@svadmin/core/i18n";

  export interface TableToolbarProps {
    title?: string;
    description?: string;
    columns?: ColumnItem[];
    density?: "default" | "compact";
    loading?: boolean;
    storageKey?: string;
    columnPresets?: ColumnPreset[];
    fullscreenTarget?: HTMLElement | null;
    showRefresh?: boolean;
    showDensity?: boolean;
    showColumns?: boolean;
    showFullscreen?: boolean;
    /** Inline LightFilter items for high-density toolbar filtering. */
    lightFilterItems?: LightFilterItem[];
    lightFilterValues?: Record<string, unknown>;
    onLightFilterChange?: (values: Record<string, unknown>) => void;
    onLightFilterReset?: () => void;
    /** Quick view tabs inside the toolbar. */
    tabs?: readonly AutoTableToolbarTab[];
    activeTab?: string;
    onTabChange?: (tab: AutoTableToolbarTab) => void;
    /** Active polling interval in milliseconds (renders a live status pill when > 0). */
    pollingIntervalMs?: number;
    onrefresh?: () => void;
    ondensitychange?: (density: "default" | "compact") => void;
    oncolumnschange?: (columns: ColumnItem[]) => void;
    actions?: Snippet;
    extra?: Snippet;
    children?: Snippet;
    class?: string;
  }

  let {
    title,
    description,
    columns = $bindable([]),
    density = $bindable("default"),
    loading = false,
    storageKey,
    columnPresets = [],
    fullscreenTarget,
    showRefresh = true,
    showDensity = true,
    showColumns = true,
    showFullscreen = true,
    lightFilterItems = [],
    lightFilterValues = $bindable({}),
    onLightFilterChange,
    onLightFilterReset,
    tabs = [],
    activeTab,
    onTabChange,
    pollingIntervalMs,
    onrefresh,
    ondensitychange,
    oncolumnschange,
    actions,
    extra,
    children,
    class: className = "",
  }: TableToolbarProps = $props();

  const i18n = useTranslation();
  const formattedPollingLabel = $derived.by(() => {
    if (!pollingIntervalMs || pollingIntervalMs <= 0) return null;
    return pollingIntervalMs >= 1000
      ? `${Math.round((pollingIntervalMs / 1000) * 10) / 10}s`
      : `${pollingIntervalMs}ms`;
  });

  function toggleDensity() {
    const next = density === "default" ? "compact" : "default";
    density = next;
    ondensitychange?.(next);
  }
</script>

<div
  data-svadmin-component="TableToolbar"
  class={cn("svadmin-table-toolbar flex flex-col gap-2 bg-[var(--svadmin-pro-table-toolbar-bg,var(--card))] p-[var(--svadmin-pro-table-toolbar-padding,0.75rem_1rem)]", className)}
>
  {#if tabs.length > 0}
    <AutoTableToolbarTabs
      {tabs}
      activeKey={activeTab ?? tabs[0]?.key}
      onchange={(tab) => onTabChange?.(tab)}
    />
  {/if}

  <div class="flex flex-wrap items-center justify-between gap-3">
    <!-- Left: Title / Description / Inline LightFilter / Actions slot -->
    <div class="flex flex-wrap items-center gap-2.5 min-w-0">
      {#if title || description}
        <div class="min-w-0 pe-2">
          {#if title}<h3 class="text-sm font-semibold text-foreground truncate leading-tight" title={title}>{title}</h3>{/if}
          {#if description}<p class="text-xs text-muted-foreground truncate mt-0.5" title={description}>{description}</p>{/if}
        </div>
      {/if}
      {#if lightFilterItems.length > 0}
        <LightFilter
          data-svadmin-toolbar-light-filter
          items={lightFilterItems}
          bind:values={lightFilterValues}
          size={density === "compact" ? "small" : "default"}
          {...(onLightFilterChange ? { onchange: onLightFilterChange } : {})}
          {...(onLightFilterReset ? { onreset: onLightFilterReset } : {})}
        />
      {/if}
      {#if actions}
        {@render actions()}
      {/if}
      {#if children}
        {@render children()}
      {/if}
    </div>

    <!-- Right: Polling Status + Tool actions cluster (Refresh, Density, Columns, Fullscreen) -->
    <div class="flex items-center gap-1.5 shrink-0">
      {#if formattedPollingLabel}
        <span
          data-svadmin-polling-indicator
          aria-live="polite"
          class="inline-flex h-7 items-center gap-1.5 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 text-xs text-muted-foreground tabular-nums"
        >
          <span class={cn("size-1.5 rounded-full bg-primary", loading && "animate-pulse")} aria-hidden="true"></span>
          <span>{formattedPollingLabel}</span>
        </span>
      {/if}

      {#if extra}
        {@render extra()}
      {/if}

      {#if showRefresh && onrefresh}
        <Button
          variant="ghost"
          size="icon"
          class="h-8 w-8 text-muted-foreground hover:text-foreground"
          title={i18n.t("common.refresh", { defaultValue: "Refresh" })}
          aria-label={i18n.t("common.refresh", { defaultValue: "Refresh" })}
          onclick={onrefresh}
        >
          <RefreshCw class={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
      {/if}

      {#if showDensity}
        <Button
          variant="ghost"
          size="icon"
          class="h-8 w-8 text-muted-foreground hover:text-foreground"
          title={density === "compact" ? i18n.t("common.standard", { defaultValue: "Standard" }) : i18n.t("common.compact", { defaultValue: "Compact" })}
          aria-label={i18n.t("common.toggleDensity", { defaultValue: "Toggle density" })}
          aria-pressed={density === "compact"}
          onclick={toggleDensity}
        >
          <Columns3 class="h-4 w-4" />
        </Button>
      {/if}

      {#if showColumns && columns.length > 0}
        <ColumnSettings
          bind:columns
          presets={columnPresets}
          triggerVariant="ghost"
          triggerSize="icon"
          class="h-8 w-8"
          {...definedOptions({ storageKey, onchange: oncolumnschange })}
        />
      {/if}

      {#if showFullscreen}
        <FullscreenButton target={fullscreenTarget ?? undefined} class="h-8 w-8" />
      {/if}
    </div>
  </div>
</div>
