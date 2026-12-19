/**
 * 富交互 AI 输入触发器（`/` 斜杠指令、`@` 业务资源实体提及）与推理遥测契约。
 */

export interface ChatSlashCommandItem {
  readonly key: string;
  /** 不含前导 `/` 的命令名，例如 `'filter'`、`'export'`。 */
  readonly command: string;
  readonly label: string;
  readonly description?: string;
  /** 选中后替换的提示词模板；未提供时默认插入 `'/<command> '`。 */
  readonly template?: string;
}

export interface ChatMentionEntityItem {
  readonly id: string;
  readonly label: string;
  /** 所属业务资源名称，例如 `'orders'`、`'tenants'`。 */
  readonly resource?: string;
  readonly subtitle?: string;
}

export interface DetectedChatInputTrigger {
  readonly kind: 'slash' | 'mention';
  readonly query: string;
  readonly startIndex: number;
  readonly endIndex: number;
}

export interface ChatUsageTelemetry {
  readonly promptTokens?: number;
  readonly completionTokens?: number;
  readonly totalTokens?: number;
  /** 首字延迟（Time-To-First-Token，毫秒）。 */
  readonly ttftMs?: number;
  /** 整轮耗时（毫秒）。 */
  readonly totalMs?: number;
  readonly model?: string;
}

/**
 * 根据当前输入文本与光标位置识别活跃的 `/` 斜杠指令或 `@` 实体引用触发态。
 */
export function detectChatInputTrigger(
  text: string,
  cursorIndex = text.length,
): DetectedChatInputTrigger | null {
  const safeCursor = Math.max(0, Math.min(text.length, cursorIndex));
  const prefix = text.slice(0, safeCursor);

  // 1. 行首 `/` 斜杠指令（仅匹配当前行首无空白的 `/token`）
  const slashMatch = /(?:^|\n)(\/[A-Za-z0-9_-]*)$/u.exec(prefix);
  if (slashMatch && slashMatch[1] !== undefined) {
    const token = slashMatch[1];
    const startIndex = safeCursor - token.length;
    return {
      kind: 'slash',
      query: token.slice(1).toLowerCase(),
      startIndex,
      endIndex: safeCursor,
    };
  }

  // 2. 空白或句首后的 `@query` 业务实体提及（排除已闭合的 `@[...]` 标签）
  const mentionMatch = /(?:^|\s)(@[^\s@[\]]*)$/u.exec(prefix);
  if (mentionMatch && mentionMatch[1] !== undefined) {
    const token = mentionMatch[1];
    const startIndex = safeCursor - token.length;
    return {
      kind: 'mention',
      query: token.slice(1).toLowerCase(),
      startIndex,
      endIndex: safeCursor,
    };
  }

  return null;
}

export function filterSlashCommands(
  items: readonly ChatSlashCommandItem[],
  query: string,
): ChatSlashCommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(
    (item) =>
      item.command.toLowerCase().includes(q)
      || item.label.toLowerCase().includes(q)
      || (item.description?.toLowerCase().includes(q) ?? false),
  );
}

export function filterMentionEntities(
  items: readonly ChatMentionEntityItem[],
  query: string,
): ChatMentionEntityItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q)
      || item.id.toLowerCase().includes(q)
      || (item.resource?.toLowerCase().includes(q) ?? false)
      || (item.subtitle?.toLowerCase().includes(q) ?? false),
  );
}

export function formatMentionChipToken(item: ChatMentionEntityItem): string {
  const ref = item.resource ? `${item.resource}:${item.id}` : item.id;
  return `@[${ref}|${item.label}] `;
}

export function applyChatTriggerSelection(
  text: string,
  trigger: DetectedChatInputTrigger,
  replacement: string,
): { text: string; cursorIndex: number } {
  const before = text.slice(0, trigger.startIndex);
  const after = text.slice(trigger.endIndex);
  const nextText = `${before}${replacement}${after}`;
  return {
    text: nextText,
    cursorIndex: before.length + replacement.length,
  };
}
