import { describe, expect, test } from 'bun:test';
import { formatIcuMessage } from './i18n-icu.js';

describe('ICU MessageFormat pure engine', () => {
  test('formats English and Arabic plural categories including exact =0 match and # substitution', () => {
    const enTpl = '{count, plural, =0 {No items} one {# item} other {# items}} selected by {user}';
    expect(formatIcuMessage(enTpl, 'en', { count: 0, user: 'Alice' })).toBe('No items selected by Alice');
    expect(formatIcuMessage(enTpl, 'en', { count: 1, user: 'Alice' })).toBe('1 item selected by Alice');
    expect(formatIcuMessage(enTpl, 'en', { count: 5, user: 'Alice' })).toBe('5 items selected by Alice');

    const arTpl = '{count, plural, zero {لا عناصر} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصراً} other {# عنصر}}';
    expect(formatIcuMessage(arTpl, 'ar-EG', { count: 2 })).toBe('عنصران');
    expect(formatIcuMessage(arTpl, 'ar-EG', { count: 4 })).toBe('٤ عناصر');
  });

  test('formats nested select and plural expressions', () => {
    const nested = '{role, select, admin {Admin assigned {count, plural, =0 {no tasks} one {# task} other {# tasks}}} other {Member assigned {count, plural, one {# task} other {# tasks}}}}';
    expect(formatIcuMessage(nested, 'en', { role: 'admin', count: 0 })).toBe('Admin assigned no tasks');
    expect(formatIcuMessage(nested, 'en', { role: 'user', count: 3 })).toBe('Member assigned 3 tasks');
  });

  test('formats selectordinal, offset:N with {#}, number, date, time, and escaped quotes', () => {
    const ord = '{place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}';
    expect(formatIcuMessage(ord, 'en', { place: 1 })).toBe('1st');
    expect(formatIcuMessage(ord, 'en', { place: 2 })).toBe('2nd');
    expect(formatIcuMessage(ord, 'en', { place: 3 })).toBe('3rd');
    expect(formatIcuMessage(ord, 'en', { place: 4 })).toBe('4th');
    expect(formatIcuMessage(ord, 'en', { place: 11 })).toBe('11th');

    const offsetTpl = '{guests, plural, offset:1 =0 {Nobody} =1 {Just you} one {You and {#} guest} other {You and {#} guests}}';
    expect(formatIcuMessage(offsetTpl, 'en', { guests: 0 })).toBe('Nobody');
    expect(formatIcuMessage(offsetTpl, 'en', { guests: 1 })).toBe('Just you');
    expect(formatIcuMessage(offsetTpl, 'en', { guests: 2 })).toBe('You and 1 guest');
    expect(formatIcuMessage(offsetTpl, 'en', { guests: 5 })).toBe('You and 4 guests');

    expect(formatIcuMessage('{amount, number}', 'en', { amount: 1234.5 })).toBe('1,234.5');
    expect(formatIcuMessage('{ratio, number, percent}', 'en', { ratio: 0.25 })).toBe('25%');

    const sampleDate = new Date('2026-05-15T14:30:00Z');
    const formattedDate = formatIcuMessage('{d, date, short}', 'en-US', { d: sampleDate });
    const formattedTime = formatIcuMessage('{d, time, short}', 'en-US', { d: sampleDate });
    expect(formattedDate.length).toBeGreaterThan(0);
    expect(formattedTime.length).toBeGreaterThan(0);

    expect(formatIcuMessage("It''s '{notVar}' for {name}", 'en', { name: 'Ada' })).toBe("It's {notVar} for Ada");
  });

  test('preserves SVAdmin currency, relativeTime, list styles, locale currency fallback, and missing param placeholders', () => {
    expect(formatIcuMessage('{price, currency, EUR}', 'en-US', { price: 42.5 })).toContain('42.50');
    expect(formatIcuMessage('{price, number, currency/USD}', 'en-US', { price: 19.9 })).toBe('$19.90');
    expect(formatIcuMessage('{price, currency}', 'zh-CN', { price: 88 })).toContain('88.00');
    expect(formatIcuMessage('{delta, relativeTime, day/long/always}', 'en', { delta: -2 })).toBe('2 days ago');
    expect(formatIcuMessage('{members, list, disjunction}', 'en', { members: ['Ada', 'Grace'] })).toBe('Ada or Grace');
    expect(formatIcuMessage('Hello {missingUser}', 'en', {})).toBe('Hello {missingUser}');
    expect(formatIcuMessage('{count, plural, one {# row} other {# rows}}', 'en')).toBe('{count} rows');
  });
});
