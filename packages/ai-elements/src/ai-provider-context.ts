/**
 * Horizon-15 global AIProvider context: locale message packs, component semantic
 * anatomy overrides (`classNames` / `styles`), shortcut defaults, vendor protocol
 * defaults, pricing configuration and text direction.
 */

import { getContext, hasContext, setContext } from 'svelte';
import type { InferencePricingConfig, VendorProtocol } from './chat-vendor-adapters.js';

export type AIProviderLocale = 'zh-CN' | 'en-US';
export type AIProviderDirection = 'ltr' | 'rtl';
export type AIShortcutSubmitMode = 'enter' | 'mod+enter';

export type AIComponentName =
  | 'Bubble'
  | 'BubbleList'
  | 'Sender'
  | 'Suggestion'
  | 'Attachments'
  | 'ConfirmationCard'
  | 'ExecutionPlanCard'
  | 'ToolCallCard'
  | 'ContextBudgetBar'
  | 'SubagentTaskCard'
  | 'McpServerStatusCard'
  | 'GuardrailPolicyCard'
  | 'RetrievalProvenanceCard'
  | 'EvalScorecard'
  | 'MemoryContextCard'
  | 'PromptVariableFormCard'
  | 'CitationVerificationCard'
  | 'ToolApprovalBatchCard'
  | 'ModelRoutingCard'
  | 'AgentSandboxExecutionCard'
  | 'ContextCacheMetricsCard'
  | 'StructuredOutputValidatorCard'
  | 'VoiceSessionTelemetryCard'
  | 'BrowserComputerUseCard'
  | 'AgentHandoffCard'
  | 'KnowledgeIngestionCard'
  | 'BatchInferenceJobCard'
  | 'FineTuningJobCard'
  | 'PolicyComplianceScorecard'
  | 'RedTeamCampaignCard'
  | 'DlpRedactionAuditCard'
  | 'AiCircuitBreakerFallbackCard'
  | 'AiToolPermissionScopeCard'
  | 'AiEvalRegressionGateCard'
  | 'AiRagCitationGroundingCard'
  | 'AiPromptInjectionFirewallCard'
  | 'AiSemanticCacheHitCard'
  | 'AiMcpServerTrustCard'
  | 'AiA2aAgentCardTrustCard'
  | 'AiToolReplayDeterminismCard'
  | 'AiContextWindowIntegrityCard'
  | 'AiStructuredOutputSchemaDriftCard'
  | 'AiReasoningBudgetSpinCard'
  | 'AiMultiAgentConsensusGuardCard'
  | 'AiToolCallSandboxEgressCard'
  | 'AiMcpSamplingHumanApprovalCard'
  | 'AiMcpRootUriBoundaryCard'
  | 'AiMcpToolAnnotationTrustCard'
  | 'AiMcpResourceSubscriptionFloodCard'
  | 'AiMcpElicitationFormPrivacyCard'
  | 'AiMcpPromptInjectionTemplateGuardCard'
  | 'AiMcpRootsBoundaryDisclosureGuardCard'
  | 'AiMcpSamplingTokenBudgetLoopGuardCard'
  | 'AiMcpStreamableHttpSessionGuardCard'
  | 'AiMcpOauthResourceAudienceGuardCard'
  | 'AiMcpToolRegistryRugpullGuardCard'
  | 'AiMcpAsyncTaskLifecycleQuotaGuardCard'
  | 'AiMcpDualEraProtocolDiscoveryGuardCard'
  | 'AiMcpStatelessIssuerStateHandleGuardCard'
  | 'AiMcpMrtrInputRequiredLoopGuardCard'
  | 'AiMcpAppsExtensionSandboxCspGuardCard'
  | 'AiMcpExtensionLifecycleDcrDeprecationGuardCard'
  | 'AiMcpEventsSubscriptionWebhookSignatureGuardCard'
  | 'AiMcpHeaderRoutingCacheScopeGuardCard'
  | 'AiMcpSkillsExtensionIntegrityOriginGuardCard'
  | 'AiMcpJsonSchema2020ServerCardGuardCard'
  | 'AiMcpDpopProofIssuerMixupMrtrGuardCard'
  | 'AiMcpEnterpriseIdJagCimdTasks2663GuardCard'
  | 'AiMcpElicitationUrlIsolationSep2260TraceGuardCard'
  | 'AiMcpResourceTemplateAnnotationCompletionGuardCard'
  | 'AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard'
  | 'AiMcpStructuredOutputDivergenceTasks2026GuardCard'
  | 'AiMcpToolShadowingUnicodeBidiSubBoundGuardCard'
  | 'AiMcpRegistryNamespacePackageOwnershipGuardCard'
  | 'AiMcpStdioTransportEnvScrubFramingGuardCard'
  | 'AiMcpLocalhostRebindingJsonrpcBatchGuardCard'
  | 'AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard'
  | 'AiMcpOauthProtectedResourcePkceRotationGuardCard'
  | 'ThinkBlock'
  | 'FeedbackActions'
  | 'AIFileTree'
  | 'Welcome'
  | 'Prompts'
  | 'ThoughtChain'
  | 'Conversations'
  | 'Sources'
  | 'FileCard'
  | 'ArtifactWorkspace'
  | 'InferenceMetricsBar';

