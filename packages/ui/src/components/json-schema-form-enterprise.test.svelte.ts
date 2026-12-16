import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import JsonSchemaForm from './JsonSchemaForm.svelte';
import LiteJsonSchemaForm from '../../../lite/src/components/LiteJsonSchemaForm.svelte';
import { decodeSchemaFormArrayAction, decodeSchemaFormData, decodeSchemaFormSubmission, encodeSchemaFormArrayAction, schemaFormActionName, schemaFormFieldName, type SchemaFormSchema } from '../../../lite/src/schema-form-data';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { svelte2tsx } from 'svelte2tsx';
import ts from 'typescript';
import { prepareSchemaFormValue, assertSchemaFormSchema } from '@svadmin/core/schema-form';
import { readRecursiveSchemaForm } from './enterprise/recursive-schema-form.js';
import { resolveSchemaFormReferences } from './enterprise/schema-form-references.js';
import { Type } from 'typebox';

import { requireValue } from '../../../../scripts/test-assertions';
const schema = {
  properties: {
    role: { enum: [2, '2'], default: 2 },
    quota: { type: 'number', default: 10 },
    profile: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', default: true },
        code: { type: 'string', default: 'A' },
      },
    },
    tags: { type: 'array', items: { type: 'object', properties: {
      name: { type: 'string', default: 'new' },
      rank: { type: 'integer', default: 1 },
    } }, default: [{ name: 'first', rank: 2 }] },
  },
} satisfies SchemaFormSchema;

function optionValue(element: HTMLElement, index: number): string {
  if (!(element instanceof HTMLSelectElement)) throw new Error('Expected enum select');
  return requireValue(element.querySelectorAll('option')[index + 1]).value;
}

