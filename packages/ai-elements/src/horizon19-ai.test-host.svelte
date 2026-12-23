<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import AIProvider from './components/AIProvider.svelte';
  import Attachments, {
    type AttachmentEntry,
    type AttachmentsOverflow,
  } from './components/Attachments.svelte';
  import Bubble, { type BubblePlacement, type BubbleTypingConfig } from './components/Bubble.svelte';
  import BubbleDivider from './components/BubbleDivider.svelte';
  import BubbleSystem from './components/BubbleSystem.svelte';
  import ConfirmationCard, {
    type ConfirmationDecisionPayload,
    type ConfirmationRiskLevel,
  } from './components/ConfirmationCard.svelte';
  import SenderSwitch from './components/SenderSwitch.svelte';

  interface Props {
    bubbleText?: string;
    bubblePlacement?: BubblePlacement;
    typing?: boolean | BubbleTypingConfig;
    onTypingComplete?: () => void;
    attachments?: readonly AttachmentEntry[];
    overflow?: AttachmentsOverflow;
    maxCount?: number;
    onRemoveAttachment?: (uid: string, item: AttachmentEntry) => void;
    onAddFiles?: (files: readonly File[]) => void;
    confirmRisk?: ConfirmationRiskLevel;
    allowReason?: boolean;
    onApprove?: (payload: ConfirmationDecisionPayload) => void;
    onReject?: (payload: ConfirmationDecisionPayload) => void;
    telemetry?: AIProviderTelemetry;
    switchChecked?: boolean;
    onSwitchChange?: (checked: boolean) => void;
  }

  let {
    bubbleText = '区域节点健康度 99.98%',
    bubblePlacement = 'start',
    typing,
    onTypingComplete,
    attachments = [],
    overflow = 'scrollX',
    maxCount,
    onRemoveAttachment,
    onAddFiles,
    confirmRisk = 'high',
    allowReason = true,
    onApprove,
    onReject,
    telemetry,
    switchChecked = false,
    onSwitchChange,
  }: Props = $props();
</script>

<AIProvider
  locale="zh-CN"
  dir="ltr"
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    Attachments: { root: 'provider-attachments' },
    ConfirmationCard: { root: 'provider-confirmation' },
  }}
>
  <BubbleDivider label="2026-12-23" kind="date" badge="Live" />
  <BubbleSystem tone="info" label="已挂载 2 个只读诊断视图" />

  <Bubble
    from="assistant"
    placement={bubblePlacement}
    shape="corner"
    text={bubbleText}
    {...(typing !== undefined ? { typing } : {})}
    {...(onTypingComplete ? { onTypingComplete } : {})}
  />

  <SenderSwitch
    checked={switchChecked}
    checkedChildren="深度推理"
    unCheckedChildren="快速响应"
    {...(onSwitchChange ? { onChange: onSwitchChange } : {})}
  />

  <Attachments
    items={attachments}
    {overflow}
    {...(maxCount !== undefined ? { maxCount } : {})}
    placeholder={{ title: '点击上传诊断日志', description: '支持 JSON / SQL / CSV' }}
    {...(onRemoveAttachment ? { onRemove: onRemoveAttachment } : {})}
    {...(onAddFiles ? { onAddFiles } : {})}
  />

  <ConfirmationCard
    id="confirm-sql-1"
    title="执行生产索引重建"
    toolName="db.reindex_concurrently"
    description="将在只读副本校验通过后对 orders_idx 执行在线重建"
    riskLevel={confirmRisk}
    {allowReason}
    parameters={{ table: 'public.orders', concurrently: true, timeoutMs: 30000 }}
    {...(onApprove ? { onApprove } : {})}
    {...(onReject ? { onReject } : {})}
  />
</AIProvider>
