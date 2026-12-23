<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import ArtifactWorkspace, {
    type WorkspaceArtifactVersion,
  } from './components/ArtifactWorkspace.svelte';
  import CopilotConversationsDrawer from './components/CopilotConversationsDrawer.svelte';
  import SubagentTaskCard, {
    type SubagentTaskItem,
  } from './components/SubagentTaskCard.svelte';
  import ThoughtChain from './components/ThoughtChain.svelte';
  import type { CopilotConversationSession } from './copilot-conversations.js';
  import type { ThoughtChainNode } from './thought-chain.js';

  interface Props {
    agents?: readonly SubagentTaskItem[];
    onInspectAgent?: (agent: SubagentTaskItem) => void;
    onRetryAgent?: (agent: SubagentTaskItem) => void;
    onRetryThought?: (node: ThoughtChainNode) => void;
    onSelectSession?: (sessionId: string) => void;
    telemetry?: AIProviderTelemetry;
  }

  let {
    agents = [
      {
        id: 'ag-db',
        role: '数据库审计子代理',
        task: '核查只读副本复制延迟与慢查询索引覆盖率',
        status: 'completed',
        model: 'gemini-3-flash',
        summary: '3 个副本延迟均低于 12ms',
        durationMs: 1420,
        toolCalls: 4,
      },
      {
        id: 'ag-sec',
        role: '安全边界子代理',
        task: '验证行级安全策略与租户隔离约束',
        status: 'failed',
        model: 'gemini-3-pro',
        errorText: 'Connection timeout on audit_replica_2',
        durationMs: 3100,
        toolCalls: 2,
      },
      {
        id: 'ag-net',
        role: '网关流量子代理',
        task: '统计边缘节点 P95 响应时间分布',
        status: 'running',
        model: 'gemini-3-flash',
        toolCalls: 3,
      },
    ],
    onInspectAgent,
    onRetryAgent,
    onRetryThought,
    onSelectSession = () => undefined,
    telemetry,
  }: Props = $props();

  const artifacts: readonly WorkspaceArtifactVersion[] = [
    {
      id: 'art-1',
      version: 1,
      title: 'Pool Policy',
      kind: 'code',
      source: 'max_conn = 100\ntimeout = 15',
      createdAt: 1_700_000_000_000,
    },
    {
      id: 'art-2',
      version: 2,
      title: 'Pool Policy',
      kind: 'code',
      previousSource: 'max_conn = 100\ntimeout = 15',
      source: 'max_conn = 250\ntimeout = 15',
      createdAt: 1_700_000_060_000,
    },
  ];

  const sessions: readonly CopilotConversationSession[] = [
    {
      id: 'sess-1',
      title: '生产集群巡检',
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_050_000,
      pinned: true,
      turns: [],
    },
    {
      id: 'sess-2',
      title: '容量扩容推演',
      createdAt: 1_700_000_010_000,
      updatedAt: 1_700_000_020_000,
      turns: [],
    },
  ];

  const thoughtItems: readonly ThoughtChainNode[] = [
    {
      key: 'step-1',
      title: '加载集群拓扑',
      status: 'success',
      durationMs: 240,
      output: { clusters: 3 },
    },
    {
      key: 'step-2',
      title: '拉取压测指标',
      status: 'error',
      durationMs: 850,
      error: 'Upstream timeout',
    },
  ];
</script>

<AIProvider
  locale="zh-CN"
  dir="ltr"
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    SubagentTaskCard: { root: 'provider-subagent-task-card' },
  }}
>
  <CopilotConversationsDrawer
    {sessions}
    activeSessionId="sess-1"
    nowMs={1_700_000_100_000}
    {onSelectSession}
    onNewSession={() => undefined}
    onDeleteSession={() => undefined}
  />

  <ThoughtChain
    title="诊断执行链"
    items={thoughtItems}
    liveTimer={false}
    {...(onRetryThought ? { onRetry: onRetryThought } : {})}
  />

  <ArtifactWorkspace {artifacts} />

  <SubagentTaskCard
    subtitle="并行核查数据库、安全边界与边缘网关"
    {agents}
    {...(onInspectAgent ? { onInspectAgent } : {})}
    {...(onRetryAgent ? { onRetryAgent } : {})}
  />
</AIProvider>
