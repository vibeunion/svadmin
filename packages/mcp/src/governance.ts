/**
 * @svadmin/mcp/governance
 *
 * Pure, filesystem-free rule engine for the SVAdmin Vibe Coding governance
 * checks. The MCP tool and `scripts/check-vibe-governance.ts` both delegate to
 * this module so agents and CI enforce exactly the same rules.
 */

export type GovernanceRuleId =
  | 'no-unmanaged-fetch'
  | 'escape-hatch-discipline'
  | 'agent-control-semantics';

export interface GovernanceSource {
  /** Path used in reports and error messages */
  path: string;
  /** Full source text of the file */
  content: string;
}

export interface GovernanceViolation {
  file: string;
  line: number;
  rule: GovernanceRuleId;
  message: string;
  remediation: string;
}

export interface VibeGovernanceReport {
  passed: boolean;
  totalFilesScanned: number;
  rulesChecked: GovernanceRuleId[];
  violations: GovernanceViolation[];
  summary: string;
}

export interface VibeGovernanceOptions {
  /**
   * Strict mode: a `@vibe-escape` annotation only suppresses a violation when it
   * carries a non-empty reason. Non-strict mode honours any annotation but still
   * reports annotations that are missing a reason.
   */
  strict?: boolean;
  /**
   * Opt-in agent operability scan verifying interactive elements expose semantic
   * button/role/label metadata so browser agents do not hit unlabeled div clicks.
   */
  checkAgentSemantics?: boolean;
}

