/**
 * Elysia Standard Schema V1 校验器与混合模型注册表适配器。
 *
 * 将原本依赖根仓库补丁 `elysia/dist/{index,schema}.{js,mjs}` 与
 * `standard-parse.cjs` 才具备的运行期保护逻辑内聚至 `@svadmin/elysia`：
 * 1. 精准恢复 Elysia 1.4.x 在 `dynamic: true` 下引用未初始化 `compiled` 导致的 `ReferenceError`；
 * 2. 将 Standard Schema 与 Elysia 校验错误统一规范化并剥离原始输入载荷；
 * 3. 在同步解析（`parse` / `safeParse` / `Decode` / `Errors`）中显式拒绝异步 Schema（含跨 realm / thenable）；
 * 4. 支持混合 TypeBox 与 Standard Schema 的 `definitions.type` 模型注册表读取，避免崩溃。
 *
 * 本模块保持零第三方运行时依赖，且兼容 Node 22 原生类型剥离（禁止 `enum` 与参数属性）。
 */

export interface StandardValidationError {
  readonly message: string;
  readonly summary: string;
  readonly path: string;
}

export interface StandardParseSuccess<T = unknown> {
  readonly success: true;
  readonly data: T;
  readonly error: null;
}

export interface StandardParseFailure {
  readonly success: false;
  readonly data: null;
  readonly error: string | undefined;
  readonly errors: StandardValidationError[];
}

export type StandardParseResult<T = unknown> = StandardParseSuccess<T> | StandardParseFailure;

export interface StandardSchemaV1Like<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: number;
    readonly vendor: string;
    readonly types?: { readonly input: Input; readonly output: Output };
    readonly validate: (value: unknown) => unknown;
  };
}

export interface SafeElysiaModelValidator<T = unknown> {
  readonly Check: (value: unknown) => boolean;
  readonly Validate: (value: unknown) => unknown;
  readonly Errors: (value: unknown) => StandardValidationError[];
  readonly Decode: (value: unknown) => T;
  readonly Encode: <V>(value: V) => V;
  readonly parse: (value: unknown) => T;
  readonly safeParse: (value: unknown) => StandardParseResult<T>;
}

export interface ElysiaRawValidator<T = unknown> {
  readonly Errors: (value: unknown) => Iterable<unknown>;
  readonly parse: (value: unknown) => T;
  readonly safeParse: (value: unknown) => StandardParseResult<T>;
  readonly Validate?: (value: unknown) => unknown;
  readonly Check?: (value: unknown) => boolean;
  readonly Decode?: (value: unknown) => T;
  readonly Encode?: (value: unknown) => unknown;
}

export type ElysiaSchemaValidatorFactory = (
  schema: unknown,
  options?: Record<string, unknown>,
) => ElysiaRawValidator;

export interface ElysiaModelRegistryHost {
  readonly definitions?: {
    readonly type?: Record<string, unknown>;
    readonly typebox?: {
      readonly Import: (name: string) => unknown;
    };
  };
  readonly models?: Record<string, unknown>;
}

