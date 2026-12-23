/**
 * Horizon-16 Lane 3: shared `AIProvider` context fallback resolution.
 *
 * Centralizes locale / direction / classPrefix / shortcut / attachment / pricing /
 * telemetry fallbacks so every core AI component resolves provider defaults the
 * same way and explicit component props always win.
 */

import type {
  AIProviderContextValue,
  AIProviderDirection,
  AIProviderShortcuts,
  AIProviderTelemetry,
  AIShortcutSubmitMode,
} from '../ai-provider-context.js';
import type { InferencePricingConfig } from '../chat-vendor-adapters.js';
import {
  decoratePromptWithSkillAndSwitches,
  exportCopilotSession,
  type CopilotConversationSession,
  type CopilotSkillMode,
  type CopilotSwitchOption,
} from '../copilot-conversations.js';
import { expandInlineSlotTokens } from '../inline-prompt-slots.js';
import {
  compilePromptFromSlots,
  type PromptSlotSchema,
  type PromptSlotValues,
} from '../prompt-slots.js';

export type AIProviderLocaleTag = 'zh' | 'en';

export interface AIProviderDefaultOverrides {
  readonly locale?: string | undefined;
  readonly direction?: AIProviderDirection | undefined;
  readonly classPrefix?: string | undefined;
  readonly shortcuts?: AIProviderShortcuts | undefined;
  readonly allowAttachments?: boolean | undefined;
  readonly pricingConfig?: InferencePricingConfig | undefined;
  readonly telemetry?: AIProviderTelemetry | undefined;
}

export interface ResolvedAIProviderDefaults {
  readonly locale: string;
  readonly localeTag: AIProviderLocaleTag;
  readonly direction: AIProviderDirection;
  readonly classPrefix: string;
  readonly shortcuts: AIProviderShortcuts;
  readonly allowAttachments: boolean;
  readonly pricingConfig: InferencePricingConfig | undefined;
  readonly telemetry: AIProviderTelemetry;
}

/** 将任意 locale 归一到 `zh` / `en` 短标记。 */
export function resolveAIProviderLocaleTag(locale: string | undefined): AIProviderLocaleTag {
  return (locale ?? 'en-US').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function resolveAIProviderDefaults(
  context: AIProviderContextValue,
  overrides: AIProviderDefaultOverrides = {},
): ResolvedAIProviderDefaults {
  const locale = overrides.locale ?? context.locale;
  const direction = overrides.direction ?? context.dir;
  const classPrefix = overrides.classPrefix ?? context.classPrefix ?? 'svadmin';
  const shortcuts: AIProviderShortcuts = {
    ...context.shortcuts,
    ...(overrides.shortcuts ?? {}),
  };
  return {
    locale,
    localeTag: resolveAIProviderLocaleTag(locale),
    direction,
    classPrefix,
    shortcuts,
    allowAttachments: overrides.allowAttachments ?? context.allowAttachments ?? true,
    pricingConfig: overrides.pricingConfig ?? context.pricingConfig,
    telemetry: overrides.telemetry ?? context.telemetry ?? {},
  };
}

/** 按 `AIProvider.classPrefix` 重写 `svadmin-*` 类名前缀（默认前缀保持原类名不变）。 */
export function applyAIProviderClassPrefix(classPrefix: string, token: string): string {
  if (!classPrefix || classPrefix === 'svadmin') return token;
  return token.startsWith('svadmin') ? `${classPrefix}${token.slice('svadmin'.length)}` : token;
}

/** 根据 provider locale 选择双语固定文案。 */
export function pickAIProviderCopy(
  localeTag: AIProviderLocaleTag,
  copy: { readonly zh: string; readonly en: string },
): string {
  return localeTag === 'zh' ? copy.zh : copy.en;
}

export type ComposerSubmitKeyAction = 'native' | 'submit' | 'block';

/**
 * 解析输入框 Enter 键行为：`enter` 模式沿用原生提交；`mod+enter` 模式拦截裸 Enter
 * 并在 Cmd/Ctrl+Enter 时主动提交。
 */
export function resolveComposerSubmitKeyAction(
  event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'isComposing'>,
  mode: AIShortcutSubmitMode | undefined,
): ComposerSubmitKeyAction {
  if (event.key !== 'Enter' || event.isComposing) return 'native';
  if ((mode ?? 'enter') !== 'mod+enter') return 'native';
  if ((event.metaKey || event.ctrlKey) && !event.shiftKey) return 'submit';
  if (!event.metaKey && !event.ctrlKey && !event.shiftKey) return 'block';
  return 'native';
}

export interface CopilotReferenceLike {
  readonly title: string;
  readonly snippet?: string | undefined;
}

/** 将引用抽屉中的上下文条目编译为提示词附加上下文块。 */
export function buildCopilotReferenceContextBlock(references: readonly CopilotReferenceLike[]): string {
  if (references.length === 0) return '';
  const lines = references.map((ref) => `- ${ref.title}${ref.snippet ? `: ${ref.snippet}` : ''}`);
  return `\n[Referenced Context]\n${lines.join('\n')}\n`;
}

/** 触发浏览器端文本文件下载（SSR 环境安全空操作）。 */
export function downloadTextDocument(filename: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: mimeType }));
  link.download = filename;
  link.click();
}

