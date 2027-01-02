import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Elysia, t } from 'elysia';
import { Cookie } from 'elysia/cookies';
import { getSchemaValidator } from 'elysia/schema';
import {
  createElysiaSchemaValidator,
  readElysiaModels,
  type ElysiaRawValidator,
  type SafeElysiaModelValidator,
} from './standard-schema';
import { typeboxAsyncStandard, typeboxStandard } from '../test/typebox-standard-schema.mjs';

function isRawValidator(value: unknown): value is ElysiaRawValidator {
  return value !== null && typeof value === 'object'
    && typeof Reflect.get(value, 'Errors') === 'function'
    && typeof Reflect.get(value, 'parse') === 'function'
    && typeof Reflect.get(value, 'safeParse') === 'function';
}

const validatorFactory = (schema: unknown, options?: Record<string, unknown>): ElysiaRawValidator => {
  const validator = Reflect.apply(getSchemaValidator, undefined, [schema, options]);
  if (!isRawValidator(validator)) throw new TypeError('Expected Elysia schema validator');
  return validator;
};

function isValidator(value: unknown): value is SafeElysiaModelValidator {
  return value !== null && typeof value === 'object'
    && typeof Reflect.get(value, 'parse') === 'function'
    && typeof Reflect.get(value, 'safeParse') === 'function';
}

function expectValidator(value: unknown): SafeElysiaModelValidator {
  if (!isValidator(value)) throw new Error('Expected Elysia model validator');
  return value;
}

function expectModules(value: unknown): { Import: (name: string) => unknown } {
  if (value === null || typeof value !== 'object' || typeof Reflect.get(value, 'Import') !== 'function') {
    throw new Error('Expected Elysia model modules');
  }
  const importFn = Reflect.get(value, 'Import');
  return { Import: (name: string) => Reflect.apply(importFn, value, [name]) };
}

const safeValidator = (schema: unknown, options?: Record<string, unknown>): SafeElysiaModelValidator => (
  createElysiaSchemaValidator(schema, validatorFactory, options)
);

