import { describe, expect, it } from 'bun:test';
import { normalizeValueEnum, resolveValueEnumEntry, valueEnumToOptions } from './value-enum';

describe('valueEnum helpers', () => {
  it('normalizes string and object entries and derives options', () => {
    const map = {
      draft: 'Draft',
      running: { text: 'Running', status: 'processing' as const },
      done: { text: 'Done', status: 'success' as const, disabled: true },
    };
    const normalized = normalizeValueEnum(map);
    expect(normalized['draft']).toEqual({ value: 'draft', text: 'Draft', status: 'default' });
    expect(normalized['running']?.status).toBe('processing');
    expect(resolveValueEnumEntry(map, 'done')?.disabled).toBe(true);
    expect(valueEnumToOptions(map)).toEqual([
      { label: 'Draft', value: 'draft' },
      { label: 'Running', value: 'running' },
      { label: 'Done', value: 'done', disabled: true },
    ]);
  });
});
