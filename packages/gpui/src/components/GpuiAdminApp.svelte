<script lang="ts">
  import {
    toAdminContextSource,
    type AdminConfig,
    type AdminResourceInput,
    type BaseRecord,
    type DataProviderInput,
    type FieldDefinition,
  } from '@svadmin/core/kernel';
  import { provideAdminContext } from '@svadmin/core/kernel-svelte';
  import { onDestroy, type Snippet } from 'svelte';
  import {
    createFallbackGpuixRuntime,
    resolveGpuixRuntime,
    type GpuixRuntimeAdapter,
  } from '../bridge.js';
  import {
    paletteToCssVarsRecord,
    paletteToInlineStyle,
    type GpuiAccentPreset,
    type GpuiThemeMode,
  } from '../theme.js';
  import { createDesktopWorkbench, type DesktopWorkbench } from '../workbench.svelte.js';
  import GpuiAutoForm from './GpuiAutoForm.svelte';
  import GpuiAutoTable from './GpuiAutoTable.svelte';
  import GpuiCommandPalette from './GpuiCommandPalette.svelte';
  import GpuiShowPanel from './GpuiShowPanel.svelte';

  interface CellSlotContext {
    record: BaseRecord;
    field: FieldDefinition;
    formatted: string;
  }

  interface FieldSlotContext {
    field: FieldDefinition;
    value: string | boolean;
    error: string | undefined;
    onChange: (value: string | boolean) => void;
  }

  interface Props {
    config?: AdminConfig | undefined;
    dataProvider?: DataProviderInput | undefined;
    resources?: readonly AdminResourceInput[] | undefined;
    title?: string | undefined;
    initialResource?: string | undefined;
    defaultTheme?: GpuiThemeMode | undefined;
    accent?: GpuiAccentPreset | undefined;
    pageSize?: number | undefined;
    runtime?: GpuixRuntimeAdapter | null | undefined;
    headerExtra?: Snippet<[{ workbench: DesktopWorkbench }]> | undefined;
    cell?: Snippet<[CellSlotContext]> | undefined;
    field?: Snippet<[FieldSlotContext]> | undefined;
  }

  let {
    config,
    dataProvider,
    resources,
    title,
    initialResource,
    defaultTheme,
    accent,
    pageSize,
    runtime: injectedRuntime = null,
    headerExtra,
    cell,
    field,
  }: Props = $props();

  // 初始化阶段创建一次工作台实例并安装 Scoped AdminContext，
  // 让插槽内部子组件可以继续复用 @svadmin/core/kernel-svelte 上下文 Hooks。
  const buildWorkbench = (): DesktopWorkbench => {
    if (config) {
      return createDesktopWorkbench({
        config,
        ...(title !== undefined ? { title } : {}),
        ...(initialResource !== undefined ? { initialResource } : {}),
        ...(defaultTheme !== undefined ? { defaultTheme } : {}),
        ...(accent !== undefined ? { accent } : {}),
        ...(pageSize !== undefined ? { pageSize } : {}),
      });
    }
    if (!dataProvider) {
      throw new Error('GpuiAdminApp requires either a "config" or a "dataProvider" prop.');
    }
    return createDesktopWorkbench({
      dataProvider,
      resources: resources ?? [],
      ...(title !== undefined ? { title } : {}),
      ...(initialResource !== undefined ? { initialResource } : {}),
      ...(defaultTheme !== undefined ? { defaultTheme } : {}),
      ...(accent !== undefined ? { accent } : {}),
      ...(pageSize !== undefined ? { pageSize } : {}),
    });
  };

  const workbench = buildWorkbench();
  provideAdminContext(toAdminContextSource(workbench.resolvedConfig));

  const fallbackRuntime = createFallbackGpuixRuntime();
  let resolvedRuntime = $state<GpuixRuntimeAdapter | null>(null);
  const activeRuntime = $derived(injectedRuntime ?? resolvedRuntime ?? fallbackRuntime);
  let disposeKeyListener: (() => void) | null = null;
  let disposed = false;

  const bindKeyShortcuts = (adapter: GpuixRuntimeAdapter): void => {
    disposeKeyListener?.();
    disposeKeyListener = adapter.onWindowKey('keydown', (event) => {
      const key = (event.key ?? '').toLowerCase();
      const hasCommand = event.modifiers?.cmd === true || event.modifiers?.control === true;
      if (hasCommand && key === 'k') {
        event.preventDefault();
        workbench.commandPalette.toggle();
      } else if (hasCommand && key === 'r') {
        event.preventDefault();
        void workbench.refresh();
      } else if (key === 'escape') {
        if (workbench.commandPalette.isOpen) {
          event.preventDefault();
          workbench.commandPalette.close();
        } else if (event.editing !== true && workbench.viewMode !== 'list') {
          event.preventDefault();
          workbench.backToList();
        }
      }
    });
  };

  $effect(() => {
    if (injectedRuntime) {
      bindKeyShortcuts(injectedRuntime);
      return;
    }
    let cancelled = false;
    void resolveGpuixRuntime(null).then((resolved) => {
      if (disposed || cancelled) return;
      resolvedRuntime = resolved;
      bindKeyShortcuts(resolved);
    });
    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    activeRuntime.setCssVars(paletteToCssVarsRecord(workbench.palette));
  });

  $effect(() => {
    const resourceLabel = workbench.activeResource?.label;
    activeRuntime.setWindowTitle(
      resourceLabel ? `${workbench.title} — ${resourceLabel}` : workbench.title,
    );
  });

  onDestroy(() => {
    disposed = true;
    disposeKeyListener?.();
    disposeKeyListener = null;
  });

  const targetLabel = $derived(activeRuntime.isGpuix ? 'GPUI' : 'DOM');