const ESCAPE_MARKER = /@vibe-escape\b/u;
const ESCAPE_REASON_CAPTURE = /@vibe-escape\s*:\s*(.*)$/u;
const NETWORK_CALL = [/(?:^|[^.\w])fetch\s*\(/u, /(?:^|[^.\w])axios\s*[.(]/u];
const NON_SEMANTIC_CLICK_TAG = /<(?:div|span)\b[^>]*\bon:?click\s*=/u;
const SEMANTIC_INTERACTIVE_ATTR = /\b(?:role\s*=\s*['"](?:button|link|menuitem|tab|option|switch|checkbox)['"]|tabindex\s*=)/u;

interface CommentScanState {
  mode: 'code' | 'block' | 'html';
}

function splitLineCodeAndComments(
  line: string,
  state: CommentScanState,
): { code: string; comments: string[] } {
  if (state.mode === 'code' && /^\s*\*(?:\s|\/|$)/u.test(line)) {
    return { code: '', comments: [line.replace(/^\s*\*\/?/u, '')] };
  }

  const codeChars: string[] = [];
  const comments: string[] = [];
  let currentComment = '';
  let quote: "'" | '"' | '`' | null = null;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line.charAt(i);
    if (state.mode === 'block') {
      if (ch === '*' && line[i + 1] === '/') {
        comments.push(currentComment);
        currentComment = '';
        state.mode = 'code';
        codeChars.push(' ');
        i += 1;
      } else {
        currentComment += ch;
      }
      continue;
    }

    if (state.mode === 'html') {
      if (line.startsWith('-->', i)) {
        comments.push(currentComment);
        currentComment = '';
        state.mode = 'code';
        codeChars.push(' ');
        i += 2;
      } else {
        currentComment += ch;
      }
      continue;
    }

    if (quote !== null) {
      codeChars.push(ch);
      if (ch === '\\' && i + 1 < line.length) {
        codeChars.push(line.charAt(i + 1));
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      codeChars.push(ch);
    } else if (ch === '/' && line[i + 1] === '/') {
      comments.push(line.slice(i + 2));
      break;
    } else if (ch === '/' && line[i + 1] === '*') {
      state.mode = 'block';
      i += 1;
    } else if (line.startsWith('<!--', i)) {
      state.mode = 'html';
      i += 3;
    } else {
      codeChars.push(ch);
    }
  }

  if (state.mode !== 'code' && currentComment.length > 0) {
    comments.push(currentComment);
  }

  return { code: codeChars.join(''), comments };
}

function hasNonEmptyEscapeReason(comment: string): boolean {
  const match = ESCAPE_REASON_CAPTURE.exec(comment);
  if (!match) return false;
  const cleaned = (match[1] ?? '').replace(/(?:-->|\*\/)\s*$/u, '').trim();
  return cleaned.length > 0;
}

/**
 * Scans in-memory sources for architectural violations.
 *
 * Rules:
 * 1. `no-unmanaged-fetch` — view code must not call `fetch()` / `axios` directly
 *    unless the specific statement (inline or immediately preceding comment block)
 *    carries `// @vibe-escape: <reason>`. File-header architectural annotations
 *    never suppress unrelated lines later in the file.
 * 2. `escape-hatch-discipline` — every `@vibe-escape` marker must carry a reason.
 * 3. `agent-control-semantics` (opt-in) — clickable `<div>`/`<span>` elements in
 *    Svelte views must declare an explicit interactive `role` or become `<button>`.
 */
export function scanVibeGovernance(
  sources: GovernanceSource[],
  options: VibeGovernanceOptions = {},
): VibeGovernanceReport {
  const strict = options.strict ?? false;
  const checkAgentSemantics = options.checkAgentSemantics ?? false;
  const violations: GovernanceViolation[] = [];

  for (const source of sources) {
    const lines = source.content.split(/\r?\n/u);
    const isSvelteFile = source.path.endsWith('.svelte');
    const scanState: CommentScanState = { mode: 'code' };
    let pendingLineSuppression = false;

    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      const trimmed = line.trim();

      if (trimmed === '' && scanState.mode === 'code') {
        pendingLineSuppression = false;
        return;
      }

      const { code, comments } = splitLineCodeAndComments(line, scanState);
      const codeTrimmed = code.trim();

      let lineHasValidEscape = false;
      for (const comment of comments) {
        if (!ESCAPE_MARKER.test(comment)) continue;
        const hasReason = hasNonEmptyEscapeReason(comment);
        if (!hasReason) {
          violations.push({
            file: source.path,
            line: lineNumber,
            rule: 'escape-hatch-discipline',
            message: `Escape hatch annotation is missing a reason: "${trimmed}"`,
            remediation: 'Use "// @vibe-escape: <reason>" on or immediately above the bypassed statement.',
          });
        }
        if (!strict || hasReason) {
          lineHasValidEscape = true;
        }
      }

      if (codeTrimmed === '') {
        if (lineHasValidEscape) {
          pendingLineSuppression = true;
        }
        return;
      }

      const lineSuppressed = pendingLineSuppression || lineHasValidEscape;
      pendingLineSuppression = false;
      if (lineSuppressed) return;

      if (NETWORK_CALL.some((pattern) => pattern.test(code))) {
        violations.push({
          file: source.path,
          line: lineNumber,
          rule: 'no-unmanaged-fetch',
          message: `Direct unmanaged network call detected: "${trimmed}"`,
          remediation:
            'Use DataProvider hooks from @svadmin/core (useList, useOne, useCreate, useUpdate, useCustom) or place "// @vibe-escape: <reason>" directly above this statement.',
        });
      }

      if (
        checkAgentSemantics &&
        isSvelteFile &&
        NON_SEMANTIC_CLICK_TAG.test(code) &&
        !SEMANTIC_INTERACTIVE_ATTR.test(code)
      ) {
        violations.push({
          file: source.path,
          line: lineNumber,
          rule: 'agent-control-semantics',
          message: `Non-semantic clickable container hides action from browser A11y tree: "${trimmed}"`,
          remediation:
            'Replace clickable <div>/<span> with <button type="button"> (or @svadmin/ui Button), or declare role="button", tabindex="0", and keyboard handlers.',
        });
      }
    });
  }

  const rulesChecked: GovernanceRuleId[] = checkAgentSemantics
    ? ['no-unmanaged-fetch', 'escape-hatch-discipline', 'agent-control-semantics']
    : ['no-unmanaged-fetch', 'escape-hatch-discipline'];
  const passed = violations.length === 0;
  return {
    passed,
    totalFilesScanned: sources.length,
    rulesChecked,
    violations,
    summary: passed
      ? `Vibe Governance passed! Scanned ${sources.length} files with zero architectural violations.`
      : `Vibe Governance failed with ${violations.length} violation(s) across ${sources.length} scanned files.`,
  };
}

/** Dedicated helper running full Vibe + Agent operability semantics checks. */
export function scanAgentReadiness(
  sources: GovernanceSource[],
  options: Omit<VibeGovernanceOptions, 'checkAgentSemantics'> = {},
): VibeGovernanceReport {
  return scanVibeGovernance(sources, { ...options, checkAgentSemantics: true });
}
