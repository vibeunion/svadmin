<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import RetrievalProvenanceCard, {
    type RetrievalChunkEntry,
    type RetrievalProvenanceSemanticSlot,
    type RetrievalStrategyKind,
  } from './components/RetrievalProvenanceCard.svelte';

  interface Props {
    locale?: 'zh-CN' | 'en-US';
    strategy?: RetrievalStrategyKind;
    chunks?: readonly RetrievalChunkEntry[];
    onSelectChunk?: (chunkId: string, chunk: RetrievalChunkEntry) => void;
    onRequery?: (queryText: string) => void;
    telemetry?: AIProviderTelemetry;
    slotClasses?: Partial<Readonly<Record<RetrievalProvenanceSemanticSlot, string>>>;
  }

  let {
    locale = 'zh-CN',
    strategy = 'hybrid',
    chunks = [
      {
        id: 'chk-rls',
        title: '多租户行级安全隔离规范 v3.2',
        collection: 'sec-handbook',
        status: 'cited',
        score: 0.89,
        rerankScore: 0.96,
        tokenCount: 320,
        uri: 'https://docs.internal/sec/rls-v3',
        excerpt: '所有业务表必须开启 FORCE ROW LEVEL SECURITY 并校验 current_setting 租户会话上下文。',
      },
      {
        id: 'chk-quota',
        title: '网关流控与令牌预算配额策略',
        collection: 'finops-kb',
        status: 'supporting',
        score: 0.82,
        rerankScore: 0.85,
        tokenCount: 210,
        excerpt: '租户月度推理预算达到 90% 时自动触发 critical 告警并切换轻量级路由。',
      },
      {
        id: 'chk-legacy',
        title: '2023 旧版单体认证说明',
        collection: 'archive-kb',
        status: 'filtered',
        score: 0.41,
        tokenCount: 145,
      },
    ],
    onSelectChunk,
    onRequery,
    telemetry,
    slotClasses,
  }: Props = $props();
</script>

<AIProvider
  {locale}
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    RetrievalProvenanceCard: {
      root: 'provider-provenance-root',
      chunk: 'provider-provenance-chunk',
    },
  }}
>
  <RetrievalProvenanceCard
    queryId="qry-rag-01"
    title="企业知识库检索溯源"
    queryText="多租户 RLS 强制隔离与配额告警阈值"
    latencyMs={48}
    {strategy}
    {chunks}
    {...(onSelectChunk ? { onSelectChunk } : {})}
    {...(onRequery ? { onRequery } : {})}
    {...(slotClasses ? { classNames: slotClasses } : {})}
  />
</AIProvider>
