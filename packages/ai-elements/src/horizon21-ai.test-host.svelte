<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import AttachmentsDropZone from './components/AttachmentsDropZone.svelte';
  import CopilotSkillBar from './components/CopilotSkillBar.svelte';
  import ModelComparisonCard, {
    type ModelComparisonResult,
  } from './components/ModelComparisonCard.svelte';
  import PromptSlotBar from './components/PromptSlotBar.svelte';
  import ThoughtToolResultCard from './components/ThoughtToolResultCard.svelte';
  import ToolCallCard, { type ToolCallStatus } from './components/ToolCallCard.svelte';
  import type { PromptSlotValues } from './prompt-slots.js';

  interface Props {
    toolStatus?: ToolCallStatus;
    errorText?: string;
    onRerun?: (callId?: string) => void;
    onSelectModel?: (result: ModelComparisonResult) => void;
    onSelectSkill?: (skillId: string | null) => void;
    onToggleSwitch?: (switchId: string, next: boolean) => void;
    onDropFiles?: (files: File[]) => void;
    onSlotChange?: (values: PromptSlotValues) => void;
    telemetry?: AIProviderTelemetry;
  }

  let {
    toolStatus = 'success',
    errorText,
    onRerun,
    onSelectModel,
    onSelectSkill = () => undefined,
    onToggleSwitch = () => undefined,
    onDropFiles = () => undefined,
    onSlotChange,
    telemetry,
  }: Props = $props();

  const comparisonResults: readonly ModelComparisonResult[] = [
    {
      id: 'm-fast',
      model: 'qwen-turbo',
      provider: 'Cluster-A',
      response: '建议使用分区并发索引以降低锁等待。',
      latencyMs: 210,
      tokens: 96,
      score: 91,
      status: 'complete',
    },
    {
      id: 'm-pro',
      model: 'qwen-max',
      provider: 'Cluster-B',
      response: '先检查只读副本延迟，再执行分批回填与并发建索引。',
      latencyMs: 420,
      tokens: 148,
      score: 97,
      status: 'complete',
    },
  ];
</script>

<AIProvider
  locale="zh-CN"
  dir="ltr"
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    ToolCallCard: { root: 'provider-tool-call-card' },
  }}
>
  <AttachmentsDropZone {onDropFiles}>
    <PromptSlotBar
      slots={[
        { key: 'env', label: '环境', kind: 'select', defaultValue: 'staging', options: [{ label: '预发', value: 'staging' }, { label: '生产', value: 'prod' }] },
        { key: 'limit', label: '阈值', kind: 'number', defaultValue: '200' },
      ]}
      {...(onSlotChange ? { onchange: onSlotChange } : {})}
    />
  </AttachmentsDropZone>

  <CopilotSkillBar
    skills={[
      { id: 'sql-audit', label: 'SQL 审计', instruction: '[SQL]' },
      { id: 'rca', label: '根因诊断', instruction: '[RCA]' },
    ]}
    activeSkillId="sql-audit"
    switches={[{ id: 'deep-think', label: '深度思考', defaultChecked: true, enabledInstruction: '[THINK]' }]}
    switchValues={{ 'deep-think': true }}
    {onSelectSkill}
    {onToggleSwitch}
  />

  <ThoughtToolResultCard
    node={{
      key: 't-metrics',
      title: 'tool:query_cluster_metrics',
      status: 'success',
      output: { p99LatencyMs: 142, activeConnections: 84, cacheHitRatio: '98.4%' },
    }}
  />

  <ModelComparisonCard
    title="候选模型响应对比"
    results={comparisonResults}
    winnerId="m-pro"
    {...(onSelectModel ? { onSelect: onSelectModel } : {})}
  />

  <ToolCallCard
    callId="call-pg-inspect-01"
    serverName="postgres-mcp"
    toolName="inspect_replica_lag"
    status={toolStatus}
    durationMs={184}
    arguments={{ cluster: 'ap-southeast-1', maxLagMs: 250 }}
    result={toolStatus === 'success' ? { replica: 'ro-02', lagMs: 48, healthy: true } : undefined}
    {...(errorText !== undefined ? { errorText } : {})}
    {...(onRerun ? { onRerun } : {})}
  />
</AIProvider>
