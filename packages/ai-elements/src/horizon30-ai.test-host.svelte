<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import CitationVerificationCard, {
    type CitationClaimEntry,
    type CitationVerificationSemanticSlot,
  } from './components/CitationVerificationCard.svelte';
  import type {
    AIProviderFeedbackEvent,
    AIProviderSourceClickEvent,
  } from './ai-provider-context.js';

  interface Props {
    onFeedback?: ((ev: AIProviderFeedbackEvent) => void) | undefined;
    onSourceClick?: ((ev: AIProviderSourceClickEvent) => void) | undefined;
    onInspectSource?: ((claim: CitationClaimEntry) => void) | undefined;
    onFlagClaim?: ((claim: CitationClaimEntry) => void) | undefined;
    onReverify?: (() => void) | undefined;
  }

  let {
    onFeedback,
    onSourceClick,
    onInspectSource,
    onFlagClaim,
    onReverify,
  }: Props = $props();

  const claims: readonly CitationClaimEntry[] = [
    {
      id: 'c1',
      claimText: 'Tokyo Prod 集群 p95 延迟在切流后稳定在 38ms。',
      verdict: 'supported',
      sourceId: 'doc_sre_01',
      sourceTitle: 'Tokyo Canary Telemetry Report',
      sourceUrl: '/docs/reports/sre-01',
      sourceQuote: 'Ring 1 ap-northeast-1 p95 latency measured 38ms over 60m.',
      confidence: 0.96,
    },
    {
      id: 'c2',
      claimText: '旧版税率字段已在 v3.7 彻底物理删除。',
      verdict: 'contradicted',
      sourceId: 'doc_ddl_04',
      sourceTitle: 'Invoice Schema v3.8 Migration Notes',
      sourceQuote: 'legacy_tax_code remains nullable and deprecated until v4.0.',
      rationale: '原文指出该字段处于 deprecated 状态，要到 v4.0 才会移除。',
      confidence: 0.91,
    },
    {
      id: 'c3',
      claimText: '欧洲区冷备流量将在下周二切换。',
      verdict: 'partial',
      sourceId: 'doc_plan_02',
      sourceTitle: 'Q1 EU Rollout Draft',
      confidence: 0.68,
    },
  ];

  const slotClasses: Partial<Record<CitationVerificationSemanticSlot, string>> = {
    root: 'test-citation-verify-slot-root',
  };
</script>

<AIProvider
  locale="zh-CN"
  classNames={{ CitationVerificationCard: slotClasses }}
  telemetry={{ onFeedback, onSourceClick }}
>
  <CitationVerificationCard
    verificationId="ver_turn_30"
    title="回答引用事实核验"
    subtitle="逐条核对生成断言与检索证据片段的一致性"
    {claims}
    {onInspectSource}
    {onFlagClaim}
    {onReverify}
  />
</AIProvider>
