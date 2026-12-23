<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import ContextBudgetBar, {
    type ContextBudgetSegment,
  } from './components/ContextBudgetBar.svelte';
  import CopilotInlineSlotComposer from './components/CopilotInlineSlotComposer.svelte';
  import CopilotPromptPlaybook, {
    type CopilotPromptPlaybookItem,
  } from './components/CopilotPromptPlaybook.svelte';
  import CopilotReferenceDrawer from './components/CopilotReferenceDrawer.svelte';
  import CopilotSuggestionMenu from './components/CopilotSuggestionMenu.svelte';
  import type { ContextTokenBudgetSnapshot } from './conversation-virtual-budget.js';
  import type { CopilotSuggestionItem } from './copilot-rich-ux.js';

  interface Props {
    snapshot?: ContextTokenBudgetSnapshot;
    onCompact?: () => void;
    onSelectSuggestion?: (item: CopilotSuggestionItem) => void;
    onSelectPrompt?: (item: CopilotPromptPlaybookItem) => void;
    telemetry?: AIProviderTelemetry;
  }

  let {
    snapshot = {
      usedTokens: 102_400,
      maxTokens: 128_000,
      remainingTokens: 25_600,
      ratio: 0.8,
      percent: 80,
      status: 'warning',
    },
    onCompact,
    onSelectSuggestion = () => undefined,
    onSelectPrompt = () => undefined,
    telemetry,
  }: Props = $props();

  const segments: readonly ContextBudgetSegment[] = [
    { key: 'sys', label: '系统提示词', tokens: 12_400, tone: 'neutral' },
    { key: 'refs', label: '知识引用', tokens: 34_000, tone: 'info' },
    { key: 'hist', label: '对话历史', tokens: 56_000, tone: 'warning' },
  ];
</script>

<AIProvider
  locale="zh-CN"
  dir="ltr"
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    ContextBudgetBar: { root: 'provider-context-budget-bar' },
  }}
>
  <CopilotSuggestionMenu
    items={[
      { id: 'cmd-audit', kind: 'slash', label: '/audit', insertText: '/audit ', description: '执行只读架构审计' },
      { id: 'cmd-plan', kind: 'slash', label: '/plan', insertText: '/plan ', description: '生成分阶段变更计划' },
    ]}
    activeIndex={0}
    onSelect={onSelectSuggestion}
  />

  <CopilotPromptPlaybook
    groups={[
      {
        key: 'sre',
        label: 'SRE 巡检',
        badge: '2',
        children: [
          { key: 'p-lag', label: '检查副本延迟', prompt: '检查所有只读副本延迟', description: '按区域排序' },
        ],
      },
      {
        key: 'sql',
        label: 'SQL 调优',
        children: [
          { key: 'p-idx', label: '慢查询索引建议', prompt: '分析慢查询执行计划' },
        ],
      },
    ]}
    {onSelectPrompt}
  />

  <CopilotInlineSlotComposer
    template="检查 [cluster] 的最大连接数"
    schemas={[{ key: 'cluster', label: '集群', kind: 'text', defaultValue: 'ap-east-1' }]}
  />

  <CopilotReferenceDrawer
    references={[
      { id: 'ref-1', title: '容量评估规范 v3', kind: 'quote', snippet: 'P99 预算 200ms' },
    ]}
    selectedRecordId="ord-1024"
    currentResource="orders"
  />

  <ContextBudgetBar
    {snapshot}
    {segments}
    {...(onCompact ? { onCompact } : {})}
  />
</AIProvider>