function isObjectOrFunction(value: unknown): value is Record<PropertyKey, unknown> {
  return (typeof value === 'object' && value !== null) || typeof value === 'function';
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function escapeJsonPointerSegment(segment: unknown): string {
  const key = isObjectRecord(segment) && 'key' in segment ? segment['key'] : segment;
  if (typeof key !== 'string' && typeof key !== 'number' && typeof key !== 'symbol') {
    throw new TypeError('Invalid standard schema issue path');
  }
  return String(key).replaceAll('~', '~0').replaceAll('/', '~1');
}

function normalizeIssue(issue: unknown): StandardValidationError {
  if (!isObjectRecord(issue)) {
    throw new TypeError('Invalid standard schema issue');
  }
  const message = issue['message'];
  if (typeof message !== 'string') {
    throw new TypeError('Invalid standard schema issue');
  }
  const rawPath = 'path' in issue ? issue['path'] : undefined;
  let path = '';
  if (Array.isArray(rawPath)) {
    path = rawPath.length > 0 ? `/${rawPath.map(escapeJsonPointerSegment).join('/')}` : '';
  } else if (typeof rawPath === 'string') {
    path = rawPath;
  } else if (rawPath !== undefined) {
    throw new TypeError('Invalid standard schema issue path');
  }
  return { message, summary: message, path };
}

function normalizeRawError(error: unknown): StandardValidationError {
  if (isObjectRecord(error)) {
    const message = error['message'];
    if (typeof message === 'string') {
      const summaryVal = error['summary'];
      const pathVal = error['path'];
      const summary = typeof summaryVal === 'string' ? summaryVal : message;
      const path = typeof pathVal === 'string' ? pathVal : '';
      return { message, summary, path };
    }
  }
  const message = error instanceof Error ? error.message : 'Validation failed';
  return { message, summary: message, path: '' };
}

function isSchemaOutput<T>(_value: unknown): _value is T {
  return true;
}

function isElysiaCompiledReferenceError(error: unknown, isDynamic: boolean): boolean {
  return isDynamic
    && error instanceof ReferenceError
    && /\bcompiled\b/u.test(error.message);
}

/** 判断传入对象是否实现 Standard Schema V1 协议（`'~standard'.validate`）。 */
export function isStandardSchema(schema: unknown): schema is StandardSchemaV1Like {
  if (!isObjectRecord(schema) || !('~standard' in schema)) return false;
  const standard = schema['~standard'];
  return isObjectRecord(standard) && typeof standard['validate'] === 'function';
}

/**
 * 同步读取并规范化 Standard Schema 的返回信封。
 * - 遇到 Promise / 跨 realm Promise / 可调用 thenable 立即挂空拒绝回调并抛出 `TypeError`；
 * - 遇到畸形信封或问题对象执行 fail-closed（抛出 `TypeError`）。
 */
export function readStandardSchemaResult<T = unknown>(response: unknown): StandardParseResult<T> {
  if (isObjectOrFunction(response)) {
    const thenFn = response['then'];
    if (typeof thenFn === 'function') {
      if (response instanceof Promise) {
        void response.catch(() => {});
      } else {
        try {
          Reflect.apply(thenFn, response, [() => {}, () => {}]);
        } catch {
          // 忽略异常 thenable 回调，继续 fail-closed 抛出明确错误。
        }
      }
      throw new TypeError('Use Validate for asynchronous standard schema validation');
    }
  }
  if (!isObjectRecord(response)) {
    throw new TypeError('Invalid standard schema result');
  }
  if ('issues' in response) {
    const issues = response['issues'];
    if (issues !== undefined) {
      if (!Array.isArray(issues)) {
        throw new TypeError('Invalid standard schema issues');
      }
      const errors = issues.map(normalizeIssue);
      return {
        success: false,
        data: null,
        error: errors[0]?.summary,
        errors,
      };
    }
  }
  if (!('value' in response)) {
    throw new TypeError('Invalid standard schema result');
  }
  const value = Reflect.get(response, 'value');
  if (!isSchemaOutput<T>(value)) {
    throw new TypeError('Invalid standard schema result');
  }
  return {
    success: true,
    data: value,
    error: null,
  };
}

/** 为 Standard Schema V1 创建与 Elysia 契约兼容的安全校验器。 */
export function createStandardSchemaValidator<Input = unknown, Output = Input>(
  schema: StandardSchemaV1Like<Input, Output>,
): SafeElysiaModelValidator<Output> {
  const validate = (value: unknown): unknown => schema['~standard'].validate(value);
  const decode = (value: unknown): Output => {
    const result = readStandardSchemaResult<Output>(validate(value));
    if (!result.success) throw result.errors;
    return result.data;
  };
  return {
    Validate: validate,
    Check: (value: unknown): boolean => readStandardSchemaResult<Output>(validate(value)).success,
    Errors: (value: unknown): StandardValidationError[] => {
      const result = readStandardSchemaResult<Output>(validate(value));
      return result.success ? [] : result.errors;
    },
    Decode: decode,
    Encode: <V>(value: V): V => value,
    parse: decode,
    safeParse: (value: unknown): StandardParseResult<Output> => readStandardSchemaResult<Output>(validate(value)),
  };
}

/**
 * 包装 Elysia 的 `getSchemaValidator`：
 * - 若为 Standard Schema，直接走安全适配器，完全绕开未打补丁版本中的信封误返回缺陷；
 * - 若为 TypeBox Schema 且在 `dynamic: true` 下触发未初始化 `compiled` 的 `ReferenceError`，
 *   精准回退到 `raw.Errors(value)`；所有失败分支均剥离 `value` 等原始输入载荷。
 */
export function createElysiaSchemaValidator(
  schema: unknown,
  getSchemaValidator: ElysiaSchemaValidatorFactory,
  options?: Record<string, unknown>,
): SafeElysiaModelValidator {
  if (isStandardSchema(schema)) {
    return createStandardSchemaValidator(schema);
  }
  const isDynamic = options?.['dynamic'] === true;
  const raw = getSchemaValidator(schema, options);
  const safeFailure = (value: unknown): StandardParseFailure => {
    const errors = Array.from(raw.Errors(value), normalizeRawError);
    return {
      success: false,
      data: null,
      error: errors[0]?.summary,
      errors,
    };
  };
  return {
    Validate: (value: unknown): unknown => (
      typeof raw.Validate === 'function' ? raw.Validate(value) : raw.safeParse(value)
    ),
    Check: (value: unknown): boolean => (
      typeof raw.Check === 'function' ? raw.Check(value) : raw.safeParse(value).success
    ),
    Errors: (value: unknown): StandardValidationError[] => Array.from(raw.Errors(value), normalizeRawError),
    Decode: (value: unknown): unknown => (
      typeof raw.Decode === 'function' ? raw.Decode(value) : raw.parse(value)
    ),
    Encode: <V>(value: V): V => {
      if (typeof raw.Encode !== 'function') return value;
      const encoded = Reflect.apply(raw.Encode, raw, [value]);
      if (!isSchemaOutput<V>(encoded)) {
        throw new TypeError('Invalid standard schema encode result');
      }
      return encoded;
    },
    parse: (value: unknown): unknown => raw.parse(value),
    safeParse: (value: unknown): StandardParseResult => {
      try {
        const result = raw.safeParse(value);
        if (result.success) return result;
        const errors = Array.isArray(result.errors)
          ? result.errors.map(normalizeRawError)
          : Array.from(raw.Errors(value), normalizeRawError);
        return {
          success: false,
          data: null,
          error: errors[0]?.summary,
          errors,
        };
      } catch (error) {
        if (!isElysiaCompiledReferenceError(error, isDynamic)) throw error;
        return safeFailure(value);
      }
    },
  };
}

/**
 * 安全读取 Elysia 实例上的混合模型注册表（同时兼容 TypeBox 模型与 Standard Schema 模型），
 * 避免未打补丁的 Elysia 1.4.x 在 `app.models` getter 中对 Standard Schema 调用 `typebox.Import`。
 */
export function readElysiaModels(
  app: unknown,
  getSchemaValidator: ElysiaSchemaValidatorFactory,
): Record<string, unknown> {
  const definitions = isObjectRecord(app) ? Reflect.get(app, 'definitions') : undefined;
  const types = isObjectRecord(definitions) && isObjectRecord(definitions['type']) ? definitions['type'] : undefined;
  const modules = isObjectRecord(definitions) && isObjectRecord(definitions['typebox'])
    ? definitions['typebox']
    : undefined;
  if (!types) {
    const models = isObjectRecord(app) ? Reflect.get(app, 'models') : undefined;
    return isObjectRecord(models) ? models : {};
  }
  const result: Record<string, unknown> = Object.create(null);
  for (const [name, schema] of Object.entries(types)) {
    if (!schema) continue;
    if (isStandardSchema(schema)) {
      Object.defineProperty(result, name, {
        configurable: true,
        enumerable: true,
        writable: true,
        value: createStandardSchemaValidator(schema),
      });
    } else {
      Object.defineProperty(result, name, {
        configurable: true,
        enumerable: true,
        writable: true,
        value: createElysiaSchemaValidator(
          name,
          getSchemaValidator,
          modules ? { models: types, modules } : { models: types },
        ),
      });
    }
  }
  if (modules) {
    Object.defineProperty(result, 'modules', {
      configurable: true,
      enumerable: true,
      writable: true,
      value: modules,
    });
  }
  return result;
}
