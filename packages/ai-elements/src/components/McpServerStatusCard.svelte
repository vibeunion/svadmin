<script module lang="ts">
  export type McpServerConnectionStatus =
    | 'connected'
    | 'connecting'
    | 'degraded'
    | 'disconnected';

  export type McpServerTransportKind = 'stdio' | 'sse' | 'streamable-http';

  export type McpServerSemanticSlot =
    | 'root'
    | 'header'
    | 'list'
    | 'server'
    | 'tools'
    | 'actions';

  export interface McpServerEntry {
    readonly id: string;
    readonly name: string;
    readonly status: McpServerConnectionStatus;
    readonly transport?: McpServerTransportKind;
    readonly enabled?: boolean;
    readonly toolCount?: number;
    readonly resourceCount?: number;
    readonly promptCount?: number;
    readonly latencyMs?: number;
    readonly toolNames?: readonly string[];
    readonly errorText?: string;
  }

  export interface McpFleetSummary {
    readonly total: number;
    readonly connected: number;
    readonly connecting: number;
    readonly degraded: number;
    readonly disconnected: number;
    readonly totalTools: number;
    readonly totalResources: number;
    readonly overallStatus: McpServerConnectionStatus;
  }

  export function computeMcpFleetSummary(
    servers: readonly McpServerEntry[],
  ): McpFleetSummary {
    let connected = 0;
    let connecting = 0;
    let degraded = 0;
    let disconnected = 0;
    let totalTools = 0;
    let totalResources = 0;

    for (const srv of servers) {
      if (srv.status === 'connected') connected += 1;
      else if (srv.status === 'connecting') connecting += 1;
      else if (srv.status === 'degraded') degraded += 1;
      else disconnected += 1;

      if (srv.enabled !== false) {
        totalTools += srv.toolCount ?? srv.toolNames?.length ?? 0;
        totalResources += srv.resourceCount ?? 0;
      }
    }

    const overallStatus: McpServerConnectionStatus =
      servers.length === 0
        ? 'disconnected'
        : degraded > 0
          ? 'degraded'
          : disconnected > 0 && connected === 0
            ? 'disconnected'
            : connecting > 0
              ? 'connecting'
              : 'connected';

    return {
      total: servers.length,
      connected,
      connecting,
      degraded,
      disconnected,
      totalTools,
      totalResources,
      overallStatus,
    };
  }

  export interface McpServerStatusCardProps {
    title?: string;
    subtitle?: string;
    servers: readonly McpServerEntry[];
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onReconnectServer?: (server: McpServerEntry) => void;
    onToggleServer?: (server: McpServerEntry, nextEnabled: boolean) => void;
    classNames?: Partial<Readonly<Record<McpServerSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<McpServerSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { ChevronDown, PlugZap, RotateCcw, Server, Wrench } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    title,
    subtitle,
    servers = [],
    collapsible = true,
    defaultExpanded = true,
    onReconnectServer,
    onToggleServer,
    classNames,
    styles,
    class: className = '',
    style,
  }: McpServerStatusCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<McpServerSemanticSlot>(
      aiContext,
      'McpServerStatusCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');
  let expanded = $state(untrack(() => defaultExpanded));
  let expandedServerTools = $state<Record<string, boolean>>({});

  const summary = $derived(computeMcpFleetSummary(servers));

  function statusLabel(status: McpServerConnectionStatus, zh: boolean): string {
    switch (status) {
      case 'connected':
        return zh ? '已连接' : 'Connected';
      case 'connecting':
        return zh ? '连接中' : 'Connecting';
      case 'degraded':
        return zh ? '连接降级' : 'Degraded';
      case 'disconnected':
      default:
        return zh ? '未连接' : 'Disconnected';
    }
  }

  function statusBadgeClass(status: McpServerConnectionStatus): string {
    if (status === 'connected') return 'bg-success/15 text-success';
    if (status === 'connecting') return 'bg-primary/12 text-primary';
    if (status === 'degraded') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function statusDotClass(status: McpServerConnectionStatus): string {
    if (status === 'connected') return 'bg-success';
    if (status === 'connecting') return 'bg-primary animate-pulse';
    if (status === 'degraded') return 'bg-warning';
    return 'bg-destructive';
  }

  function handleReconnect(srv: McpServerEntry): void {
    onReconnectServer?.(srv);
    aiContext.telemetry.onFeedback?.({
      component: 'McpServerStatusCard',
      value: 'reconnect',
      targetId: srv.id,
    });
  }

  function handleToggle(srv: McpServerEntry): void {
    const nextEnabled = srv.enabled === false;
    onToggleServer?.(srv, nextEnabled);
    aiContext.telemetry.onFeedback?.({
      component: 'McpServerStatusCard',
      value: nextEnabled ? 'enable' : 'disable',
      targetId: srv.id,
    });
  }

  function toggleToolsDrawer(serverId: string): void {
    expandedServerTools = {
      ...expandedServerTools,
      [serverId]: !expandedServerTools[serverId],
    };
  }
</script>

<section
  aria-label={title ?? (isZh ? 'MCP 工具服务连接状态' : 'MCP Server Fleet Status')}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-foreground',
    summary.overallStatus === 'degraded' && 'border-warning/40',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="McpServerStatusCard"
  data-slot="mcp-server-status-root"
  data-status={summary.overallStatus}
  data-testid="ai-mcp-server-status-card"
>
  <header
    class={cn('flex flex-wrap items-center justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="mcp-server-status-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-[2px] bg-primary/12 text-primary" aria-hidden="true">
        <PlugZap class="size-3.5" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <strong class="truncate text-xs font-semibold text-foreground">
            {title ?? (isZh ? 'MCP 工具服务集群' : 'MCP Tool Servers')}
          </strong>
          <span
            class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-muted-foreground"
            data-testid="ai-mcp-connected-fraction"
          >
            {summary.connected} / {summary.total}
          </span>
          <span
            class="inline-flex items-center gap-1 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-foreground"
            data-testid="ai-mcp-total-tools"
          >
            <Wrench class="size-2.5 text-primary" aria-hidden="true" />
            {summary.totalTools} {isZh ? '工具' : 'tools'}
          </span>
          <span
            class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {statusBadgeClass(summary.overallStatus)}"
            data-testid="ai-mcp-overall-status"
          >
            {statusLabel(summary.overallStatus, isZh)}
          </span>
        </div>
        {#if subtitle}
          <p class="m-0 mt-0.5 truncate text-[11px] text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded ? (isZh ? '收起 MCP 服务列表' : 'Collapse MCP servers') : (isZh ? '展开 MCP 服务列表' : 'Expand MCP servers')}
        data-testid="ai-mcp-card-toggle"
        class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn('size-3.5 transition-transform duration-150', !expanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if !collapsible || expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes['list'])}
      style={semantic.styles['list']}
      data-slot="mcp-server-status-list"
      data-testid="ai-mcp-server-list"
    >
      {#each servers as srv (srv.id)}
        {@const isEnabled = srv.enabled !== false}
        {@const toolCount = srv.toolCount ?? srv.toolNames?.length ?? 0}
        {@const toolsOpen = Boolean(expandedServerTools[srv.id])}
        <article
          class={cn(
            'flex min-w-0 flex-col gap-2 rounded-[2px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))] p-2.5 transition-opacity',
            !isEnabled && 'opacity-65',
            srv.status === 'degraded' && 'border-warning/40',
            srv.status === 'disconnected' && 'border-destructive/35',
            semantic.classes['server'],
          )}
          style={semantic.styles['server']}
          data-slot="mcp-server-status-item"
          data-mcp-server-id={srv.id}
          data-mcp-status={srv.status}
          data-testid="ai-mcp-server-{srv.id}"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex min-w-0 items-center gap-2">
              <span class="size-2 shrink-0 rounded-full {statusDotClass(srv.status)}" aria-hidden="true"></span>
              <Server class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span class="truncate font-mono text-xs font-semibold text-foreground">{srv.name}</span>
              {#if srv.transport}
                <span class="rounded-[2px] border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {srv.transport}
                </span>
              {/if}
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {statusBadgeClass(srv.status)}">
                {statusLabel(srv.status, isZh)}
              </span>
            </div>

            <div
              class={cn('flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground', semantic.classes['actions'])}
              style={semantic.styles['actions']}
            >
              <span class="font-mono tabular-nums">
                {toolCount} {isZh ? '工具' : 'tools'}{#if srv.resourceCount !== undefined} · {srv.resourceCount} {isZh ? '资源' : 'res'}{/if}{#if typeof srv.latencyMs === 'number'} · {Math.round(srv.latencyMs)}ms{/if}
              </span>

              {#if srv.toolNames && srv.toolNames.length > 0}
                <button
                  type="button"
                  aria-expanded={toolsOpen}
                  data-testid="ai-mcp-tools-toggle-{srv.id}"
                  class="inline-flex h-5 cursor-pointer items-center rounded-[2px] border border-border bg-card px-1.5 text-[10px] font-medium text-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))]"
                  onclick={() => toggleToolsDrawer(srv.id)}
                >
                  {toolsOpen ? (isZh ? '收起工具' : 'Hide tools') : (isZh ? '查看工具' : 'Tools')}
                </button>
              {/if}

              {#if onReconnectServer && (srv.status === 'disconnected' || srv.status === 'degraded')}
                <button
                  type="button"
                  data-testid="ai-mcp-reconnect-{srv.id}"
                  class="inline-flex h-5 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-1.5 text-[10px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  onclick={() => handleReconnect(srv)}
                >
                  <RotateCcw class="size-2.5" aria-hidden="true" />
                  <span>{isZh ? '重连' : 'Reconnect'}</span>
                </button>
              {/if}

              {#if onToggleServer}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  aria-label="{isEnabled ? (isZh ? '停用' : 'Disable') : (isZh ? '启用' : 'Enable')} {srv.name}"
                  data-testid="ai-mcp-switch-{srv.id}"
                  class="inline-flex h-5 cursor-pointer items-center rounded-[2px] border px-1.5 text-[10px] font-medium transition-colors {isEnabled
                    ? 'border-primary/40 bg-primary/12 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'}"
                  onclick={() => handleToggle(srv)}
                >
                  {isEnabled ? (isZh ? '已启用' : 'Enabled') : (isZh ? '已停用' : 'Disabled')}
                </button>
              {/if}
            </div>
          </div>

          {#if srv.errorText}
            <p
              class="m-0 rounded-[2px] bg-destructive/12 px-2 py-1 font-mono text-[11px] text-destructive"
              role="alert"
              data-testid="ai-mcp-error-{srv.id}"
            >
              {srv.errorText}
            </p>
          {/if}

          {#if toolsOpen && srv.toolNames && srv.toolNames.length > 0}
            <div
              class={cn('flex flex-wrap gap-1 border-t border-border/70 pt-1.5', semantic.classes['tools'])}
              style={semantic.styles['tools']}
              data-testid="ai-mcp-tool-pills-{srv.id}"
            >
              {#each srv.toolNames as toolName (toolName)}
                <span class="rounded-[2px] border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  {toolName}
                </span>
              {/each}
            </div>
          {/if}
        </article>
      {/each}
    </div>
  {/if}
</section>
