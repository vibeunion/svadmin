<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import McpServerStatusCard, {
    type McpServerEntry,
    type McpServerSemanticSlot,
  } from './components/McpServerStatusCard.svelte';

  interface Props {
    locale?: 'zh-CN' | 'en-US';
    servers?: readonly McpServerEntry[];
    onReconnectServer?: (server: McpServerEntry) => void;
    onToggleServer?: (server: McpServerEntry, nextEnabled: boolean) => void;
    telemetry?: AIProviderTelemetry;
    slotClasses?: Partial<Readonly<Record<McpServerSemanticSlot, string>>>;
  }

  let {
    locale = 'zh-CN',
    servers = [
      {
        id: 'mcp-postgres',
        name: 'postgres-readonly',
        status: 'connected',
        transport: 'stdio',
        enabled: true,
        toolCount: 4,
        resourceCount: 2,
        latencyMs: 14,
        toolNames: ['query_sql', 'describe_table', 'list_schemas', 'explain_plan'],
      },
      {
        id: 'mcp-sentry',
        name: 'sentry-telemetry',
        status: 'degraded',
        transport: 'streamable-http',
        enabled: true,
        toolCount: 2,
        latencyMs: 420,
        toolNames: ['list_issues', 'get_trace'],
        errorText: 'Upstream rate limit warning (HTTP 429 retry)',
      },
      {
        id: 'mcp-archive',
        name: 'cold-storage',
        status: 'disconnected',
        transport: 'sse',
        enabled: false,
        toolCount: 3,
      },
    ],
    onReconnectServer,
    onToggleServer,
    telemetry,
    slotClasses,
  }: Props = $props();
</script>

<AIProvider
  {locale}
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    McpServerStatusCard: {
      root: 'provider-mcp-root',
      server: 'provider-mcp-server',
    },
  }}
>
  <McpServerStatusCard
    {servers}
    {...(onReconnectServer ? { onReconnectServer } : {})}
    {...(onToggleServer ? { onToggleServer } : {})}
    {...(slotClasses ? { classNames: slotClasses } : {})}
  />
</AIProvider>