export type AISemanticSlotMap = Partial<Record<AIComponentName, Record<string, string>>>;

export interface AIProviderShortcuts {
  readonly newConversation?: string;
  readonly togglePanel?: string;
  readonly submit?: AIShortcutSubmitMode;
  readonly stopGeneration?: string;
}

export interface AIProviderSenderMessages {
  readonly placeholder: string;
  readonly send: string;
  readonly stop: string;
  readonly attach: string;
  readonly headerToggle: string;
  readonly headerLabel: string;
}

export interface AIProviderConversationsMessages {
  readonly title: string;
  readonly searchPlaceholder: string;
  readonly searchLabel: string;
  readonly newConversation: string;
  readonly pin: string;
  readonly unpin: string;
  readonly pinned: string;
  readonly rename: string;
  readonly renameInputLabel: string;
  readonly exportMarkdown: string;
  readonly exportJson: string;
  readonly delete: string;
  readonly empty: string;
  readonly groupByDate: string;
  readonly groupByResource: string;
}

export interface AIProviderThoughtChainMessages {
  readonly title: string;
  readonly thinking: string;
  readonly complete: string;
  readonly error: string;
}

export interface AIProviderBubbleMessages {
  readonly edit: string;
  readonly regenerate: string;
  readonly copy: string;
  readonly branchPrev: string;
  readonly branchNext: string;
}

export interface AIProviderSourcesMessages {
  readonly title: string;
  readonly open: string;
  readonly close: string;
}

export interface AIProviderDropZoneMessages {
  readonly title: string;
  readonly hint: string;
}

export interface AIProviderMessagePack {
  readonly sender: AIProviderSenderMessages;
  readonly conversations: AIProviderConversationsMessages;
  readonly thoughtChain: AIProviderThoughtChainMessages;
  readonly bubble: AIProviderBubbleMessages;
  readonly sources: AIProviderSourcesMessages;
  readonly dropZone: AIProviderDropZoneMessages;
}

export interface AIProviderMessagesOverride {
  readonly sender?: Partial<AIProviderSenderMessages>;
  readonly conversations?: Partial<AIProviderConversationsMessages>;
  readonly thoughtChain?: Partial<AIProviderThoughtChainMessages>;
  readonly bubble?: Partial<AIProviderBubbleMessages>;
  readonly sources?: Partial<AIProviderSourcesMessages>;
  readonly dropZone?: Partial<AIProviderDropZoneMessages>;
}