describe('JSON Schema forms enterprise value contract', () => {
  it('renders TypeBox schemas and retains their numeric validation', async () => {
    const onsubmit = vi.fn();
    const schema = Type.Object({ amount: Type.Number({ minimum: 1, default: 2 }) });
    const view = render(JsonSchemaForm, { schema, onsubmit });
    const amount = view.getByRole('spinbutton');
    const form = requireValue(view.container.querySelector('form'));
    expect((amount as HTMLInputElement).value).toBe('2');
    await fireEvent.input(amount, { target: { value: '0' } });
    await fireEvent.submit(form);
    expect(onsubmit).not.toHaveBeenCalled();
    await fireEvent.input(amount, { target: { value: '3' } });
    await fireEvent.submit(form);
    expect(onsubmit).toHaveBeenCalledWith({ amount: 3 });
  });

  it('accepts known TypeBox symbol metadata on schema nodes without executing accessors', () => {
    const kind = Symbol.for('TypeBox.Kind');
    const schema = {
      type: 'object',
      [kind]: 'Object',
      properties: { amount: { type: 'number', minimum: 1, [kind]: 'Number' } },
    };
    expect(resolveSchemaFormReferences(schema).issues).toEqual([]);
    expect(Reflect.ownKeys(schema)).toContain(kind);
    const getter = vi.fn(() => 'Object');
    Object.defineProperty(schema, kind, { get: getter });
    expect(resolveSchemaFormReferences(schema).issues).toContainEqual({ path: '', code: 'invalid-schema' });
    expect(getter).not.toHaveBeenCalled();
  });

  it('rejects unknown schema symbols and known symbols embedded in default data', () => {
    const symbolDefault = [1];
    Object.defineProperty(symbolDefault, Symbol.for('TypeBox.Kind'), { value: 'Array' });
    const unknownMetadata = { type: 'number' };
    Object.defineProperty(unknownMetadata, '~unknown', { value: true });
    for (const schema of [
      { type: 'object', properties: {}, [Symbol('unknown')]: 'annotation' },
      { type: 'object', properties: {}, default: { [Symbol.for('TypeBox.Kind')]: 'Object' } },
      { type: 'object', properties: {}, default: symbolDefault },
      unknownMetadata,
    ]) {
      expect(resolveSchemaFormReferences(schema).schema).toBeUndefined();
      expect(resolveSchemaFormReferences(schema).issues.length).toBeGreaterThan(0);
    }
  });

  it('resolves TypeBox-annotated references without accepting sibling assertions', () => {
    const kind = Symbol.for('TypeBox.Kind');
    const schema = {
      type: 'object',
      properties: { amount: { $ref: '#/$defs/amount', [kind]: 'Ref' } },
      $defs: { amount: { type: 'number', minimum: 1, [kind]: 'Number' } },
    };
    expect(resolveSchemaFormReferences(schema).issues).toEqual([]);
    expect(resolveSchemaFormReferences({
      ...schema,
      properties: { amount: { ...schema.properties.amount, minimum: 0 } },
    }).issues).toContainEqual({ path: '/amount', code: 'unsupported-schema' });
  });
  it('preserves description associations when errors appear and clear', async () => {
    const view = render(JsonSchemaForm, {
      schema: { properties: { amount: { type: 'number', description: 'Enter a numeric amount' } } },
      value: { amount: 10 },
      onsubmit: vi.fn(),
    });
    const input = view.getByRole('spinbutton');
    const descriptionId = input.getAttribute('aria-describedby');
    expect(descriptionId).toBeTruthy();
    expect(document.getElementById(descriptionId ?? '')?.textContent).toBe('Enter a numeric amount');
    Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: true } });
    await fireEvent.input(input, { target: { value: '1e' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    const errorIds = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(errorIds).toHaveLength(2);
    expect(errorIds[0]).toBe(descriptionId);
    expect(document.getElementById(requireValue(errorIds[1]))?.textContent).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: false } });
    await fireEvent.input(input, { target: { value: '12' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(input.getAttribute('aria-describedby')).toBe(descriptionId);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(document.getElementById(requireValue(errorIds[1]))).toBeNull();
  });

  it('associates every described control and group within its own form instance', () => {
    const definition: SchemaFormSchema = {
      properties: {
        text: { type: 'string', description: 'Text help' },
        'text-description': { type: 'string' },
        number: { type: 'number', description: 'Number help' },
        enabled: { type: 'boolean', description: 'Boolean help' },
        choice: { enum: ['a', 'b'], description: 'Choice help' },
        empty: { type: 'null', description: 'Null help' },
        group: { type: 'object', description: 'Group help', properties: { child: { type: 'string' } } },
        list: { type: 'array', description: 'List help', items: { type: 'string' } },
      },
    };
    const first = render(JsonSchemaForm, { schema: definition });
    const second = render(JsonSchemaForm, { schema: definition });
    const ids: string[] = [];
    for (const view of [first, second]) {
      const controls = view.container.querySelectorAll('[aria-describedby]');
      expect(controls).toHaveLength(7);
      expect(new Set([...view.container.querySelectorAll<HTMLElement>('[id]')].map(element => element.id)).size)
        .toBe(view.container.querySelectorAll('[id]').length);
      for (const control of controls) {
        const id = requireValue(control.getAttribute('aria-describedby'));
        const description = requireValue(document.getElementById(id));
        expect(view.container.contains(description)).toBe(true);
        expect(description.textContent).toMatch(/help$/);
        ids.push(id);
      }
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    ['null', { type: 'null' }, 'invalid'],
    ['array', { type: 'array', minItems: 1, items: { type: 'string' } }, []],
    ['object', { type: 'object', properties: {} }, 'invalid'],
  ] as const)('associates %s validation errors without losing descriptions', async (_kind, node, value) => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: { properties: { target: { ...node, description: 'Target help' } } },
      value: { target: value },
      onsubmit,
    });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    const control = requireValue(view.container.querySelector('[aria-describedby]'));
    const ids = (control.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toHaveLength(2);
    expect(document.getElementById(requireValue(ids[0]))?.textContent).toBe('Target help');
    expect(document.getElementById(requireValue(ids[1]))?.textContent).toBeTruthy();
  });

  const conditional: SchemaFormSchema = {
    properties: {
      details: {
        type: 'object', visibleWhen: { path: ['mode'], equals: 'advanced' },
        properties: { name: { type: 'string', minLength: 3 } }, required: ['name'],
      },
      mode: { enum: ['basic', 'advanced'], default: 'basic' },
    },
    required: ['details'],
  };

  it('hides groups, omits hidden drafts and restores them when the condition matches again', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema: conditional, value: { mode: 'advanced', details: { name: 'saved' } }, onsubmit });
    expect(view.getByLabelText(/name/)).toBeTruthy();
    await fireEvent.change(view.getByRole('combobox'), { target: { value: optionValue(view.getByRole('combobox'), 0) } });
    expect(view.queryByLabelText(/name/)).toBeNull();
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenLastCalledWith({ mode: 'basic' });
    await fireEvent.change(view.getByRole('combobox'), { target: { value: optionValue(view.getByRole('combobox'), 1) } });
    expect((view.getByLabelText(/name/) as HTMLInputElement).value).toBe('saved');
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenLastCalledWith({ mode: 'advanced', details: { name: 'saved' } });
  });

  it('blocks invalid visible fields, associates errors and focuses the first invalid control', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema: conditional, value: { mode: 'advanced', details: { name: 'x' } }, onsubmit });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    const input = view.getByLabelText(/name/);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(input.getAttribute('aria-describedby') ?? '')).not.toBeNull();
    expect(document.activeElement).toBe(input);
    await fireEvent.input(input, { target: { value: 'valid' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ mode: 'advanced', details: { name: 'valid' } });
  });

  it.each(['basic', 'advanced'])('decodes conditional native groups independent of controller order: %s', mode => {
    const view = render(LiteJsonSchemaForm, { schema: conditional, value: { mode, details: { name: 'valid' } } });
    const data = new FormData(requireValue(view.container.querySelector('form')));
    expect(decodeSchemaFormData(conditional, data)).toEqual(mode === 'basic'
      ? { mode } : { mode, details: { name: 'valid' } });
    if (mode === 'basic') {
      data.set(schemaFormFieldName(['details', 'name']), 'tampered');
      expect(() => decodeSchemaFormData(conditional, data)).toThrow();
    } else {
      data.delete(schemaFormFieldName(['details', 'name']));
      expect(() => decodeSchemaFormData(conditional, data)).toThrow();
    }
  });

  it.each(['field', 'object', 'array'] as const)('suspends hidden %s parse errors without accepting them when shown again', async kind => {
    const whenAdvanced = { path: ['mode'], equals: 'advanced' };
    const key = 'amount/~net';
    const amount: SchemaFormSchema = { type: 'number', title: 'Amount', default: 10 };
    if (kind === 'field') amount.visibleWhen = whenAdvanced;
    const group: SchemaFormSchema = { type: 'object', properties: { [key]: amount }, required: [key] };
    if (kind === 'object') group.visibleWhen = whenAdvanced;
    const definition: SchemaFormSchema = {
      properties: {
        mode: { enum: ['basic', 'advanced'], default: 'advanced' },
        details: kind === 'array'
          ? { type: 'array', items: group, default: [{ [key]: 10 }], visibleWhen: whenAdvanced }
          : group,
      },
    };
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema: definition, onsubmit });
    const form = requireValue(view.container.querySelector('form'));
    const amountInput = view.getByLabelText(/^Amount/);
    Object.defineProperty(amountInput, 'validity', { configurable: true, value: { badInput: true } });
    await fireEvent.input(amountInput, { target: { value: '' } });
    await fireEvent.submit(form);
    expect(onsubmit).not.toHaveBeenCalled();
    expect(amountInput.getAttribute('aria-invalid')).toBe('true');

    const mode = view.getByRole('combobox');
    await fireEvent.change(mode, { target: { value: optionValue(mode, 0) } });
    expect(view.queryByLabelText(/^Amount/)).toBeNull();
    await fireEvent.submit(form);
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith(kind === 'field'
      ? { mode: 'basic', details: {} } : { mode: 'basic' });
    expect(view.queryByRole('alert')).toBeNull();

    await fireEvent.change(mode, { target: { value: optionValue(mode, 1) } });
    const restored = view.getByLabelText(/^Amount/);
    await fireEvent.submit(form);
    expect(onsubmit).toHaveBeenCalledOnce();
    expect(restored.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(restored);
    await fireEvent.input(restored, { target: { value: '12' } });
    await fireEvent.submit(form);
    expect(onsubmit).toHaveBeenCalledTimes(2);
    expect(onsubmit).toHaveBeenLastCalledWith({
      mode: 'advanced', details: kind === 'array' ? [{ [key]: 12 }] : { [key]: 12 },
    });
  });

  it.each([
    ['number', { type: 'number', minimum: 2 }, 1],
    ['wrong type', { type: 'number' }, '12'],
    ['fractional integer', { type: 'integer' }, 1.5],
    ['non-finite', { type: 'number' }, Infinity],
    ['array count', { type: 'array', minItems: 2, items: { type: 'string' } }, ['one']],
    ['null boolean', { type: 'boolean' }, null],
    ['required missing', { type: 'string' }, undefined],
    ['typed enum', { enum: [2] }, '2'],
  ] satisfies [string, SchemaFormSchema, unknown][])('rejects %s through the shared validator', (_label, field, value) => {
    const result = prepareSchemaFormValue({ properties: { field }, required: ['field'] }, { field: value });
    expect(result.errors[0]?.path).toBe('["field"]');
  });

  it('accepts false, zero, nullable enums and optional explicit undefined without coercion', () => {
    const result = prepareSchemaFormValue({ properties: {
      enabled: { type: 'boolean' }, count: { type: 'number' },
      choice: { enum: [null, 'null'] }, missing: { type: 'number' },
    }, required: ['enabled', 'count', 'choice'] }, { enabled: false, count: 0, choice: null, missing: undefined });
    expect(result.errors).toEqual([]);
    expect(result.data).toEqual({ enabled: false, count: 0, choice: null, missing: undefined });
  });

  it('rejects unsupported schema keywords, cycles and conditional controller chains', () => {
    const unsupported = { properties: { field: { type: 'string', format: 'email' } } };
    expect(() => assertSchemaFormSchema(unsupported)).toThrow();
    const cycle: SchemaFormSchema = { type: 'object' };
    cycle.properties = { cycle };
    expect(() => assertSchemaFormSchema(cycle)).toThrow();
    expect(() => assertSchemaFormSchema({ properties: {
      a: { type: 'boolean' },
      b: { type: 'boolean', visibleWhen: { path: ['a'], equals: true } },
      c: { type: 'string', visibleWhen: { path: ['b'], equals: true } },
    } })).toThrow();
    expect(() => assertSchemaFormSchema({ properties: {
      rows: { type: 'array', items: { type: 'string', visibleWhen: { path: ['a'], exists: true } } },
      a: { type: 'boolean' },
    } })).toThrow();
  });

  it('initializes and submits null fields as null in both form implementations', async () => {
    const nullSchema: SchemaFormSchema = { properties: { marker: { type: 'null' } }, required: ['marker'] };
    const onsubmit = vi.fn();
    const spa = render(JsonSchemaForm, { schema: nullSchema, onsubmit });
    const lite = render(LiteJsonSchemaForm, { schema: nullSchema });
    expect((spa.container.querySelector('input') as HTMLInputElement).value).toBe('null');
    await fireEvent.submit(requireValue(spa.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ marker: null });
    expect(decodeSchemaFormData(nullSchema, new FormData(requireValue(lite.container.querySelector('form'))))).toEqual({ marker: null });
  });

  it.each([null, undefined, [], { properties: { rows: { type: 'array', items: null } } }])(
    'rejects malformed runtime schemas with the configuration error',
    candidate => {
      expect(() => Reflect.apply(assertSchemaFormSchema, undefined, [candidate]))
        .toThrow('Invalid schema form configuration.');
    },
  );

  const unsupportedSchemas = [
    ['oneOf without discriminator', {
      properties: { choice: { oneOf: [{ type: 'string' }, { type: 'number' }] } },
    }, '/choice/oneOf', 'oneOf-unsupported'],
    ['external reference', {
      properties: { field: { $ref: 'https://example.com/schema.json#/name' } },
    }, '/field', 'ref-invalid'],
    ['unknown keyword', {
      properties: { field: { type: 'string', format: 'email' } },
    }, '/field/format', 'unsupported-schema'],
  ] as const;

  it.each(unsupportedSchemas)('rejects %s with a located issue instead of degrading the schema', (_label, definition, expectedPath, expectedCode) => {
    const candidate = definition as unknown as SchemaFormSchema;
    expect(readRecursiveSchemaForm(definition).issues).toContainEqual({
      path: expectedPath,
      code: expectedCode,
    });
    expect(() => assertSchemaFormSchema(candidate)).toThrow('Invalid schema form configuration.');
    expect(() => prepareSchemaFormValue(candidate, {})).toThrow('Invalid schema form configuration.');
    expect(() => decodeSchemaFormData(candidate, new FormData())).toThrow();
  });

  it('opens internal $refs in the SPA form while Lite and core keep rejecting them', async () => {
    const definition = {
      type: 'object',
      properties: { field: { $ref: '#/$defs/name' } },
      $defs: { name: { type: 'string' } },
    };
    const candidate = definition as unknown as SchemaFormSchema;
    expect(readRecursiveSchemaForm(definition).issues).toEqual([]);
    expect(() => assertSchemaFormSchema(candidate)).toThrow('Invalid schema form configuration.');
    expect(() => prepareSchemaFormValue(candidate, {})).toThrow('Invalid schema form configuration.');
    expect(() => decodeSchemaFormData(candidate, new FormData())).toThrow();
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema: candidate, value: { field: 'Ada' }, onsubmit });
    expect(view.queryByRole('alert')).toBeNull();
    expect((view.getByLabelText('field') as HTMLInputElement).value).toBe('Ada');
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ field: 'Ada' });

    const lite = render(LiteJsonSchemaForm, { schema: candidate, value: {} });
    expect(lite.getByRole('alert')).toBeTruthy();
    expect(lite.container.querySelectorAll('input, select, textarea')).toHaveLength(0);
  });

  it('renders referenced nested objects, arrays and scalars from one resolved schema', () => {
    const definition = {
      type: 'object',
      properties: {
        label: { $ref: '#/$defs/label' },
        profile: { $ref: '#/$defs/profile' },
        rows: { $ref: '#/$defs/rows' },
      },
      $defs: {
        label: { type: 'string', title: 'Label' },
        profile: { type: 'object', title: 'Profile', properties: { owner: { type: 'string', title: 'Owner' } } },
        rows: { type: 'array', title: 'Rows', items: { $ref: '#/$defs/row' } },
        row: { type: 'object', title: 'Row', properties: { code: { type: 'string', title: 'Code' } } },
      },
    };
    const view = render(JsonSchemaForm, { schema: definition, value: { rows: [{ code: 'A' }] } });
    expect((view.getByLabelText('Label') as HTMLInputElement).value).toBe('');
    expect((view.getByLabelText('Owner') as HTMLInputElement).value).toBe('');
    expect((view.getByLabelText('Code') as HTMLInputElement).value).toBe('A');
  });

  it('expands internal references inside explicit oneOf branches before rendering', () => {
    const definition = {
      type: 'object',
      properties: { choice: {
        oneOf: [{ $ref: '#/$defs/text' }, { $ref: '#/$defs/count' }],
        discriminator: { propertyName: 'kind' },
      } },
      $defs: {
        text: { type: 'object', required: ['kind', 'text'], properties: { kind: { const: 'text' }, text: { type: 'string' } } },
        count: { type: 'object', required: ['kind', 'count'], properties: { kind: { const: 'count' }, count: { type: 'number' } } },
      },
    };
    expect(resolveSchemaFormReferences(definition).issues).toEqual([]);
    const view = render(JsonSchemaForm, { schema: definition, value: { choice: { kind: 'count', count: 2 } } });
    expect((view.getByLabelText(/^count/) as HTMLInputElement).value).toBe('2');
    expect(view.queryByLabelText(/^text/)).toBeNull();
  });

  it('applies referenced target defaults and submits them', async () => {
    const onsubmit = vi.fn();
    const definition = {
      type: 'object',
      properties: {
        amount: { $ref: '#/$defs/amount' },
        profile: { $ref: '#/$defs/profile' },
      },
      $defs: {
        amount: { type: 'number', default: 7 },
        profile: { type: 'object', properties: { code: { type: 'string', default: 'A' } } },
      },
    };
    const view = render(JsonSchemaForm, { schema: definition, value: {}, onsubmit });
    expect((view.getByLabelText('amount') as HTMLInputElement).value).toBe('7');
    expect((view.getByLabelText('code') as HTMLInputElement).value).toBe('A');
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ amount: 7, profile: { code: 'A' } });
  });

  it('rejects values that violate referenced target minimum and required constraints', async () => {
    const onsubmit = vi.fn();
    const definition = {
      type: 'object',
      properties: {
        amount: { $ref: '#/$defs/amount' },
        profile: { $ref: '#/$defs/profile' },
      },
      $defs: {
        amount: { type: 'number', minimum: 5 },
        profile: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } },
      },
    };
    const view = render(JsonSchemaForm, { schema: definition, value: { amount: 1, profile: {} }, onsubmit });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    expect(view.getByLabelText('amount').getAttribute('aria-invalid')).toBe('true');
    expect(view.getByLabelText(/^name/).getAttribute('aria-invalid')).toBe('true');
  });

  const discriminatedOneOf = {
    type: 'object',
    additionalProperties: false,
    properties: {
      choice: {
        oneOf: [
          { type: 'object', additionalProperties: false, required: ['kind', 'text'], properties: {
            kind: { const: 'text' }, text: { type: 'string', minLength: 2 },
          } },
          { type: 'object', additionalProperties: false, required: ['kind', 'count'], properties: {
            kind: { const: 'count' }, count: { type: 'integer', minimum: 1 },
          } },
        ],
        discriminator: { propertyName: 'kind' },
      },
    },
  };

  it('renders and submits only the explicitly selected discriminated oneOf branch', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: discriminatedOneOf,
      value: { choice: { kind: 'text', text: 'ok' } },
      onsubmit,
    });
    expect((view.getByLabelText(/^text/) as HTMLInputElement).value).toBe('ok');
    expect(view.queryByLabelText(/^count/)).toBeNull();
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ choice: { kind: 'text', text: 'ok' } });
  });

  it('switches oneOf branches without submitting stale fields from the previous branch', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: discriminatedOneOf,
      value: { choice: { kind: 'text', text: 'old' } },
      onsubmit,
    });
    const selector = view.getByLabelText('kind') as HTMLSelectElement;
    await fireEvent.change(selector, { target: { value: '1:0' } });
    expect(view.queryByLabelText(/^text/)).toBeNull();
    await fireEvent.input(view.getByLabelText(/^count/), { target: { value: '3' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ choice: { kind: 'count', count: 3 } });
  });

  it('blocks submission with a stable unselected-discriminator error', async () => {
    const onsubmit = vi.fn();
    const onvalidationerror = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: discriminatedOneOf,
      value: { choice: {} },
      onsubmit,
      onvalidationerror,
    });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    expect(onvalidationerror).toHaveBeenCalledWith([{ path: '/choice/kind', code: 'oneOf-unselected' }]);
    expect(view.getByLabelText('kind').getAttribute('aria-invalid')).toBe('true');
    expect(view.getByRole('alert')).toBeTruthy();
  });

  it('fails closed on ambiguous oneOf selectors instead of choosing the first branch', () => {
    const onschemaerror = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: { properties: { choice: {
        oneOf: [
          { type: 'object', properties: { kind: { const: 'same' } } },
          { type: 'object', properties: { kind: { const: 'same' } } },
        ],
        discriminator: { propertyName: 'kind' },
      } } },
      onschemaerror,
    });
    expect(view.getByRole('alert')).toBeTruthy();
    expect(view.container.querySelectorAll('input, select, textarea')).toHaveLength(0);
    expect(onschemaerror).toHaveBeenCalledWith([{ path: '/choice/oneOf', code: 'oneOf-ambiguous' }]);
  });

  it('renders a root-level discriminator selector and submits only the selected branch', async () => {
    const onsubmit = vi.fn();
    const rootOneOf = {
      type: 'object',
      additionalProperties: false,
      oneOf: [
        { type: 'object', additionalProperties: false, required: ['kind', 'text'], properties: {
          kind: { const: 'text' }, text: { type: 'string' },
        } },
        { type: 'object', additionalProperties: false, required: ['kind', 'count'], properties: {
          kind: { const: 'count' }, count: { type: 'integer' },
        } },
      ],
      discriminator: { propertyName: 'kind' },
    };
    const view = render(JsonSchemaForm, { schema: rootOneOf, value: { kind: 'text', text: 'ok' }, onsubmit });
    const selector = view.getByLabelText('kind') as HTMLSelectElement;
    expect(selector.value).toBe('0:0');
    expect((view.getByLabelText(/^text/) as HTMLInputElement).value).toBe('ok');
    await fireEvent.change(selector, { target: { value: '1:0' } });
    expect(view.queryByLabelText(/^text/)).toBeNull();
    await fireEvent.input(view.getByLabelText(/^count/), { target: { value: '2' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ kind: 'count', count: 2 });
  });

  it('blocks an unselected root-level oneOf at the discriminator pointer', async () => {
    const onsubmit = vi.fn();
    const onvalidationerror = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: {
        oneOf: [
          { type: 'object', properties: { kind: { const: 'text' }, text: { type: 'string' } } },
          { type: 'object', properties: { kind: { const: 'count' }, count: { type: 'integer' } } },
        ],
        discriminator: { propertyName: 'kind' },
      },
      value: {},
      onsubmit,
      onvalidationerror,
    });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    expect(onvalidationerror).toHaveBeenCalledWith([{ path: '/kind', code: 'oneOf-unselected' }]);
    expect(view.getByLabelText('kind').getAttribute('aria-invalid')).toBe('true');
  });

  const oneOfWithDefaults = {
    type: 'object',
    additionalProperties: false,
    properties: { choice: {
      oneOf: [
        { type: 'object', additionalProperties: false, required: ['kind', 'text'], properties: {
          kind: { const: 'text' },
          text: { type: 'string', default: 'seed' },
          profile: { type: 'object', properties: { code: { type: 'string', default: 'A' } } },
        } },
        { type: 'object', additionalProperties: false, required: ['kind', 'count'], properties: {
          kind: { const: 'count' }, count: { type: 'integer', default: 5 },
        } },
      ],
      discriminator: { propertyName: 'kind' },
    } },
  };

  it('seeds defaults only after a branch is explicitly selected and never guesses an unselected branch', async () => {
    const unselected = render(JsonSchemaForm, { schema: oneOfWithDefaults, value: { choice: {} } });
    expect(unselected.queryByLabelText(/^text/)).toBeNull();
    expect(unselected.queryByLabelText(/^count/)).toBeNull();
    unselected.unmount();

    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: oneOfWithDefaults,
      value: { choice: { kind: 'text' } },
      onsubmit,
    });
    expect((view.getByLabelText(/^text/) as HTMLInputElement).value).toBe('seed');
    expect((view.getByLabelText('code') as HTMLInputElement).value).toBe('A');
    await fireEvent.change(view.getByLabelText('kind'), { target: { value: '1:0' } });
    const count = view.getByLabelText(/^count/) as HTMLInputElement;
    expect(count.value).toBe('5');
    expect(view.queryByLabelText(/^text/)).toBeNull();
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ choice: { kind: 'count', count: 5 } });
  });

  it('inherits branch and field readOnly into oneOf controls', () => {
    const readonlyBranch = { properties: { choice: {
      oneOf: [
        { type: 'object', readOnly: true, required: ['kind', 'text'], properties: {
          kind: { const: 'text' }, text: { type: 'string' },
        } },
        { type: 'object', required: ['kind', 'count'], properties: {
          kind: { const: 'count' }, count: { type: 'integer' },
        } },
      ],
      discriminator: { propertyName: 'kind' },
    } } };
    const branchView = render(JsonSchemaForm, {
      schema: readonlyBranch,
      value: { choice: { kind: 'text', text: 'fixed' } },
    });
    expect((branchView.getByLabelText('kind') as HTMLSelectElement).disabled).toBe(true);
    expect((branchView.getByLabelText(/^text/) as HTMLInputElement).disabled).toBe(true);
    branchView.unmount();

    const readonlyField = { properties: { choice: {
      oneOf: [
        { type: 'object', required: ['kind', 'text'], properties: {
          kind: { const: 'text' }, text: { type: 'string', readOnly: true },
        } },
        { type: 'object', required: ['kind', 'count'], properties: {
          kind: { const: 'count' }, count: { type: 'integer' },
        } },
      ],
      discriminator: { propertyName: 'kind' },
    } } };
    const fieldView = render(JsonSchemaForm, {
      schema: readonlyField,
      value: { choice: { kind: 'text', text: 'fixed' } },
    });
    expect((fieldView.getByLabelText('kind') as HTMLSelectElement).disabled).toBe(false);
    expect((fieldView.getByLabelText(/^text/) as HTMLInputElement).disabled).toBe(true);
  });

  it('honors root readOnly before resolving a discriminated branch', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: {
        type: 'object',
        readOnly: true,
        oneOf: [
          { type: 'object', required: ['kind', 'name'], properties: {
            kind: { const: 'text' }, name: { type: 'string' },
          } },
          { type: 'object', required: ['kind', 'count'], properties: {
            kind: { const: 'count' }, count: { type: 'integer' },
          } },
        ],
        discriminator: { propertyName: 'kind' },
      },
      value: { kind: 'text', name: 'fixed' },
      onsubmit,
    });
    const selector = view.getByLabelText('kind') as HTMLSelectElement;
    const name = view.getByLabelText(/^name/) as HTMLInputElement;
    expect(selector.disabled).toBe(true);
    expect(name.disabled).toBe(true);
    await fireEvent.change(selector, { target: { value: '1:0' } });
    await fireEvent.input(name, { target: { value: 'forged' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ kind: 'text', name: 'fixed' });
    expect(view.queryByLabelText(/^count/)).toBeNull();
  });

  it('inherits array item branch readOnly without freezing editable siblings', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: {
        type: 'object',
        properties: {
          rows: {
            type: 'array',
            default: [{ kind: 'locked', note: 'fixed' }],
            items: {
              oneOf: [
                { type: 'object', readOnly: true, required: ['kind', 'note'], properties: {
                  kind: { const: 'locked' }, note: { type: 'string' },
                } },
                { type: 'object', required: ['kind', 'amount'], properties: {
                  kind: { const: 'open' }, amount: { type: 'number' },
                } },
              ],
              discriminator: { propertyName: 'kind' },
            },
          },
          title: { type: 'string', default: 'base' },
        },
      },
      value: { rows: [{ kind: 'locked', note: 'fixed' }], title: 'base' },
      onsubmit,
    });
    const note = view.getByLabelText(/^note/) as HTMLInputElement;
    const title = view.getByLabelText(/^title/) as HTMLInputElement;
    expect((view.getByLabelText('kind') as HTMLSelectElement).disabled).toBe(true);
    expect(note.disabled).toBe(true);
    expect(title.disabled).toBe(false);
    await fireEvent.input(note, { target: { value: 'forged' } });
    await fireEvent.input(title, { target: { value: 'edited' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({
      rows: [{ kind: 'locked', note: 'fixed' }],
      title: 'edited',
    });
  });

  it('protects a readOnly discriminator selector without freezing editable fields', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: { properties: { choice: {
        oneOf: [
          { type: 'object', required: ['kind', 'text'], properties: {
            kind: { const: 'text', readOnly: true }, text: { type: 'string' },
          } },
          { type: 'object', required: ['kind', 'count'], properties: {
            kind: { const: 'count', readOnly: true }, count: { type: 'integer' },
          } },
        ],
        discriminator: { propertyName: 'kind' },
      } } },
      value: { choice: { kind: 'text', text: 'keep' } },
      onsubmit,
    });
    const selector = view.getByLabelText('kind') as HTMLSelectElement;
    const text = view.getByLabelText(/^text/) as HTMLInputElement;
    expect(selector.disabled).toBe(true);
    expect(text.disabled).toBe(false);
    await fireEvent.change(selector, { target: { value: '1:0' } });
    expect(view.queryByLabelText(/^count/)).toBeNull();
    await fireEvent.input(text, { target: { value: 'edited' } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ choice: { kind: 'text', text: 'edited' } });
  });

  it('drops old value errors when the schema is replaced', async () => {
    const onsubmit = vi.fn();
    const onvalidationerror = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: { type: 'object', properties: { amount: { type: 'number', minimum: 5 } } },
      value: { amount: 1 },
      onsubmit,
      onvalidationerror,
    });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onvalidationerror).toHaveBeenCalledOnce();
    expect(view.getByRole('alert').getAttribute('data-testid')).toBe('schema-form-errors');
    await view.rerender({ schema: { type: 'object', properties: { name: { type: 'string', default: 'ready' } } }, value: {} });
    expect(view.queryByRole('alert')).toBeNull();
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ name: 'ready' });
  });

  it('reports stable configuration issue codes and paths without using the value callback', async () => {
    const onschemaerror = vi.fn();
    const onvalidationerror = vi.fn();
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: {
        type: 'object',
        properties: { field: { $ref: '#/$defs/missing' } },
        $defs: { known: { type: 'string' } },
      },
      value: {},
      onsubmit,
      onvalidationerror,
      onschemaerror,
    });
    await tick();
    expect(onschemaerror).toHaveBeenCalledExactlyOnceWith([{ path: '/field', code: 'ref-invalid' }]);
    expect(onvalidationerror).not.toHaveBeenCalled();
    expect(view.getByRole('alert').getAttribute('data-testid')).toBe('schema-form-errors');
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    expect(onvalidationerror).not.toHaveBeenCalled();
  });

  it('reports ref-limit for an over-deep reference chain before rendering or submitting', async () => {
    const definitions: Record<string, { type?: string; $ref?: string }> = {};
    for (let index = 0; index < 40; index++) {
      definitions[`n${index}`] = index === 39 ? { type: 'string' } : { $ref: `#/$defs/n${index + 1}` };
    }
    const onschemaerror = vi.fn();
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: { type: 'object', properties: { field: { $ref: '#/$defs/n0' } }, $defs: definitions },
      value: {},
      onsubmit,
      onschemaerror,
    });
    await tick();
    expect(onschemaerror).toHaveBeenCalledExactlyOnceWith([{ path: '/field', code: 'ref-limit' }]);
    expect(view.container.querySelectorAll('input, select, textarea')).toHaveLength(0);
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
  });

  it('accepts only host-injected external documents and submits against the expanded result', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: { type: 'object', properties: { name: { $ref: 'urn:svadmin:test:name' } } },
      referenceDocuments: { 'urn:svadmin:test:name': { type: 'string', minLength: 2 } },
      value: { name: 'Ada' },
      onsubmit,
    });
    expect(view.getByRole('textbox')).toBeTruthy();
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ name: 'Ada' });
  });

  it.each(unsupportedSchemas)('renders %s as a form-level error and never submits it', async (_label, definition) => {
    const onsubmit = vi.fn();
    const onvalidationerror = vi.fn();
    const onerror = vi.fn();
    const view = render(JsonSchemaForm, {
      schema: definition as unknown as SchemaFormSchema,
      value: {},
      onsubmit,
      onvalidationerror,
      onerror,
    });
    const alert = view.getByRole('alert');
    expect(alert.getAttribute('data-testid')).toBe('schema-form-errors');
    expect(alert.textContent).toBe('Check the form input.');
    expect(view.container.querySelectorAll('input, select, textarea')).toHaveLength(0);
    const submit = view.getByRole('button', { name: 'Submit Form' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).not.toHaveBeenCalled();
    expect(onvalidationerror).not.toHaveBeenCalled();
    expect(onerror).not.toHaveBeenCalled();
  });

  it.each(unsupportedSchemas)('keeps the Lite %s form closed and rejects decoding', (_label, definition) => {
    const view = render(LiteJsonSchemaForm, { schema: definition as unknown as SchemaFormSchema, value: {} });
    expect(view.getByRole('alert')).toBeTruthy();
    expect(view.container.querySelectorAll('input, select, textarea')).toHaveLength(0);
    expect((view.getByRole('button', { name: 'Submit Form' }) as HTMLButtonElement).disabled).toBe(true);
    expect(() => decodeSchemaFormData(
      definition as unknown as SchemaFormSchema,
      new FormData(requireValue(view.container.querySelector('form'))),
    )).toThrow();
  });

  it('strictly compiles the form surfaces, decoder and focused tests', () => {
    const directory = dirname(fileURLToPath(import.meta.url));
    const lite = resolve(directory, '../../../lite/src');
    const components = [resolve(directory, 'JsonSchemaForm.svelte'), resolve(lite, 'components/LiteJsonSchemaForm.svelte')];
    const virtual = new Map(components.map(filename =>
      [`${filename}.tsx`, svelte2tsx(readFileSync(filename, 'utf8'), { filename, isTsFile: true, mode: 'ts' }).code]));
    const options: ts.CompilerOptions = {
      noEmit: true, strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true,
      noPropertyAccessFromIndexSignature: true, skipLibCheck: true,
      target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
      types: ['svelte', 'node'], jsx: ts.JsxEmit.Preserve, allowImportingTsExtensions: true,
    };
    const host = ts.createCompilerHost(options);
    const read = host.readFile;
    const exists = host.fileExists;
    host.readFile = file => virtual.get(file) ?? read(file);
    host.fileExists = file => virtual.has(file) || exists(file);
    host.resolveModuleNames = (names, from) => names.map(name => {
      const file = resolve(dirname(from), `${name}.tsx`);
      return virtual.has(file) ? { resolvedFileName: file, extension: ts.Extension.Tsx }
        : ts.resolveModuleName(name, from, options, host).resolvedModule;
    });
    const targets = [...virtual.keys(), fileURLToPath(import.meta.url),
      resolve(lite, 'schema-form-data.ts'), resolve(lite, 'schema-form-data.test.svelte.ts')];
    const program = ts.createProgram([...targets,
      resolve(directory, '../../../../node_modules/svelte2tsx/svelte-shims-v4.d.ts'),
      resolve(directory, '../../../../scripts/fixtures/svelte-ambient.d.ts'),
      resolve(directory, '../../../../node_modules/svelte2tsx/svelte-jsx-v4.d.ts')], options, host);
    const diagnostics = targets.flatMap(file => {
      const source = program.getSourceFile(file);
      if (!source) throw new Error(`Missing ${file}`);
      return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
    });
    expect(diagnostics.map(diagnostic =>
      `${diagnostic.file?.fileName}:${diagnostic.start}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`,
    )).toEqual([]);
  }, 90_000);

  it('submits recursive defaults, preserves explicit undefined, and distinguishes numeric/string enums', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, {
      schema,
      value: { role: '2', quota: undefined, profile: { enabled: false }, tags: [] },
      onsubmit,
    });
    const role = view.getByRole('combobox');
    expect((role as HTMLSelectElement).value).toBe(optionValue(role, 1));
    expect((view.getByLabelText('quota') as HTMLInputElement).value).toBe('');
    await fireEvent.change(role, { target: { value: optionValue(role, 0) } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({
      role: 2,
      quota: undefined,
      profile: { enabled: false, code: 'A' },
      tags: [],
    });
  });

  it('adds and removes nested array objects without losing typed defaults', async () => {
    const value = { tags: [] as unknown[] };
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema, value, onsubmit, locale: 'zh-CN' });
    await fireEvent.click(view.getByRole('button', { name: /添加项目/ }));
    expect((view.getByLabelText('name') as HTMLInputElement).value).toBe('new');
    expect((view.getByLabelText('rank') as HTMLInputElement).value).toBe('1');
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit.mock.calls[0]?.[0]?.tags).toEqual([{ name: 'new', rank: 1 }]);
    await fireEvent.click(view.getByRole('button', { name: /删除/ }));
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit.mock.calls[1]?.[0]?.tags).toEqual([]);
    expect(value.tags).toEqual([]);
  });

  it('enforces array minItems and maxItems in the interactive form', async () => {
    const bounded: SchemaFormSchema = {
      properties: {
        rows: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'string' }, default: ['first'] },
      },
    };
    const view = render(JsonSchemaForm, { schema: bounded, locale: 'zh-CN' });
    const add = view.getByRole('button', { name: /添加项目/ });
    const remove = view.getByRole('button', { name: /删除/ });
    expect((remove as HTMLButtonElement).disabled).toBe(true);
    expect((add as HTMLButtonElement).disabled).toBe(false);
    await fireEvent.click(add);
    expect((add as HTMLButtonElement).disabled).toBe(true);
    expect(view.getAllByRole('button', { name: /删除/ })).toHaveLength(2);
    for (const button of view.getAllByRole('button', { name: /删除/ })) {
      expect((button as HTMLButtonElement).disabled).toBe(false);
    }
  });

  it('enforces array minItems and maxItems in the Lite native form', async () => {
    const bounded: SchemaFormSchema = {
      properties: {
        rows: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'string' }, default: ['first'] },
      },
    };
    const view = render(LiteJsonSchemaForm, { schema: bounded });
    const add = view.getByRole('button', { name: 'Add item' });
    const remove = view.getByRole('button', { name: 'Remove' });
    expect((remove as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.click(add);
    expect((add as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps a cleared default numeric field empty after another field is edited', async () => {
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema, onsubmit });
    await fireEvent.input(view.getByLabelText('quota'), { target: { value: '' } });
    await fireEvent.input(view.getByLabelText('code'), { target: { value: 'Changed' } });
    expect((view.getByLabelText('quota') as HTMLInputElement).value).toBe('');
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit.mock.calls[0]?.[0]?.quota).toBeUndefined();
    expect(onsubmit.mock.calls[0]?.[0]?.profile.code).toBe('Changed');
  });

  it.each([null, 'null', false, 'false', ''] as const)('preserves the enum value %j when actually selected', async selected => {
    const choices = [null, 'null', false, 'false', ''];
    const onsubmit = vi.fn();
    const view = render(JsonSchemaForm, { schema: { properties: { choice: { enum: choices } } }, onsubmit });
    await fireEvent.change(view.getByRole('combobox'), { target: { value: optionValue(view.getByRole('combobox'), choices.indexOf(selected)) } });
    await fireEvent.submit(requireValue(view.container.querySelector('form')));
    expect(onsubmit).toHaveBeenCalledExactlyOnceWith({ choice: selected });
  });

  it('uses distinct IDs for repeated instances and structurally distinct field paths', () => {
    const fields = { properties: {
      a_b: { type: 'string', title: 'Flat' },
      a: { type: 'object', properties: { b: { type: 'string', title: 'Nested' } } },
    } };
    const first = render(JsonSchemaForm, { schema: fields });
    const second = render(JsonSchemaForm, { schema: fields });
    const ids = [...first.container.querySelectorAll('input'), ...second.container.querySelectorAll('input')].map(input => input.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });

  it('serializes Lite paths and decodes the same values on the server', () => {
    const view = render(LiteJsonSchemaForm, { schema, action: '/save' });
    const form = view.container.querySelector('form');
    if (!form) throw new Error('Expected form');
    const data = new FormData(form);
    expect(data.getAll(schemaFormFieldName(['profile', 'enabled']))).toEqual(['false', 'true']);
    expect(data.get(schemaFormFieldName(['tags', '0', 'rank']))).toBe('2');
    expect(decodeSchemaFormData(schema, data)).toEqual({
      role: 2,
      quota: 10,
      profile: { enabled: true, code: 'A' },
      tags: [{ name: 'first', rank: 2 }],
    });
  });

  it('exposes validated no-JavaScript array actions without weakening data decoding', () => {
    const add = new FormData();
    add.set(schemaFormActionName, encodeSchemaFormArrayAction({ type: 'add', path: ['tags'] }));
    expect(decodeSchemaFormArrayAction(add)).toEqual({ type: 'add', path: ['tags'] });
    expect(() => decodeSchemaFormData(schema, add)).toThrow();

    const native = render(LiteJsonSchemaForm, { schema, value: {
      role: 2, quota: 10, profile: { enabled: true, code: 'A' }, tags: [{ name: 'first', rank: 2 }],
    } });
    const remove = new FormData(requireValue(native.container.querySelector('form')));
    remove.set(schemaFormActionName, encodeSchemaFormArrayAction({ type: 'remove', path: ['tags'], index: 0 }));
    expect(decodeSchemaFormArrayAction(remove)).toEqual({ type: 'remove', path: ['tags'], index: 0 });
    expect(() => decodeSchemaFormData(schema, remove)).toThrow();
    expect(decodeSchemaFormSubmission(schema, remove)).toEqual({ kind: 'draft', data: {
      role: 2, quota: 10, profile: { enabled: true, code: 'A' }, tags: [],
    } });
    const invalid = new FormData();
    invalid.set(schemaFormActionName, '{"type":"remove","path":["tags"],"index":-1}');
    expect(() => decodeSchemaFormArrayAction(invalid)).toThrow();
  });

  it('returns an editable draft for native add and reserves final validation for submit', () => {
    const definition: SchemaFormSchema = { properties: {
      rows: { type: 'array', maxItems: 1, items: { type: 'object', properties: {
        title: { type: 'string', minLength: 1 },
      }, required: ['title'] } },
    } };
    const view = render(LiteJsonSchemaForm, { schema: definition, action: '/edit', value: { rows: [] } });
    const button = view.getByRole('button', { name: 'Add item' }) as HTMLButtonElement;
    expect(button.type).toBe('submit');
    expect(button.formNoValidate).toBe(true);
    const form = new FormData(requireValue(view.container.querySelector('form')));
    form.set(button.name, button.value);
    form.set('csrf', 'test-token');
    const result = decodeSchemaFormSubmission(definition, form);
    expect(result).toEqual({ kind: 'draft', data: { rows: [{ title: '' }] } });
    const next = render(LiteJsonSchemaForm, { schema: definition, value: result.data });
    const final = new FormData(requireValue(next.container.querySelector('form')));
    expect(() => decodeSchemaFormSubmission(definition, final)).toThrow();
    final.set(schemaFormFieldName(['rows', '0', 'title']), 'ready');
    expect(decodeSchemaFormSubmission(definition, final).kind).toBe('submit');
    final.set(schemaFormActionName, button.value);
    expect(() => decodeSchemaFormSubmission(definition, final)).toThrow();
  });

  it.each([
    { type: 'remove', path: ['tags'], index: 4 },
    { type: 'add', path: ['missing'] },
    { type: 'add', path: ['profile', 'code'] },
    { type: 'add', path: ['__proto__'] },
  ])('rejects invalid native action target %j', action => {
    const view = render(LiteJsonSchemaForm, { schema });
    const form = new FormData(requireValue(view.container.querySelector('form')));
    form.set(schemaFormActionName, JSON.stringify(action));
    expect(() => decodeSchemaFormSubmission(schema, form)).toThrow();
  });

  it('rejects removals below minItems and duplicate action fields', () => {
    const bounded: SchemaFormSchema = { properties: {
      rows: { type: 'array', minItems: 1, items: { type: 'string' } },
    } };
    const view = render(LiteJsonSchemaForm, { schema: bounded, value: { rows: ['one'] } });
    const form = new FormData(requireValue(view.container.querySelector('form')));
    const action = encodeSchemaFormArrayAction({ type: 'remove', path: ['rows'], index: 0 });
    form.set(schemaFormActionName, action);
    expect(() => decodeSchemaFormSubmission(bounded, form)).toThrow();
    form.append(schemaFormActionName, action);
    expect(() => decodeSchemaFormArrayAction(form)).toThrow();
  });

  it('rejects duplicate fields, unknown schema paths and malformed scalar values', () => {
    const base = new FormData();
    base.set(schemaFormFieldName(['role']), '__json_enum_0');
    base.set(schemaFormFieldName(['quota']), '10');
    base.set(schemaFormFieldName(['profile', 'enabled']), 'false');
    base.set(schemaFormFieldName(['profile', 'code']), 'A');
    base.set('length:["tags"]', '0');
    expect(() => decodeSchemaFormData(schema, base)).not.toThrow();
    base.append(schemaFormFieldName(['role']), '__json_enum_1');
    expect(() => decodeSchemaFormData(schema, base)).toThrow();
    base.set(schemaFormFieldName(['role']), '__json_enum_0');
    base.set(schemaFormFieldName(['private']), 'secret');
    expect(() => decodeSchemaFormData(schema, base)).toThrow();
    base.delete(schemaFormFieldName(['private']));
    base.set(schemaFormFieldName(['quota']), 'Infinity');
    expect(() => decodeSchemaFormData(schema, base)).toThrow();
  });

  it('round-trips native paths containing brackets and reserved object keys without prototype changes', () => {
    const trusted: SchemaFormSchema = { properties: {
      ['__proto__']: { type: 'string', default: 'literal' },
      'a][b': { type: 'string', default: 'flat' },
      a: { type: 'object', properties: { b: { type: 'string', default: 'nested' } } },
    } };
    const view = render(LiteJsonSchemaForm, { schema: trusted });
    const decoded = decodeSchemaFormData(trusted, new FormData(requireValue(view.container.querySelector('form'))));
    expect(Object.getPrototypeOf(decoded)).toBe(Object.prototype);
    expect(Object.hasOwn(decoded, '__proto__')).toBe(true);
    expect(decoded['__proto__']).toBe('literal');
    expect(decoded['a][b']).toBe('flat');
    expect(decoded['a']).toEqual({ b: 'nested' });
  });
});
