import assert from 'node:assert/strict';
import { Elysia, t } from '../../../node_modules/elysia/dist/index.js';
import { getSchemaValidator } from '../../../node_modules/elysia/dist/schema.js';
import {
  createElysiaSchemaValidator,
  readElysiaModels,
  type ElysiaRawValidator,
  type SafeElysiaModelValidator,
} from '../src/standard-schema.ts';
import { typeboxAsyncStandard, typeboxStandard } from './typebox-standard-schema.mts';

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

const safeValidator = (schema: unknown, options?: Record<string, unknown>): SafeElysiaModelValidator => (
  createElysiaSchemaValidator(schema, validatorFactory, options)
);

for (const dynamic of [false, true]) {
  const validator = safeValidator(t.Object({ id: t.Number() }), { dynamic });
  assert.deepEqual(validator.parse({ id: 1 }), { id: 1 });
  assert.equal(validator.safeParse({ id: 'invalid' }).success, false);
  const standard = safeValidator(typeboxStandard(t.Object({ id: t.Number() })), { dynamic });
  assert.deepEqual(standard.parse({ id: 1 }), { id: 1 });
  const failure = standard.safeParse({ id: 'invalid' });
  assert.equal(failure.success, false);
  if (failure.success) throw new Error('Expected parsing to fail');
  assert.equal(failure.errors[0]?.path, '/id');
  assert.throws(() => standard.parse({ id: 'invalid' }));

  const asyncValidator = safeValidator(typeboxAsyncStandard(t.String({ minLength: 1 })), { dynamic });
  assert.throws(() => asyncValidator.parse('value'), /Use Validate/);
  assert.throws(() => asyncValidator.safeParse('value'), /Use Validate/);
  const valid = await asyncValidator.Validate('value');
  assert.deepEqual(valid, { value: 'value' });
  const invalid = await asyncValidator.Validate('');
  assert.ok(typeof invalid === 'object' && invalid !== null && 'issues' in invalid);

  const escaped = safeValidator(typeboxStandard(t.Object({
    'a/b': t.Object({ '~name': t.Array(t.Number()) }),
  })), { dynamic });
  const escapedFailure = escaped.safeParse({ 'a/b': { '~name': ['private-payload'] } });
  if (escapedFailure.success) throw new Error('Expected escaped path validation to fail');
  assert.equal(escapedFailure.errors[0]?.path, '/a~1b/~0name/0');
  assert.ok(!JSON.stringify(escapedFailure).includes('private-payload'));
}

const registryApp = new Elysia().model({
  User: t.Object({ id: t.Number() }),
  Label: typeboxStandard(t.Transform(t.String())
    .Decode(value => value.length).Encode(value => String(value))),
});
const models = readElysiaModels(registryApp, validatorFactory);
const userModel = expectValidator(models['User']);
const labelModel = expectValidator(models['Label']);
assert.deepEqual(userModel.parse({ id: 1 }), { id: 1 });
assert.equal(labelModel.parse('label'), 5);
assert.equal(labelModel.safeParse(1).success, false);

const app = new Elysia()
  .macro({ identity: { resolve: () => ({ user: { id: 7 } }) } })
  .get('/identity', ({ user }) => ({ id: user.id }), { identity: true })
  .get('/missing', ({ status }) => status('Not Found', { error: 'missing' }), {
    response: { 404: t.Object({ error: t.String() }) },
  });
const identity = await app.handle(new Request('http://localhost/identity'));
assert.deepEqual(await identity.json(), { id: 7 });
const missing = await app.handle(new Request('http://localhost/missing'));
assert.equal(missing.status, 404);
assert.deepEqual(await missing.json(), { error: 'missing' });