describe('Elysia declaration contracts and @svadmin/elysia runtime adapter', () => {
  test('validates route responses and preserves named error statuses', async () => {
    const app = new Elysia()
      .get('/users', () => ({ items: [{ id: 1, name: 'Ada' }], total: 1 }), {
        response: t.Object({
          items: t.Array(t.Object({ id: t.Number(), name: t.String() })),
          total: t.Number(),
        }),
      })
      .get('/missing', ({ status }) => status('Not Found', { error: 'missing' }), {
        response: { 404: t.Object({ error: t.String() }) },
      })
      .get('/quoted', ({ status }) => status('OK', { ok: true }), {
        response: { '200': t.Object({ ok: t.Boolean() }) },
      });
    const users = await app.handle(new Request('http://localhost/users'));
    expect(users.status).toBe(200);
    expect(await users.json()).toEqual({ items: [{ id: 1, name: 'Ada' }], total: 1 });
    const missing = await app.handle(new Request('http://localhost/missing'));
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: 'missing' });
    expect(await (await app.handle(new Request('http://localhost/quoted'))).json()).toEqual({ ok: true });
  });

  test('keeps macro resolution and early responses separate', async () => {
    const app = new Elysia()
      .macro({
        identity: { resolve: () => ({ user: { id: 7 } }) },
        denied: {
          beforeHandle: ({ status }) => status('Forbidden', { error: 'denied' }),
        },
      })
      .get('/identity', ({ user }) => ({ id: user.id }), { identity: true })
      .get('/disabled', () => ({ ok: true }), { identity: false })
      .get('/denied', () => ({ ok: true }), { denied: true });

    expect(await (await app.handle(new Request('http://localhost/identity'))).json()).toEqual({ id: 7 });
    expect(await (await app.handle(new Request('http://localhost/disabled'))).json()).toEqual({ ok: true });
    const denied = await app.handle(new Request('http://localhost/denied'));
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({ error: 'denied' });
  });

  test('resolves model references and returns parsed values rather than schemas', () => {
    const app = new Elysia().model({
      User: t.Object({ id: t.Number(), name: t.String() }),
    });
    const model = app.models.User;
    expect(model.parse({ id: 1, name: 'Ada' })).toEqual({ id: 1, name: 'Ada' });
    expect(model.safeParse({ id: 'invalid' }).success).toBe(false);
    expect(() => model.parse({ id: 'invalid' })).toThrow();
  });

  test.each([false, true])('rejects invalid TypeBox data via adapter with dynamic=%s', dynamic => {
    const validator = safeValidator(t.Object({ id: t.Number() }), { dynamic });
    expect(validator.parse({ id: 1 })).toEqual({ id: 1 });
    expect(validator.safeParse({ id: 'invalid' }).success).toBe(false);
  });

  test.each([false, true])('parses TypeBox-backed Standard Schema values via adapter with dynamic=%s', dynamic => {
    const validator = safeValidator(typeboxStandard(t.Object({ id: t.Number() })), { dynamic });
    expect(validator.parse({ id: 1 })).toEqual({ id: 1 });
    expect(validator.safeParse({ id: 1 })).toEqual({ success: true, data: { id: 1 }, error: null });
    expect(validator.safeParse({ id: 'invalid' })).toMatchObject({
      success: false,
      data: null,
      errors: [{ path: '/id', message: expect.any(String), summary: expect.any(String) }],
    });
    expect(() => validator.parse({ id: 'invalid' })).toThrow();
    expect([...validator.Errors({ id: 'invalid' })]).toMatchObject([{ path: '/id' }]);
  });

  test('supports mixed model registries via readElysiaModels without importing Standard Schema into TypeBox', () => {
    const app = new Elysia().model({
      User: t.Object({ id: t.Number() }),
      Label: typeboxStandard(t.Transform(t.String())
        .Decode(value => value.length).Encode(value => String(value))),
    });
    const models = readElysiaModels(app, validatorFactory);
    const userModel = expectValidator(models['User']);
    const labelModel = expectValidator(models['Label']);
    const modules = expectModules(models['modules']);
    expect(userModel.parse({ id: 1 })).toEqual({ id: 1 });
    expect(labelModel.parse('label')).toBe(5);
    expect(labelModel.safeParse(123).success).toBe(false);
    expect(modules.Import('User')).toHaveProperty('$ref', 'User');
  });

  test('passes actual schemas to model mappers and resolves TypeBox references', () => {
    const app = new Elysia().model({ User: t.Object({ id: t.Number(), name: t.String() }) });
    const reference = app.Ref('User');
    const withReferences = app.model('Copy', t.Object({ user: reference }));
    const refModels = readElysiaModels(withReferences, validatorFactory);
    expect(expectValidator(refModels['Copy']).parse({ user: { id: 1, name: 'Ada' } })).toEqual({
      user: { id: 1, name: 'Ada' },
    });
    const mapped = new Elysia()
      .model({ User: t.Object({ id: t.Number(), name: t.String() }) })
      .model(models => ({ UserId: t.Pick(models.User, ['id']) }));
    const mappedModels = readElysiaModels(mapped, validatorFactory);
    expect(expectValidator(mappedModels['UserId']).parse({ id: 1 })).toEqual({ id: 1 });
  });

  test.each([false, true])('requires async schemas to use Validate with dynamic=%s', async dynamic => {
    const validator = safeValidator(typeboxAsyncStandard(t.String({ minLength: 1 })), { dynamic });
    expect(() => validator.parse('value')).toThrow('Use Validate');
    expect(() => validator.safeParse('value')).toThrow('Use Validate');
    const valid = await validator.Validate('value');
    expect(valid).toEqual({ value: 'value' });
    expect(await validator.Validate('')).toHaveProperty('issues');
    expect(await validator.Validate(123)).toHaveProperty('issues');
  });

  test.each([false, true])('keeps TypeBox validation strict through Standard Schema with dynamic=%s', dynamic => {
    const validator = safeValidator(typeboxStandard(t.Object({
      id: t.Number(),
      label: t.Optional(t.String()),
    }, { additionalProperties: false })), { dynamic });
    expect(validator.parse({ id: 1 })).toEqual({ id: 1 });
    expect(validator.safeParse({ id: '1' }).success).toBe(false);
    expect(validator.safeParse({ id: 1, extra: true }).success).toBe(false);
    expect(validator.safeParse({ id: 1, label: null }).success).toBe(false);
  });

  test.each([false, true])('preserves TypeBox escaped paths without exposing input with dynamic=%s', dynamic => {
    const validator = safeValidator(typeboxStandard(t.Object({
      'a/b': t.Object({ '~name': t.Array(t.Number()) }),
    })), { dynamic });
    const failure = validator.safeParse({ 'a/b': { '~name': ['private-payload'] } });
    expect(failure).toMatchObject({
      success: false,
      data: null,
      errors: [{ path: '/a~1b/~0name/0' }],
    });
    expect(JSON.stringify(failure)).not.toContain('private-payload');
  });

  test('combines nested macros and resolver arrays', async () => {
    const app = new Elysia()
      .macro({ identity: { resolve: [() => ({ user: { id: 7 } }), () => ({ enabled: true })] } })
      .macro({ audit: { identity: true, resolve: () => ({ trace: 'trace' }) } })
      .get('/nested', ({ user, enabled, trace }) => ({ id: user.id, enabled, trace }), { audit: true });
    expect(await (await app.handle(new Request('http://localhost/nested'))).json()).toEqual({
      id: 7, enabled: true, trace: 'trace',
    });
  });

  test('returns decoded TypeBox transform values', () => {
    const app = new Elysia().model('Length',
      t.Transform(t.String()).Decode(value => value.length).Encode(value => String(value)));
    expect(app.models.Length.parse('text')).toBe(4);
  });

  test('does not make inner model properties optional merely because a request schema is optional', () => {
    const model = new Elysia().model('Optional', t.Optional(t.Object({ id: t.Number() }))).models.Optional;
    expect(model.parse({ id: 1 })).toEqual({ id: 1 });
    expect(model.safeParse({}).success).toBe(false);
  });

  test('normalizes Standard Schema issue paths without retaining extra payload fields', () => {
    const validator = safeValidator({
      '~standard': {
        ...typeboxStandard(t.Never())['~standard'],
        validate: () => ({
          issues: [{ message: 'Invalid field', path: [{ key: 'a/b' }, '~name', 0], input: 'private-payload' }],
        }),
      },
    });
    const failure = validator.safeParse({});
    expect(failure).toEqual({
      success: false,
      data: null,
      error: 'Invalid field',
      errors: [{ message: 'Invalid field', summary: 'Invalid field', path: '/a~1b/~0name/0' }],
    });
    expect(JSON.stringify(failure)).not.toContain('private-payload');
  });

  test.each([
    ['private-payload'],
    [null],
    [{ message: 1 }],
    [{ message: 'Invalid', path: true }],
    [{ message: 'Invalid', path: [{}] }],
    'private-payload',
  ].map(issues => ({ issues })))('rejects malformed Standard Schema issues %#', ({ issues }) => {
    const validator = safeValidator({
      '~standard': { ...typeboxStandard(t.Never())['~standard'], validate: () => ({ issues }) },
    });
    expect(() => validator.safeParse({})).toThrow(TypeError);
  });

  test('represents an unset cookie secret without changing its accepted values', () => {
    const cookie = new Cookie<string>('session', {});
    expect(cookie.secrets).toBeUndefined();
    cookie.secrets = ['next', null, 'previous'];
    expect(cookie.secrets).toEqual(['next', null, 'previous']);
    cookie.secrets = undefined;
    expect(cookie.secrets).toBeUndefined();
  });

  test('passes registered errors to scoped guard handlers', async () => {
    class DeniedError extends Error {
      readonly reason = 'denied';
    }
    const app = new Elysia().error({ Denied: DeniedError }).guard({
      error({ code, error, status }) {
        if (code === 'Denied') return status(403, { reason: error.reason });
        return status(500, { reason: 'unexpected' });
      },
    }, guarded => guarded.get('/guarded', () => { throw new DeniedError(); }));
    const response = await app.handle(new Request('http://localhost/guarded'));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ reason: 'denied' });
  });

  test('does not swallow unrelated ReferenceError and strips value payloads from TypeBox safeParse failures', () => {
    const boomValidator = createElysiaSchemaValidator(
      t.Object({ id: t.Number() }),
      () => ({
        Errors: () => [],
        parse: () => { throw new ReferenceError('user decoder bug'); },
        safeParse: () => { throw new ReferenceError('user decoder bug'); },
      }),
      { dynamic: true },
    );
    expect(() => boomValidator.safeParse({ id: 1 })).toThrow('user decoder bug');

    const leakyValidator = safeValidator(t.Object({ secret: t.Number() }), { dynamic: false });
    const failure = leakyValidator.safeParse({ secret: 'private-payload' });
    expect(failure.success).toBe(false);
    expect(JSON.stringify(failure)).not.toContain('private-payload');
  });

  test('preserves CommonJS parsing and routing contracts in a standalone Node process', () => {
    const result = spawnSync(process.env['NODE_BINARY'] ?? 'node', [
      fileURLToPath(new URL('../test/commonjs-contract.mts', import.meta.url)),
    ], { encoding: 'utf8' });
    if (result.error) throw result.error;
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });
});
