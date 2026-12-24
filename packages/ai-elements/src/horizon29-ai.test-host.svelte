<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import PromptVariableFormCard, {
    type PromptVariablePreset,
    type PromptVariableSchemaItem,
    type PromptVariableSemanticSlot,
  } from './components/PromptVariableFormCard.svelte';
  import type { AIProviderFeedbackEvent } from './ai-provider-context.js';

  interface Props {
    onFeedback?: (ev: AIProviderFeedbackEvent) => void;
    onApplyPrompt?: (
      prompt: string,
      values: Readonly<Record<string, string | number | boolean>>,
    ) => void;
  }

  let { onFeedback, onApplyPrompt }: Props = $props();

  const template = 'Audit service {{service}} in {{region}} with window {{windowMinutes}}m.';
  const variables: readonly PromptVariableSchemaItem[] = [
    { name: 'service', label: 'Service', kind: 'text', required: true },
    {
      name: 'region',
      label: 'Region',
      kind: 'select',
      required: true,
      options: ['ap-northeast-1', 'eu-central-1'],
      defaultValue: 'ap-northeast-1',
    },
    {
      name: 'windowMinutes',
      label: 'Window (min)',
      kind: 'number',
      required: true,
      defaultValue: 30,
    },
  ];

  const presets: readonly PromptVariablePreset[] = [
    {
      id: 'payments-p1',
      label: 'Payments P1',
      values: { service: 'payments-api', region: 'ap-northeast-1', windowMinutes: 15 },
    },
  ];

  const slotClasses: Partial<Record<PromptVariableSemanticSlot, string>> = {
    root: 'test-prompt-var-slot-root',
  };
</script>

<AIProvider
  locale="zh-CN"
  classNames={{ PromptVariableFormCard: slotClasses }}
  telemetry={{ onFeedback }}
>
  <PromptVariableFormCard
    templateId="tpl_sre_audit"
    title="SRE 巡检提示词模板"
    subtitle="注入必填参数后发送"
    {template}
    {variables}
    {presets}
    {onApplyPrompt}
  />
</AIProvider>