export interface AIProviderContextValue {
  readonly locale: AIProviderLocale;
  readonly dir: AIProviderDirection;
  readonly classPrefix: string;
  readonly allowAttachments: boolean;
  readonly messages: AIProviderMessagePack;
  readonly classNames: AISemanticSlotMap;
  readonly styles: AISemanticSlotMap;
  readonly shortcuts: AIProviderShortcuts;
  readonly defaultVendor: VendorProtocol | 'auto';
  readonly pricingConfig?: InferencePricingConfig | undefined;
  readonly telemetry: AIProviderTelemetry;
}

export interface AIProviderCopyEvent {
  readonly component: string;
  readonly text?: string | undefined;
}

export interface AIProviderFeedbackEvent {
  readonly component: string;
  readonly value: string;
  readonly targetId?: string | undefined;
}

export interface AIProviderBranchChangeEvent {
  readonly component: string;
  readonly direction: 'prev' | 'next';
  readonly index: number;
  readonly total: number;
}

export interface AIProviderSourceClickEvent {
  readonly component: string;
  readonly sourceKey: string;
  readonly title?: string | undefined;
  readonly url?: string | undefined;
}

export interface AIProviderThinkToggleEvent {
  readonly component: string;
  readonly expanded: boolean;
  readonly streaming: boolean;
  readonly contentLength: number;
}

/** Global telemetry hooks injected through `AIProvider`; every hook is optional. */
export interface AIProviderTelemetry {
  readonly onCopy?: ((event: AIProviderCopyEvent) => void) | undefined;
  readonly onFeedback?: ((event: AIProviderFeedbackEvent) => void) | undefined;
  readonly onBranchChange?: ((event: AIProviderBranchChangeEvent) => void) | undefined;
  readonly onSourceClick?: ((event: AIProviderSourceClickEvent) => void) | undefined;
  readonly onThinkToggle?: ((event: AIProviderThinkToggleEvent) => void) | undefined;
}

export const AI_PROVIDER_MESSAGES: Readonly<Record<AIProviderLocale, AIProviderMessagePack>> = {
  'en-US': {
    sender: {
      placeholder: 'Type a message…',
      send: 'Send message',
      stop: 'Stop generation',
      attach: 'Attach files',
      headerToggle: 'Toggle context drawer',
      headerLabel: 'Context attachments',
    },
    conversations: {
      title: 'Conversation history',
      searchPlaceholder: 'Search sessions…',
      searchLabel: 'Search conversations',
      newConversation: 'New conversation',
      pin: 'Pin session',
      unpin: 'Unpin session',
      pinned: 'Pinned',
      rename: 'Rename session',
      renameInputLabel: 'Rename conversation',
      exportMarkdown: 'Export Markdown',
      exportJson: 'Export JSON',
      delete: 'Delete session',
      empty: 'No matching conversations.',
      groupByDate: 'By Date',
      groupByResource: 'By Resource',
    },
    thoughtChain: {
      title: 'Thought chain',
      thinking: 'Thinking…',
      complete: 'Completed',
      error: 'Failed',
    },
    bubble: {
      edit: 'Edit message',
      regenerate: 'Regenerate',
      copy: 'Copy message',
      branchPrev: 'Previous branch',
      branchNext: 'Next branch',
    },
    sources: {
      title: 'Sources',
      open: 'Open sources',
      close: 'Close sources',
    },
    dropZone: {
      title: 'Drop files to attach',
      hint: 'Release to add files to the conversation',
    },
  },
  'zh-CN': {
    sender: {
      placeholder: '输入消息…',
      send: '发送消息',
      stop: '停止生成',
      attach: '添加附件',
      headerToggle: '展开或收起上下文抽屉',
      headerLabel: '上下文附件',
    },
    conversations: {
      title: '会话历史',
      searchPlaceholder: '搜索会话…',
      searchLabel: '搜索会话',
      newConversation: '新建会话',
      pin: '置顶会话',
      unpin: '取消置顶',
      pinned: '已置顶',
      rename: '重命名会话',
      renameInputLabel: '重命名会话',
      exportMarkdown: '导出 Markdown',
      exportJson: '导出 JSON',
      delete: '删除会话',
      empty: '没有匹配的会话。',
      groupByDate: '按日期',
      groupByResource: '按资源',
    },
    thoughtChain: {
      title: '思考链',
      thinking: '思考中…',
      complete: '已完成',
      error: '执行失败',
    },
    bubble: {
      edit: '编辑消息',
      regenerate: '重新生成',
      copy: '复制消息',
      branchPrev: '上一个分支',
      branchNext: '下一个分支',
    },
    sources: {
      title: '引用来源',
      open: '打开引用来源',
      close: '关闭引用来源',
    },
    dropZone: {
      title: '拖拽文件到此处上传',
      hint: '松开鼠标即可添加附件',
    },
  },
};

