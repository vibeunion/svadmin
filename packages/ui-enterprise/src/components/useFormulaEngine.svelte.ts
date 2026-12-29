// 基于 acorn ESTree 与空原型安全作用域的零 eval() 数学与函数公式计算引擎
import { evaluateSafeFormulaAst } from './safe-formula-ast.js';

export type FormulaScope = Record<string, unknown>;

export function evaluateFormula(formula: string, scope: FormulaScope = {}): number | null {
  const clean = formula.trim();
  if (!clean) return null;

  try {
    const value = evaluateSafeFormulaAst(clean, {
      scope,
      spreadsheetMode: false,
      maxDepth: 64,
    });
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function useFormulaEngine(
  formula: () => string,
  scope: () => FormulaScope,
  options: { precision?: number; defaultValue?: number } = {},
) {
  const result = $derived.by(() => {
    const raw = evaluateFormula(formula(), scope());
    if (raw === null) return options.defaultValue ?? null;
    if (options.precision !== undefined && Number.isFinite(options.precision)) {
      const factor = 10 ** options.precision;
      return Math.round(raw * factor) / factor;
    }
    return raw;
  });

  return {
    get value() {
      return result;
    },
    evaluate: (customFormula?: string, customScope?: FormulaScope) => {
      return evaluateFormula(customFormula ?? formula(), customScope ?? scope());
    },
  };
}
