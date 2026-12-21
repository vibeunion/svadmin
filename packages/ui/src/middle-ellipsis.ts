/**
 * 零回流（Zero-Reflow）后缀保留中间省略纯函数（Unicode 码点安全，不撕裂代理对、Emoji 或文件扩展名）。
 */

export interface MiddleEllipsisFormatResult {
  truncated: boolean;
  display: string;
  head: string;
  tail: string;
}

/**
 * 将字符串拆分为前段与精确保留的末尾 `suffixCount` 个码点（供 CSS 双段零回流省略或静态字符预算裁剪复用）。
 */
export function splitPreservedSuffix(
  text: string,
  suffixCount: number,
): { head: string; tail: string } {
  const safeSuffix = Number.isFinite(suffixCount) ? Math.max(0, Math.floor(suffixCount)) : 0;
  if (!text || safeSuffix <= 0) {
    return { head: text, tail: '' };
  }
  const codePoints = Array.from(text);
  if (codePoints.length <= safeSuffix) {
    return { head: '', tail: text };
  }
  const splitIdx = codePoints.length - safeSuffix;
  return {
    head: codePoints.slice(0, splitIdx).join(''),
    tail: codePoints.slice(splitIdx).join(''),
  };
}

/**
 * 按确定性字符预算 `maxChars` 与保留后缀长度 `suffixCount` 生成中间省略文本（零 DOM 二分重排）。
 */
export function formatMiddleEllipsis(
  text: string,
  maxChars: number,
  suffixCount: number,
  ellipsisSymbol = '…',
): MiddleEllipsisFormatResult {
  const codePoints = Array.from(text);
  const safeSuffix = Number.isFinite(suffixCount) ? Math.max(0, Math.floor(suffixCount)) : 0;
  const safeMax = Number.isFinite(maxChars) ? Math.max(1, Math.floor(maxChars)) : codePoints.length;

  if (codePoints.length <= safeMax) {
    const { head, tail } = splitPreservedSuffix(text, safeSuffix);
    return {
      truncated: false,
      display: text,
      head,
      tail,
    };
  }

  const symbolPoints = Array.from(ellipsisSymbol).length;
  if (safeSuffix <= 0) {
    const headLen = Math.max(1, safeMax - symbolPoints);
    const head = codePoints.slice(0, headLen).join('');
    return {
      truncated: true,
      display: `${head}${ellipsisSymbol}`,
      head,
      tail: '',
    };
  }

  if (safeSuffix + symbolPoints >= safeMax) {
    const tail = codePoints.slice(-Math.min(codePoints.length, safeSuffix)).join('');
    const head = codePoints[0] ?? '';
    return {
      truncated: true,
      display: head && tail.length < codePoints.length ? `${head}${ellipsisSymbol}${tail}` : tail,
      head,
      tail,
    };
  }

  const headBudget = Math.max(1, safeMax - safeSuffix - symbolPoints);
  const head = codePoints.slice(0, headBudget).join('');
  const tail = codePoints.slice(-safeSuffix).join('');
  return {
    truncated: true,
    display: `${head}${ellipsisSymbol}${tail}`,
    head,
    tail,
  };
}