export interface CopilotFeedbackTranscriptLike {
  readonly id: string;
  readonly activeBranchIndex: number;
  readonly branches: readonly {
    readonly prompt: string;
    readonly text: string;
    readonly displayMarkdown?: string | undefined;
  }[];
}

/** 读取指定 turn 当前激活分支的提问与回答文本，用于反馈遥测。 */
export function readActiveFeedbackTranscript(
  turns: readonly CopilotFeedbackTranscriptLike[],
  turnId: string,
): { readonly prompt: string; readonly answer: string } {
  const turn = turns.find((item) => item.id === turnId);
  const branch = turn?.branches[turn.activeBranchIndex] ?? turn?.branches[0];
  return {
    prompt: branch?.prompt ?? '',
    answer: branch?.displayMarkdown ?? branch?.text ?? '',
  };
}

export interface CopilotSubmissionInput {
  readonly rawText?: string | undefined;
  readonly draftText: string;
  readonly slots: readonly PromptSlotSchema[];
  readonly slotValues: PromptSlotValues;
  readonly references: readonly CopilotReferenceLike[];
  readonly activeSkill: CopilotSkillMode | null;
  readonly switches: readonly CopilotSwitchOption[];
  readonly switchValues: Readonly<Record<string, boolean>>;
  readonly hasAttachments: boolean;
  readonly currentResource?: string | undefined;
}

export interface CopilotSubmissionRequest {
  readonly decoratedPrompt: string;
  readonly displayPrompt: string;
  readonly resource?: string | undefined;
}

/** 编译 Copilot 提交请求：展开行内插槽、编译模板、拼接引用上下文并附加技能/开关指令。 */
export function buildCopilotSubmissionRequest(
  input: CopilotSubmissionInput,
): CopilotSubmissionRequest | null {
  const candidate = expandInlineSlotTokens(input.rawText ?? input.draftText, input.slotValues);
  const compiled = compilePromptFromSlots(input.slots, input.slotValues, candidate);
  if (!compiled.prompt && !input.hasAttachments) return null;
  const basePrompt = compiled.prompt || 'Inspect attached files';
  const decoratedPrompt = decoratePromptWithSkillAndSwitches(
    `${basePrompt}${buildCopilotReferenceContextBlock(input.references)}`,
    {
      activeSkill: input.activeSkill,
      switches: input.switches,
      switchValues: input.switchValues,
    },
  );
  const resource = compiled.activeSlots['resource'] ?? input.currentResource;
  return {
    decoratedPrompt,
    displayPrompt: candidate.trim() || basePrompt,
    ...(resource === undefined ? {} : { resource }),
  };
}

export interface ComposerSuggestionKeyResult {
  readonly nextIndex?: number | undefined;
  readonly pickedIndex?: number | undefined;
  readonly dismiss?: boolean | undefined;
}

/** 解析 Copilot 建议菜单的键盘导航动作（上下移动 / 选中 / 关闭）。 */
export function resolveComposerSuggestionKey(
  event: Pick<KeyboardEvent, 'key'>,
  activeIndex: number,
  total: number,
): ComposerSuggestionKeyResult | null {
  if (total <= 0) return null;
  if (event.key === 'ArrowDown') return { nextIndex: (activeIndex + 1) % total };
  if (event.key === 'ArrowUp') return { nextIndex: (activeIndex - 1 + total) % total };
  if (event.key === 'Tab' || event.key === 'Enter') {
    return { pickedIndex: Math.min(Math.max(activeIndex, 0), total - 1) };
  }
  if (event.key === 'Escape') return { dismiss: true };
  return null;
}

/** 处理输入框 Enter 提交快捷键；返回是否已处理（阻止默认行为）。 */
export function handleComposerSubmitShortcut(
  event: KeyboardEvent,
  mode: AIShortcutSubmitMode | undefined,
  submit: () => void,
): boolean {
  const action = resolveComposerSubmitKeyAction(event, mode);
  if (action === 'native') return false;
  event.preventDefault();
  if (action === 'submit') submit();
  return true;
}

/** 导出会话为 Markdown / JSON 并触发浏览器下载。 */
export function exportCopilotSessionDocument(
  session: CopilotConversationSession,
  format: 'markdown' | 'json',
): void {
  const content = exportCopilotSession(session, format);
  downloadTextDocument(
    `${session.id}.${format === 'json' ? 'json' : 'md'}`,
    content,
    format === 'json' ? 'application/json' : 'text/markdown',
  );
}

/** 根据当前资源推导 Copilot 默认建议提示词。 */
export function resolveDefaultCopilotSuggestions(resource: string | undefined): readonly string[] {
  return resource
    ? [
        `Summarize anomalies in ${resource}`,
        `Suggest filters for high-priority ${resource}`,
        `Draft an operational dashboard for ${resource}`,
      ]
    : ['Summarize workspace health & key risks', 'Highlight top bottlenecks across resources'];
}

/** 观察列表行高度变化，用于虚拟滚动窗口缓存。 */
export function observeTurnRowHeight(
  node: HTMLElement,
  onHeightChange: () => void,
): { destroy(): void } {
  onHeightChange();
  const observer = typeof globalThis.ResizeObserver !== 'undefined'
    ? new globalThis.ResizeObserver(() => onHeightChange())
    : null;
  observer?.observe(node);
  return { destroy() { observer?.disconnect(); } };
}
