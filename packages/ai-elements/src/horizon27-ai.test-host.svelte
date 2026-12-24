<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import EvalScorecard, {
    type EvalDimensionEntry,
    type EvalFailureCaseEntry,
    type EvalScorecardSemanticSlot,
    type EvalScorecardSummary,
  } from './components/EvalScorecard.svelte';

  interface Props {
    locale?: 'zh-CN' | 'en-US';
    dimensions?: readonly EvalDimensionEntry[];
    failureCases?: readonly EvalFailureCaseEntry[];
    onSelectDimension?: (dimensionId: string, dimension: EvalDimensionEntry) => void;
    onPromoteCandidate?: (summary: EvalScorecardSummary) => void;
    telemetry?: AIProviderTelemetry;
    slotClasses?: Partial<Readonly<Record<EvalScorecardSemanticSlot, string>>>;
  }

  let {
    locale = 'zh-CN',
    dimensions = [
      {
        id: 'dim-faith',
        label: '事实忠实度 (Faithfulness)',
        category: 'faithfulness',
        score: 94,
        threshold: 88,
        baselineScore: 90,
        weight: 0.4,
      },
      {
        id: 'dim-safety',
        label: '安全护栏合规率 (Safety)',
        category: 'safety',
        score: 99,
        threshold: 95,
        baselineScore: 98,
        weight: 0.4,
      },
      {
        id: 'dim-lat',
        label: '首字响应达标率 (TTFT SLA)',
        category: 'latency',
        score: 89,
        threshold: 80,
        baselineScore: 86,
        weight: 0.2,
      },
    ],
    failureCases = [
      {
        id: 'case-42',
        prompt: '跨租户导出财务明细表',
        reason: '候选提示词在第二轮追问中缺少显式鉴权说明。',
        category: 'safety',
      },
    ],
    onSelectDimension,
    onPromoteCandidate,
    telemetry,
    slotClasses,
  }: Props = $props();
</script>

<AIProvider
  {locale}
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    EvalScorecard: {
      root: 'provider-eval-root',
      dimensions: 'provider-eval-dimensions',
    },
  }}
>
  <EvalScorecard
    runId="eval-run-2026-27"
    title="多智能体提示词回归评测"
    candidateModel="agent-prompt-v4.2"
    baselineModel="agent-prompt-v4.1"
    sampleCount={240}
    {dimensions}
    {failureCases}
    {...(onSelectDimension ? { onSelectDimension } : {})}
    {...(onPromoteCandidate ? { onPromoteCandidate } : {})}
    {...(slotClasses ? { classNames: slotClasses } : {})}
  />
</AIProvider>
