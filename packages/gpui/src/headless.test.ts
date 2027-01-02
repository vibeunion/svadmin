import { describe, expect, it, vi } from 'vitest';
import type { FieldDefinition } from '@svadmin/core';
import { Type } from 'typebox';
import { defineResource } from '@svadmin/core/kernel';
import {
  buildGpuiLaunchArgs,
  buildSearchFilters,
  coerceGpuiFieldInput,
  deriveGpuiPalette,
  evaluateGpuiVisibility,
  formatGpuiCellValue,
  paletteToCssVarsRecord,
  paletteToInlineStyle,
  readGpuiInputValue,
  resolveFormFields,
  resolveGpuixRuntime,
  resolveGpuiJsonPointer,
  resolveListFields,
  validateGpuiFormDraft,
  type GpuixRuntimeAdapter,
} from './headless.js';
import {
  createMemoryGpuiSink,
  dumpSinkText,
  findSinkNodesByProp,
  findSinkNodesByTag,
  serializeSinkTree,
} from './testing.js';

describe('createMemoryGpuiSink', () => {
  it('applies batched GPUI mutations, reorders nodes, and destroys subtrees recursively', () => {
    const sink = createMemoryGpuiSink({ width: 960, height: 640 });
    expect(sink.getWindowSize()).toEqual({ width: 960, height: 640 });
    expect(sink.getWindowInsets()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(sink.tick()).toBe(true);

    sink.applyBatch(
      JSON.stringify([
        ['setKeyboardFocusDim', true],
        ['createElement', 1, 'div'],
        ['setRoot', 1],
        ['setCustomProp', 1, 'data-svadmin-component', 'GpuiAdminApp'],
        ['setStyle', 1, { display: 'flex', backgroundColor: '#F7F8FA' }],
        ['createElement', 2, 'text'],
        ['setText', 2, 'Users'],
        ['setEventListener', 2, 'click', true],
        ['createElement', 3, 'text'],
        ['setText', 3, 'Orders'],
        ['appendChild', 1, 2],
        ['insertBefore', 1, 3, 2],
        ['createElement', 4, 'div'],
        ['createElement', 5, 'text'],
        ['setText', 5, 'Temp Child'],
        ['appendChild', 4, 5],
        ['appendChild', 1, 4],
      ]),
    );

    expect(sink.rootId).toBe(1);
    expect(sink.keyboardFocusDim).toBe(true);
    expect(sink.batchCount).toBe(1);
    expect(sink.appliedMutations).toBe(17);
    expect(dumpSinkText(sink)).toEqual(['Orders', 'Users', 'Temp Child']);
    expect(findSinkNodesByProp(sink, 'data-svadmin-component', 'GpuiAdminApp').map((n) => n.id)).toEqual([1]);
    expect(findSinkNodesByTag(sink, 'text').map((n) => n.id)).toEqual([3, 2, 5]);

    sink.focusElement(2);
    expect(sink.getFocusedElementId()).toBe(2);
    sink.setWindowTitle('SVAdmin GPUI');
    expect(sink.windowTitle).toBe('SVAdmin GPUI');

    const tree = serializeSinkTree(sink);
    expect(tree?.children.map((node) => node.id)).toEqual([3, 2, 4]);
    expect(tree?.children[1]?.listeners).toEqual(['click']);

    const destroyed = sink.applyBatch(JSON.stringify([['destroyElement', 4]]));
    expect(destroyed.sort((a, b) => a - b)).toEqual([4, 5]);
    expect(dumpSinkText(sink)).toEqual(['Orders', 'Users']);

    sink.applyBatch(JSON.stringify([
      ['setEventListener', 2, 'click', false],
      ['setCustomProp', 1, '__proto__', { polluted: true }],
      ['setCustomProp', 1, 'constructor', 'bad'],
    ]));
    expect(Object.prototype.hasOwnProperty.call(sink.nodes.get(1)?.customProps ?? {}, 'constructor')).toBe(false);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    expect(serializeSinkTree(sink)?.children[1]?.listeners).toEqual([]);

    sink.close();
    expect(sink.tick()).toBe(false);
    expect(sink.applyBatch(JSON.stringify([['createElement', 99, 'div']]))).toEqual([]);
    expect(sink.nodes.has(99)).toBe(false);
  });

  it('rejects non-array mutation batches', () => {
    const sink = createMemoryGpuiSink();
    expect(() => sink.applyBatch('{"op":"invalid"}')).toThrow('GPUI mutation batch must be a JSON array');
  });

  it('prevents ancestor cycles and cleans old children when overwriting an element id', () => {
    const sink = createMemoryGpuiSink();
    sink.applyBatch(
      JSON.stringify([
        ['createElement', 1, 'div'],
        ['setRoot', 1],
        ['createElement', 2, 'div'],
        ['createElement', 3, 'text'],
        ['setText', 3, 'Old leaf'],
        ['appendChild', 1, 2],
        ['appendChild', 2, 3],
        // Attempt illegal cycle: move root (1) under descendant (3).
        ['appendChild', 3, 1],
      ]),
    );
    expect(sink.nodes.get(1)?.parentId).toBeNull();
    expect(dumpSinkText(sink)).toEqual(['Old leaf']);

    // Overwrite node 2 and ensure old child 3 is purged.
    sink.applyBatch(JSON.stringify([['createElement', 2, 'div']]));
    expect(sink.nodes.has(3)).toBe(false);
    expect(sink.nodes.get(1)?.children).toEqual([]);
  });
});

describe('theme tokens and converters', () => {
  it('generates light and dark semantic palettes with accent presets', () => {
    const light = deriveGpuiPalette('light', 'indigo');
    const dark = deriveGpuiPalette('dark', 'indigo');
    expect(light['sv-gpui-bg']).toBe('#F7F8FA');
    expect(dark['sv-gpui-bg']).toBe('#0B0D12');
    expect(light['sv-gpui-accent']).toBe('#4F46E5');
    expect(dark['sv-gpui-accent']).toBe('#6366F1');

    const cssVars = paletteToCssVarsRecord(light);
    expect(cssVars['sv-gpui-bg']).toBe('#F7F8FA');
    expect(Object.keys(cssVars).every((k) => !k.startsWith('--'))).toBe(true);

    const inline = paletteToInlineStyle(light);
    expect(inline).toContain('--sv-gpui-bg: #F7F8FA');
    expect(inline).toContain('--sv-gpui-accent: #4F46E5');
  });
});

describe('field coercion, formatting, and validation', () => {
  const fields: FieldDefinition[] = [
    { key: 'name', label: 'Name', type: 'text', required: true },
    { key: 'amount', label: 'Amount', type: 'currency', min: 10, max: 1000 },
    { key: 'active', label: 'Active', type: 'boolean' },
    { key: 'tags', label: 'Tags', type: 'tags' },
    { key: 'meta', label: 'Meta', type: 'json' },
    {
      key: 'role',
      label: 'Role',
      type: 'select',
      options: [
        { label: 'Administrator', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
    },
  ];

  it('formats booleans, options, currency, arrays, and empty values cleanly', () => {
    expect(formatGpuiCellValue(true)).toBe('Yes');
    expect(formatGpuiCellValue(false)).toBe('No');
    expect(formatGpuiCellValue(null)).toBe('—');
    expect(formatGpuiCellValue('admin', fields[5])).toBe('Administrator');
    expect(formatGpuiCellValue(['a', 'b'], fields[3])).toBe('a, b');
    expect(formatGpuiCellValue(120, fields[1])).toContain('120');
  });

  it('coerces numbers, booleans, tags, and JSON inputs with explicit errors', () => {
    expect(coerceGpuiFieldInput('42.5', fields[1] as FieldDefinition)).toEqual({ ok: true, value: 42.5 });
    expect(coerceGpuiFieldInput('', fields[1] as FieldDefinition, 'create')).toEqual({ ok: true, value: undefined });
    expect(coerceGpuiFieldInput('', fields[1] as FieldDefinition, 'edit')).toEqual({ ok: true, value: null });
    expect(
      coerceGpuiFieldInput('', { key: 'qty', label: 'Qty', type: 'number', required: true }, 'edit'),
    ).toEqual({ ok: true, value: undefined });
    expect(coerceGpuiFieldInput('abc', fields[1] as FieldDefinition)).toEqual({
      ok: false,
      error: 'Amount must be a valid number',
    });
    expect(coerceGpuiFieldInput('true', fields[2] as FieldDefinition)).toEqual({ ok: true, value: true });
    expect(coerceGpuiFieldInput('alpha, beta , ', fields[3] as FieldDefinition)).toEqual({
      ok: true,
      value: ['alpha', 'beta'],
    });
    expect(coerceGpuiFieldInput('{"ok":true}', fields[4] as FieldDefinition)).toEqual({
      ok: true,
      value: { ok: true },
    });
    expect(coerceGpuiFieldInput('{broken', fields[4] as FieldDefinition)).toEqual({
      ok: false,
      error: 'Meta must be valid JSON',
    });
  });

  it('validates required and numeric range rules', () => {
    const errors = validateGpuiFormDraft(fields, { name: '  ', amount: 5 });
    expect(errors['name']).toBe('Name is required');
    expect(errors['amount']).toBe('Amount must be at least 10');

    const overMax = validateGpuiFormDraft(fields, { name: 'Valid', amount: 5000 });
    expect(overMax['amount']).toBe('Amount must be at most 1000');
  });

  it('excludes non-searchable field types from search filters', () => {
    const nonTextFields: FieldDefinition[] = [
      { key: 'amount', label: 'Amount', type: 'number' },
      { key: 'secret', label: 'Secret', type: 'password' },
      { key: 'active', label: 'Active', type: 'boolean' },
      { key: 'range', label: 'Range', type: 'daterange' },
    ];
    expect(buildSearchFilters(nonTextFields, 'foo')).toEqual([]);
    expect(buildSearchFilters([...nonTextFields, { key: 'title', label: 'Title', type: 'text' }], 'foo')).toEqual([
      { field: 'title', operator: 'contains', value: 'foo' },
    ]);
  });

  it('derives list and form fields from ResourceContract via inspectContractFields', () => {
    const contract = defineResource('invoices', {
      record: Type.Object({
        id: Type.String(),
        customer: Type.String(),
        total: Type.Number({ minimum: 0, maximum: 999 }),
        paid: Type.Boolean(),
      }),
      create: Type.Object({
        customer: Type.String(),
        total: Type.Number(),
        paid: Type.Optional(Type.Boolean()),
      }),
    });
    const resource = {
      name: 'invoices',
      label: 'Invoices',
      fields: [],
      contract,
    };
    const listFields = resolveListFields(resource);
    expect(listFields.map((f) => f.key)).toEqual(['id', 'customer', 'total', 'paid']);
    expect(listFields.find((f) => f.key === 'customer')?.type).toBe('text');
    expect(listFields.find((f) => f.key === 'total')?.type).toBe('number');
    expect(listFields.find((f) => f.key === 'paid')?.type).toBe('boolean');

    const createFields = resolveFormFields(resource, 'create');
    expect(createFields.map((f) => f.key)).toEqual(['customer', 'total', 'paid']);
    expect(createFields.find((f) => f.key === 'customer')?.required).toBe(true);
    expect(createFields.find((f) => f.key === 'paid')?.required).toBe(false);
  });
});

describe('runtime bridge and launch args', () => {
  it('reads input value from GPUI event.value before DOM event.target.value', () => {
    expect(readGpuiInputValue({ value: 'gpui-text', target: { value: 'dom-text' } })).toBe('gpui-text');
    expect(readGpuiInputValue({ target: { value: 'dom-text' } })).toBe('dom-text');
    expect(readGpuiInputValue(null)).toBe('');
  });

  it('builds exact custom-renderer CLI arguments for Bun and Node across modes', () => {
    expect(buildGpuiLaunchArgs({ entry: 'main.ts', runtime: 'bun', extraArgs: ['--watch'] })).toEqual({
      command: 'bun',
      args: [
        '--conditions',
        'svelte-custom-renderer',
        '--conditions',
        'custom-renderer',
        '--conditions',
        'development',
        '--preload',
        'gpuix-svelte/plugin',
        'main.ts',
        '--watch',
      ],
    });

    expect(buildGpuiLaunchArgs({ entry: 'app.ts', runtime: 'node', mode: 'production' })).toEqual({
      command: 'node',
      args: [
        '--conditions',
        'svelte-custom-renderer',
        '--conditions',
        'custom-renderer',
        '--import',
        'gpuix-svelte/register',
        'app.ts',
      ],
    });
  });

  it('prefers injected GpuixRuntimeAdapter and falls back safely otherwise', async () => {
    const injected: GpuixRuntimeAdapter = {
      isGpuix: true,
      setCssVars: vi.fn(),
      setWindowTitle: vi.fn(),
      onWindowKey: vi.fn(() => () => undefined),
      render: vi.fn(() => ({ mounted: true })),
      renderHot: vi.fn(async () => undefined),
    };
    const resolved = await resolveGpuixRuntime(injected);
    expect(resolved).toBe(injected);
    expect(resolved.isGpuix).toBe(true);

    const fallback = await resolveGpuixRuntime(null);
    expect(fallback.isGpuix).toBe(false);
    expect(() => fallback.render({})).toThrow('optional "gpuix-svelte" peer dependency');
  });
});

describe('surface IR helpers', () => {
  it('evaluates visibility conditions safely and blocks prototype traversal in JSON pointers', () => {
    expect(evaluateGpuiVisibility({ param: 'role', operator: 'in', value: ['admin', 'ops'] }, { role: 'admin' })).toBe(true);
    expect(evaluateGpuiVisibility({ param: 'score', operator: 'gte', value: 10 }, { score: 8 })).toBe(false);
    expect(evaluateGpuiVisibility({ param: 'enabled', operator: 'truthy' }, { enabled: true })).toBe(true);
    expect(evaluateGpuiVisibility({ param: 'enabled', operator: 'falsy' }, { enabled: false })).toBe(true);

    const payload = { data: [{ name: 'Alpha' }], total: 1 };
    expect(resolveGpuiJsonPointer(payload, '/data/0/name')).toBe('Alpha');
    expect(resolveGpuiJsonPointer(payload, '/__proto__/polluted')).toBeUndefined();
    expect(resolveGpuiJsonPointer(payload, '/constructor')).toBeUndefined();
  });
});
