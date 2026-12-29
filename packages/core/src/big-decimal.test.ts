import { describe, expect, it } from 'bun:test';
import {
  addBigDecimal,
  clampBigDecimal,
  compareBigDecimal,
  parseBigDecimal,
  scaleBigDecimalBy100,
  stepBigDecimal,
} from './big-decimal';

describe('@svadmin/core/big-decimal arbitrary-precision financial & Snowflake decimal arithmetic', () => {
  it('steps and compares 64-bit/128-bit integers above Number.MAX_SAFE_INTEGER without IEEE-754 rounding loss', () => {
    // Number(9007199254740993) === 9007199254740992 in IEEE-754, whereas BigDecimal stays exact
    expect(stepBigDecimal('9007199254740993', '1', 1)).toBe('9007199254740994');
    expect(stepBigDecimal('9007199254740993', '1', -1)).toBe('9007199254740992');
    expect(compareBigDecimal('9007199254740993', '9007199254740992')).toBe(1);
    expect(compareBigDecimal('99999999999999999999999999999.01', '99999999999999999999999999999.02')).toBe(-1);
  });

  it('eliminates IEEE-754 floating-point drift on 0.1 + 0.2 and 18-decimal-place rates', () => {
    expect(addBigDecimal('0.1', '0.2')).toBe('0.3');
    expect(
      addBigDecimal('123456789012345678.000000000000000001', '0.000000000000000002'),
    ).toBe('123456789012345678.000000000000000003');
    expect(
      stepBigDecimal('10000000000000000.125', '0.005', 1, { precision: 4 }),
    ).toBe('10000000000000000.1300');
  });

  it('clamps against arbitrary-precision string bounds, crosses zero cleanly, and scales percentages losslessly', () => {
    expect(
      clampBigDecimal('9007199254740999', '9007199254740990', '9007199254740995'),
    ).toBe('9007199254740995');
    expect(stepBigDecimal('0.05', '0.10', -1)).toBe('-0.05');
    expect(stepBigDecimal('-0.05', '0.05', 1)).toBe('0');
    expect(scaleBigDecimalBy100('0.123456789012345678', 'mul100')).toBe('12.3456789012345678');
    expect(scaleBigDecimalBy100('12.3456789012345678', 'div100')).toBe('0.123456789012345678');
    expect(parseBigDecimal('not-a-number')).toBeNull();
  });

  it('parses scientific notation accurately and rejects out-of-bounds exponents safely', () => {
    expect(addBigDecimal('1e-7', '2.5e-7')).toBe('0.00000035');
    expect(addBigDecimal(1e-7, '9e-7')).toBe('0.000001');
    expect(compareBigDecimal('1.5E+4', '15000')).toBe(0);
    expect(parseBigDecimal('1e999')).toBeNull();
    expect(parseBigDecimal('1e-999')).toBeNull();
  });
});
