import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SPREADSHEET_LIMITS,
  evaluateSheetCells,
  resolveSpreadsheetLimits,
  type SheetData,
} from './spreadsheet-engine.js';
import { evaluateFormula } from './useFormulaEngine.svelte.js';

function evalSingleCell(formula: string, extraCells: Record<string, string> = {}, rows = 2, cols = 3): number | string {
  const sheet: SheetData = {
    id: 's',
    name: 'Report',
    rows,
    cols,
    cells: { ...extraCells, B1: formula },
  };
  const evaluated = evaluateSheetCells({
    cells: sheet.cells,
    sheets: [sheet],
    currentSheet: sheet,
    limits: DEFAULT_SPREADSHEET_LIMITS,
  });
  return evaluated.get('B1') ?? '';
}

describe('Unified Acorn Safe Formula & Spreadsheet Engine', () => {
  it('fixes right-associative exponentiation precedence, scientific notation, division by zero, prototype traversal, and trailing operators in evaluateFormula', () => {
    // 2 * (3 ^ 2) = 18 (not (2 * 3) ^ 2 = 36), and 2 ^ (3 ^ 2) = 512 (not (2 ^ 3) ^ 2 = 64)
    expect(evaluateFormula('2 * 3 ^ 2')).toBe(18);
    expect(evaluateFormula('2 ^ 3 ^ 2')).toBe(512);
    expect(evaluateFormula('2 ** 3 ** 2')).toBe(512);
    expect(evaluateFormula('2 ^ -3')).toBe(0.125);

    // Scientific notation
    expect(evaluateFormula('1e-5')).toBe(0.00001);
    expect(evaluateFormula('2.5e3 + 1e-2')).toBeCloseTo(2500.01, 6);

    // Division by zero and invalid/comparison/trailing operators fail closed to null
    expect(evaluateFormula('100 / 0')).toBeNull();
    expect(evaluateFormula('100 % 0')).toBeNull();
    expect(evaluateFormula('10 == 999')).toBeNull();
    expect(evaluateFormula('10 === 10')).toBeNull();
    expect(evaluateFormula('10 20')).toBeNull();
    expect(evaluateFormula('10 +')).toBeNull();

    // Strict null-prototype + Object.hasOwn scope traversal
    expect(evaluateFormula('constructor', { a: 1 })).toBeNull();
    expect(evaluateFormula('__proto__', { a: 1 })).toBeNull();
    expect(evaluateFormula('user.constructor', { user: { score: 9 } })).toBeNull();
    expect(evaluateFormula('user.toString', { user: { score: 9 } })).toBe(0);
    expect(evaluateFormula('user.score * 2', { user: { score: 9 } })).toBe(18);

    // Built-in functions
    expect(evaluateFormula('ROUND(10 / 3, 2)')).toBe(3.33);
    expect(evaluateFormula('SUM(10, 20, 30)')).toBe(60);
    expect(evaluateFormula('AVG(10, 20, 30)')).toBe(20);
    expect(evaluateFormula('MIN(10, -4, 30)')).toBe(-4);
    expect(evaluateFormula('MAX(10, -4, 30)')).toBe(30);
    expect(evaluateFormula('IF(1, 100, 200)')).toBe(100);
    expect(evaluateFormula('IF(0, 100, 200)')).toBe(200);
  });

  it('unifies spreadsheet-engine.ts onto the same acorn formula engine with consistent precedence, scientific notation, ranges, cycles, and budgets', () => {
    expect(evalSingleCell('=2 * 3 ^ 2')).toBe(18);
    expect(evalSingleCell('=2 ^ 3 ^ 2')).toBe(512);
    expect(evalSingleCell('=1e-5 * 1e5')).toBe(1);

    // Safety limits, malformed refs, and cycle detection
    expect(evalSingleCell('=SUM(A1:A9999999999999999999999999999999)')).toBe('#LIMIT!');
    expect(evalSingleCell('=SUM(A1:ZZZZZZZZZZZZZZZZZZZZ1)')).toBe('#LIMIT!');
    expect(evalSingleCell('=SUM(A1:A10001)')).toBe('#LIMIT!');
    expect(evalSingleCell(`=${'('.repeat(40)}1${')'.repeat(40)}`)).toBe('#LIMIT!');
    expect(evalSingleCell(`=${'-'.repeat(40)}1`)).toBe('#LIMIT!');
    expect(evalSingleCell(`=${'1+'.repeat(600)}1`)).toBe('#LIMIT!');
    expect(evalSingleCell('=SUM(A0:A1)')).toBe('#VALUE!');
    expect(evalSingleCell('=A3')).toBe('#VALUE!');
    expect(evalSingleCell('=1 2')).toBe('#VALUE!');
    expect(evalSingleCell('=1/0')).toBe('#VALUE!');
    expect(evalSingleCell('=globalThis.alert(1)')).toBe('#VALUE!');
    expect(evalSingleCell('=B1')).toBe('#CYCLE!');

    for (const bad of ['=$$A1', '=A$$1', '=$A$0', '=A1$', '=$SUM(A1:A1)']) {
      expect(evalSingleCell(bad, { A1: '2' }, 1, 2)).toBe('#VALUE!');
    }

    // Cross-sheet references, absolute refs, and shared step budget
    const sheet1: SheetData = {
      id: 'sheet1',
      name: 'Sheet 1',
      rows: 2,
      cols: 3,
      cells: {
        A1: "=Other!A1+'Second Sheet'!$B$1",
        A2: '=SUM(Other!$a$1:Other!b$1)',
      },
    };
    const sheet2: SheetData = {
      id: 'other',
      name: 'Second Sheet',
      rows: 2,
      cols: 3,
      cells: { A1: '5', B1: '7' },
    };
    const crossRes = evaluateSheetCells({
      cells: sheet1.cells,
      sheets: [sheet1, sheet2],
      currentSheet: sheet1,
      limits: DEFAULT_SPREADSHEET_LIMITS,
    });
    expect(crossRes.get('A1')).toBe(12);
    expect(crossRes.get('A2')).toBe(12);

    const budgetSheet: SheetData = {
      id: 'b',
      name: 'Budget',
      rows: 1,
      cols: 3,
      cells: { A1: '=1+1', B1: '=2+2', C1: '=3+3' },
    };
    const budgetRes = evaluateSheetCells({
      cells: budgetSheet.cells,
      sheets: [budgetSheet],
      currentSheet: budgetSheet,
      limits: resolveSpreadsheetLimits({ maxFormulaSteps: 10 }),
    });
    expect(budgetRes.get('A1')).toBe(2);
    expect(budgetRes.get('B1')).toBe('#LIMIT!');
    expect(budgetRes.get('C1')).toBe('#LIMIT!');
  });
});