</script>

<div
  class="desktop-shell"
  style={paletteToInlineStyle(workbench.palette)}
  data-svadmin-component="GpuiAdminApp"
  data-svadmin-resource={workbench.activeResourceName ?? ''}
  data-testid="gpui-admin-app"
>
  <div class="shell-body">
    <div class="sidebar">
      <div class="brand-row">
        <div class="brand-title">{workbench.title}</div>
        <div class="target-badge" data-testid="gpui-target-badge">{targetLabel}</div>
      </div>

      <button
        type="button"
        class="palette-trigger"
        data-testid="gpui-palette-trigger"
        onclick={() => workbench.commandPalette.toggle()}
      >
        <div class="palette-trigger-text">Commands…</div>
        <div class="palette-trigger-kbd">⌘K</div>
      </button>

      <div class="nav-scroll">
        {#each workbench.menuGroups as group (group.name)}
          <div class="nav-group">
            <div class="nav-group-label">{group.name}</div>
            {#each group.resources as resource (resource.name)}
              {@const active = workbench.activeResourceName === resource.name}
              <button
                type="button"
                class={active ? 'nav-item nav-item-active' : 'nav-item'}
                data-svadmin-resource={resource.name}
                data-testid={`gpui-nav-${resource.name}`}
                onclick={() => void workbench.selectResource(resource.name)}
              >
                {resource.label}
              </button>
            {/each}
          </div>
        {/each}
      </div>

      <div class="sidebar-footer">
        <button
          type="button"
          class="theme-btn"
          data-testid="gpui-theme-toggle"
          onclick={() => workbench.toggleTheme()}
        >
          {workbench.themeMode === 'light' ? 'Dark mode' : 'Light mode'}
        </button>
      </div>
    </div>

    <div class="workspace-pane">
      {#if headerExtra}
        <div class="workspace-header-extra">
          {@render headerExtra({ workbench })}
        </div>
      {/if}

      <div class="workspace-content">
        {#if workbench.viewMode === 'list'}
          <GpuiAutoTable {workbench} {cell} />
        {:else if workbench.viewMode === 'show'}
          <GpuiShowPanel {workbench} />
        {:else}
          <GpuiAutoForm {workbench} {field} />
        {/if}
      </div>
    </div>
  </div>

  <div class="status-bar" data-testid="gpui-status-bar">
    <div class="status-left">
      <div class="status-item">{workbench.activeResource?.label ?? 'No resource'}</div>
      <div class="status-item">{workbench.total} records</div>
      <div class="status-item">Diagnostics: {workbench.diagnostics.length}</div>
    </div>
    <div class="status-right" data-testid="gpui-status-message">
      {workbench.statusMessage ?? 'Ready'}
    </div>
  </div>

  <GpuiCommandPalette {workbench} />
</div>

<style>
  .desktop-shell {
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background-color: var(--sv-gpui-bg);
    color: var(--sv-gpui-ink);
    font-size: 14px;
    overflow: hidden;
  }

  .shell-body {
    display: flex;
    flex-direction: row;
    flex: 1;
    width: 100%;
    overflow: hidden;
  }

  .sidebar {
    width: 224px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    background-color: var(--sv-gpui-panel);
    border-right-width: 1px;
    border-right-style: solid;
    border-right-color: var(--sv-gpui-border);
  }

  .brand-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 8px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .brand-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--sv-gpui-ink);
  }

  .target-badge {
    padding: 2px 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--sv-gpui-accent-ink);
    background-color: var(--sv-gpui-accent-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .palette-trigger {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 6px 10px;
    background-color: var(--sv-gpui-bg);
    color: var(--sv-gpui-muted);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .palette-trigger:hover {
    background-color: var(--sv-gpui-raised);
    color: var(--sv-gpui-ink);
  }

  .palette-trigger-text {
    font-size: 12px;
  }

  .palette-trigger-kbd {
    font-size: 11px;
    padding: 1px 4px;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 3px;
  }

  .nav-scroll {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: 1;
    overflow-y: auto;
  }

  .nav-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .nav-group-label {
    padding-left: 8px;
    font-size: 11px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
    text-transform: uppercase;
  }

  .nav-item {
    width: 100%;
    padding: 7px 10px;
    font-size: 13px;
    text-align: left;
    color: var(--sv-gpui-ink);
    background-color: transparent;
    border-width: 1px;
    border-style: solid;
    border-color: transparent;
    border-radius: 4px;
  }

  .nav-item:hover {
    background-color: var(--sv-gpui-raised);
  }

  .nav-item-active {
    font-weight: 600;
    color: var(--sv-gpui-accent-ink);
    background-color: var(--sv-gpui-accent-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border-strong);
  }

  .sidebar-footer {
    padding-top: 8px;
    border-top-width: 1px;
    border-top-style: solid;
    border-top-color: var(--sv-gpui-border);
  }

  .theme-btn {
    width: 100%;
    padding: 6px 10px;
    font-size: 12px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .theme-btn:hover {
    background-color: var(--sv-gpui-raised-hover);
  }

  .workspace-pane {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 10px;
    padding: 12px;
    overflow: hidden;
  }

  .workspace-header-extra {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }

  .workspace-content {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
  }

  .status-bar {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    background-color: var(--sv-gpui-panel);
    border-top-width: 1px;
    border-top-style: solid;
    border-top-color: var(--sv-gpui-border);
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .status-left {
    display: flex;
    flex-direction: row;
    gap: 14px;
  }

  .status-item {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .status-right {
    font-size: 12px;
    color: var(--sv-gpui-ink);
  }
</style>