export function mergeAIProviderMessages(
  locale: AIProviderLocale,
  override?: AIProviderMessagesOverride,
): AIProviderMessagePack {
  const base = AI_PROVIDER_MESSAGES[locale];
  if (!override) return base;
  return {
    sender: { ...base.sender, ...override.sender },
    conversations: { ...base.conversations, ...override.conversations },
    thoughtChain: { ...base.thoughtChain, ...override.thoughtChain },
    bubble: { ...base.bubble, ...override.bubble },
    sources: { ...base.sources, ...override.sources },
    dropZone: { ...base.dropZone, ...override.dropZone },
  };
}

const DEFAULT_AI_PROVIDER_CONTEXT: AIProviderContextValue = {
  locale: 'en-US',
  dir: 'ltr',
  classPrefix: 'svadmin',
  allowAttachments: true,
  messages: AI_PROVIDER_MESSAGES['en-US'],
  classNames: {},
  styles: {},
  shortcuts: { submit: 'enter' },
  defaultVendor: 'auto',
  telemetry: {},
};

const AI_PROVIDER_CONTEXT_KEY = Symbol('svadmin-ai-provider-context');

export function setAIProviderContext(context: AIProviderContextValue): AIProviderContextValue {
  setContext(AI_PROVIDER_CONTEXT_KEY, context);
  return context;
}

export function useAIProviderContext(): AIProviderContextValue {
  if (!hasContext(AI_PROVIDER_CONTEXT_KEY)) return DEFAULT_AI_PROVIDER_CONTEXT;
  return getContext<AIProviderContextValue>(AI_PROVIDER_CONTEXT_KEY);
}

export function useAIProviderMessages(component: keyof AIProviderMessagePack): string[] {
  return Object.values(useAIProviderContext().messages[component]);
}

export function resolveAISemanticContext<TSlot extends string = string>(
  context: AIProviderContextValue,
  component: AIComponentName,
  classNames?: Partial<Readonly<Record<TSlot, string>>>,
  styles?: Partial<Readonly<Record<TSlot, string>>>,
): {
  readonly classes: Partial<Readonly<Record<TSlot, string>>>;
  readonly styles: Partial<Readonly<Record<TSlot, string>>>;
} {
  return {
    classes: {
      ...(context.classNames[component] as Partial<Readonly<Record<TSlot, string>>> | undefined),
      ...(classNames ?? {}),
    },
    styles: {
      ...(context.styles[component] as Partial<Readonly<Record<TSlot, string>>> | undefined),
      ...(styles ?? {}),
    },
  };
}

export function isModKeySubmit(
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'isComposing'>,
  mode: AIShortcutSubmitMode,
): boolean {
  if (event.key !== 'Enter' || event.isComposing) return false;
  if (mode === 'mod+enter') {
    return (event.metaKey || event.ctrlKey) && !event.shiftKey;
  }
  return !event.shiftKey && !event.metaKey && !event.ctrlKey;
}
