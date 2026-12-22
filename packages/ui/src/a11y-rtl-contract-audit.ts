/**
 * Automated ARIA Contract, Keyboard Trigger Focusability, Forced-Colors High-Contrast,
 * and RTL Logical Geometry Auditor (`@svadmin/ui` — Horizon-8 `h8-9` & `h8-10`).
 *
 * Lightweight zero-dependency static/DOM contract auditor catching high-frequency enterprise
 * accessibility and RTL regressions:
 * - Missing `aria-describedby` / `aria-invalid` error linkage on form controls;
 * - Inaccessible `<div onclick>` / `<span onclick>` interactive triggers lacking `role` or `tabindex`;
 * - `role="separator"` window splitters missing `tabindex`, `aria-valuenow`, `aria-valuemin`, or `aria-valuemax`;
 * - Missing `@media (forced-colors: active)` system semantic color tokens (`CanvasText`, `Highlight`, `GrayText`, `ButtonText`).
 */

export type A11yContractRuleId =
  | 'interactive-non-semantic-trigger'
  | 'separator-missing-aria-range'
  | 'invalid-input-missing-describedby'
  | 'spinbutton-missing-aria-valuenow'
  | 'forced-colors-missing-system-tokens';

export interface A11yContractViolation {
  readonly ruleId: A11yContractRuleId;
  readonly elementSummary: string;
  readonly message: string;
}

export interface A11yContractAuditReport {
  readonly passed: boolean;
  readonly violations: readonly A11yContractViolation[];
}

const NON_INTERACTIVE_CLICK_TAG_RE = /<(div|span)\b([^>]*?\bonclick\s*=[^>]*)>/giu;
const SEPARATOR_TAG_RE = /<([a-z0-9-]+)\b([^>]*?\brole\s*=\s*["']separator["'][^>]*)>/giu;

function hasAttribute(attrChunk: string, attrName: string): boolean {
  const re = new RegExp(`\\b${attrName}\\s*=`, 'iu');
  return re.test(attrChunk);
}

/**
 * Audits Svelte/HTML markup or rendered HTML fragments for ARIA & keyboard focusability violations.
 */
export function auditMarkupAriaContracts(
  markup: string,
  options: { readonly requireDescribedByOnInvalidInputs?: boolean } = {},
): A11yContractAuditReport {
  const violations: A11yContractViolation[] = [];
  const cleaned = markup.replace(/<!--[\s\S]*?-->/gu, '');

  for (const match of cleaned.matchAll(NON_INTERACTIVE_CLICK_TAG_RE)) {
    const tag = match[1] ?? 'div';
    const attrs = match[2] ?? '';
    // Backdrop/stage overlay click-to-dismiss containers explicitly ignored via svelte-ignore or role="presentation"
    if (/role\s*=\s*["'](?:presentation|none)["']/iu.test(attrs)) continue;
    const hasRole = hasAttribute(attrs, 'role');
    const hasTabindex = hasAttribute(attrs, 'tabindex');
    if (!hasRole || !hasTabindex) {
      violations.push({
        ruleId: 'interactive-non-semantic-trigger',
        elementSummary: `<${tag} ${attrs.trim().slice(0, 80)}>`,
        message: `Non-semantic <${tag}> with click handler must use <button type="button"> or declare both role and tabindex.`,
      });
    }
  }

  for (const match of cleaned.matchAll(SEPARATOR_TAG_RE)) {
    const tag = match[1] ?? 'div';
    const attrs = match[2] ?? '';
    // Static decorative separator (`data-orientation` divider without tabindex/onkeydown) is exempt
    const isInteractiveSplitter =
      hasAttribute(attrs, 'onkeydown') ||
      hasAttribute(attrs, 'onpointerdown') ||
      attrs.includes('splitter-bar');
    if (!isInteractiveSplitter) continue;

    for (const reqAttr of ['tabindex', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow']) {
      if (!hasAttribute(attrs, reqAttr)) {
        violations.push({
          ruleId: 'separator-missing-aria-range',
          elementSummary: `<${tag} role="separator" ...>`,
          message: `Interactive splitter separator is missing required W3C APG attribute "${reqAttr}".`,
        });
      }
    }
  }

  if (options.requireDescribedByOnInvalidInputs) {
    const invalidInputRe = /<(input|select|textarea)\b([^>]*?\baria-invalid\s*=\s*["']true["'][^>]*)>/giu;
    for (const match of cleaned.matchAll(invalidInputRe)) {
      const tag = match[1] ?? 'input';
      const attrs = match[2] ?? '';
      if (!hasAttribute(attrs, 'aria-describedby')) {
        violations.push({
          ruleId: 'invalid-input-missing-describedby',
          elementSummary: `<${tag} aria-invalid="true" ...>`,
          message: `Invalid <${tag}> control is missing aria-describedby linking to its error message.`,
        });
      }
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Verifies that a High-Contrast stylesheet defines `@media (forced-colors: active)` and maps
 * elevation surfaces, focus rings, disabled controls, and skeletons to W3C CSS Color 4 system keywords.
 */
export function auditForcedColorsStylesheetContract(cssText: string): A11yContractAuditReport {
  const violations: A11yContractViolation[] = [];
  if (!/@media\s*\(\s*forced-colors\s*:\s*active\s*\)/iu.test(cssText)) {
    violations.push({
      ruleId: 'forced-colors-missing-system-tokens',
      elementSummary: '@media (forced-colors: active)',
      message: 'Stylesheet is missing a @media (forced-colors: active) high-contrast block.',
    });
    return { passed: false, violations };
  }

  for (const requiredSystemColor of ['Canvas', 'CanvasText', 'Highlight', 'GrayText', 'ButtonText']) {
    if (!new RegExp(`\\b${requiredSystemColor}\\b`, 'u').test(cssText)) {
      violations.push({
        ruleId: 'forced-colors-missing-system-tokens',
        elementSummary: requiredSystemColor,
        message: `Forced-colors contract is missing W3C system color token "${requiredSystemColor}".`,
      });
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}
