/**
 * SvelteKit 3 渐进式表单动作桥接工具：
 * 提供支持 `File` / `Blob` 保真传输的 `FormData` 序列化与可复用 `createFormActionBridge`。
 */

export interface SerializeFormActionPayloadOptions {
  /** `null` 字段处理策略：`omit` 省略（默认），`empty` 序列化为空字符串。 */
  nullHandling?: 'omit' | 'empty';
}

export type FormActionInput = FormData | Record<string, unknown>;

export interface FormActionBridgeSuccessResult {
  type: 'success';
  status: number;
  data?: Record<string, unknown>;
}

export interface FormActionBridgeFailureResult {
  type: 'failure';
  status: number;
  data?: Record<string, unknown>;
}

export interface FormActionBridgeRedirectResult {
  type: 'redirect';
  status: number;
  location: string;
}

export interface FormActionBridgeErrorResult {
  type: 'error';
  status: number;
  error: unknown;
}

export type FormActionBridgeResult =
  | FormActionBridgeSuccessResult
  | FormActionBridgeFailureResult
  | FormActionBridgeRedirectResult
  | FormActionBridgeErrorResult;

export interface FormActionBridgeOptions {
  action?: string;
  fetchImpl?: typeof fetch;
  headers?: Record<string, string>;
  nullHandling?: 'omit' | 'empty';
  onSuccess?: (result: FormActionBridgeSuccessResult) => void | Promise<void>;
  onFailure?: (result: FormActionBridgeFailureResult) => void | Promise<void>;
  onRedirect?: (result: FormActionBridgeRedirectResult) => void | Promise<void>;
  onError?: (error: unknown) => void | Promise<void>;
}

export interface FormActionSubmitOptions {
  action?: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  nullHandling?: 'omit' | 'empty';
}

export interface FormActionEnhanceInput {
  formData: FormData;
  formElement?: HTMLFormElement;
  action?: URL;
  cancel?: () => void;
}

export interface FormActionEnhanceOptions {
  extraData?: Record<string, unknown> | (() => Record<string, unknown>);
  transformFormData?: (formData: FormData, input: FormActionEnhanceInput) => unknown;
  reset?: boolean;
  invalidateAll?: boolean;
  onSubmit?: (input: FormActionEnhanceInput) => void | Promise<void>;
  onResult?: (result: FormActionBridgeResult) => void | Promise<void>;
}

function isBlobLike(value: unknown): value is Blob {
  return typeof Blob !== 'undefined' && value instanceof Blob;
}

function isFileLike(value: unknown): value is File {
  return typeof File !== 'undefined' && value instanceof File;
}

function appendFormValue(formData: FormData, key: string, value: unknown): void {
  if (isFileLike(value)) {
    formData.append(key, value, value.name);
    return;
  }
  if (isBlobLike(value)) {
    formData.append(key, value);
    return;
  }
  if (value instanceof Date) {
    if (!Number.isNaN(value.getTime())) {
      formData.append(key, value.toISOString());
    }
    return;
  }
  if (typeof value === 'object' && value !== null) {
    formData.append(key, JSON.stringify(value));
    return;
  }
  formData.append(key, String(value));
}

/**
 * 将 `FormData` 或普通对象载荷序列化为 `FormData`，完整保留 `File` / `Blob` 二进制条目与文件名。
 */
export function serializeFormActionPayload(
  input: FormActionInput,
  options: SerializeFormActionPayloadOptions = {},
): FormData {
  const formData = new FormData();
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    input.forEach((value, key) => {
      if (isFileLike(value)) {
        formData.append(key, value, value.name);
      } else {
        formData.append(key, value);
      }
    });
    return formData;
  }

  const nullHandling = options.nullHandling ?? 'omit';
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (value === null) {
      if (nullHandling === 'empty') formData.append(key, '');
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null) continue;
        appendFormValue(formData, key, item);
      }
      continue;
    }
    appendFormValue(formData, key, value);
  }
  return formData;
}

/**
 * 从 `FormData` 提取渐进式表单载荷，单值与多值字段均完整保留 `File` / `Blob` 对象。
 */
export function parseFormActionPayload(formData: FormData): Record<string, unknown> {
  const grouped = new Map<string, FormDataEntryValue[]>();
  formData.forEach((value, key) => {
    const list = grouped.get(key);
    if (list) list.push(value);
    else grouped.set(key, [value]);
  });

  const result: Record<string, unknown> = {};
  for (const [key, entries] of grouped) {
    result[key] = entries.length === 1 ? entries[0] : entries;
  }
  return result;
}

function normalizeSvelteKitActionResponse(
  raw: unknown,
  fallbackStatus: number,
  ok: boolean,
): FormActionBridgeResult {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const type = rec['type'];
    if (type === 'success') {
      return {
        type: 'success',
        status: typeof rec['status'] === 'number' ? rec['status'] : fallbackStatus,
        ...(rec['data'] && typeof rec['data'] === 'object' ? { data: rec['data'] as Record<string, unknown> } : {}),
      };
    }
    if (type === 'failure') {
      return {
        type: 'failure',
        status: typeof rec['status'] === 'number' ? rec['status'] : fallbackStatus || 400,
        ...(rec['data'] && typeof rec['data'] === 'object' ? { data: rec['data'] as Record<string, unknown> } : {}),
      };
    }
    if (type === 'redirect') {
      return {
        type: 'redirect',
        status: typeof rec['status'] === 'number' ? rec['status'] : 303,
        location: typeof rec['location'] === 'string' ? rec['location'] : '/',
      };
    }
    if (type === 'error') {
      return {
        type: 'error',
        status: typeof rec['status'] === 'number' ? rec['status'] : 500,
        error: rec['error'],
      };
    }
    return ok
      ? { type: 'success', status: fallbackStatus, data: rec }
      : { type: 'failure', status: fallbackStatus, data: rec };
  }
  return ok
    ? { type: 'success', status: fallbackStatus }
    : { type: 'error', status: fallbackStatus, error: raw };
}

/**
 * 创建可复用的 SvelteKit 3 Form Action 桥接器：
 * 同时支持编程式 `submit(payload)` 与渐进增强 `use:enhance` 回调。
 */
export function createFormActionBridge(options: FormActionBridgeOptions = {}) {
  async function dispatchCallbacks(result: FormActionBridgeResult): Promise<void> {
    if (result.type === 'success') await options.onSuccess?.(result);
    else if (result.type === 'failure') await options.onFailure?.(result);
    else if (result.type === 'redirect') await options.onRedirect?.(result);
    else await options.onError?.(result.error);
  }

  function serialize(input: FormActionInput, serializeOpts?: SerializeFormActionPayloadOptions): FormData {
    return serializeFormActionPayload(input, {
      nullHandling: serializeOpts?.nullHandling ?? options.nullHandling ?? 'omit',
    });
  }

  async function submit(
    input: FormActionInput,
    submitOptions: FormActionSubmitOptions = {},
  ): Promise<FormActionBridgeResult> {
    const fetchFn = options.fetchImpl ?? globalThis.fetch;
    if (typeof fetchFn !== 'function') {
      throw new Error('fetch is unavailable for createFormActionBridge.submit');
    }
    const targetAction = submitOptions.action ?? options.action ?? '?/default';
    const formData = serialize(input, {
      ...(submitOptions.nullHandling !== undefined ? { nullHandling: submitOptions.nullHandling } : {}),
    });
    const headers = new Headers({
      accept: 'application/json',
      'x-sveltekit-action': 'true',
      ...(options.headers ?? {}),
      ...(submitOptions.headers ?? {}),
    });
    headers.delete('content-type');

    try {
      const response = await fetchFn(targetAction, {
        method: 'POST',
        body: formData,
        headers,
        ...(submitOptions.signal ? { signal: submitOptions.signal } : {}),
      });
      const text = await response.text().catch(() => '');
      let parsed: unknown = text;
      if (text) {
        try {
          parsed = JSON.parse(text) as unknown;
        } catch {
          parsed = { message: text };
        }
      } else {
        parsed = undefined;
      }
      const result = normalizeSvelteKitActionResponse(parsed, response.status, response.ok);
      await dispatchCallbacks(result);
      return result;
    } catch (error) {
      await options.onError?.(error);
      return { type: 'error', status: 500, error };
    }
  }

  function enhance(enhanceOptions: FormActionEnhanceOptions = {}) {
    return async (input: FormActionEnhanceInput) => {
      const extra = typeof enhanceOptions.extraData === 'function'
        ? enhanceOptions.extraData()
        : enhanceOptions.extraData;
      if (extra) {
        const extraFd = serialize(extra);
        extraFd.forEach((value, key) => {
          if (isFileLike(value)) {
            input.formData.append(key, value, value.name);
          } else {
            input.formData.append(key, value);
          }
        });
      }
      if (enhanceOptions.transformFormData) {
        const replaced = await enhanceOptions.transformFormData(input.formData, input);
        if (typeof FormData !== 'undefined' && replaced instanceof FormData && replaced !== input.formData) {
          for (const key of Array.from(input.formData.keys())) {
            input.formData.delete(key);
          }
          replaced.forEach((value, key) => {
            if (isFileLike(value)) input.formData.append(key, value, value.name);
            else input.formData.append(key, value);
          });
        }
      }
      await enhanceOptions.onSubmit?.(input);

      return async ({
        result,
        update,
      }: {
        result: FormActionBridgeResult | Record<string, unknown>;
        update?: (opts?: { reset?: boolean; invalidateAll?: boolean }) => Promise<void>;
      }) => {
        const normalized = normalizeSvelteKitActionResponse(result, 200, true);
        await dispatchCallbacks(normalized);
        await enhanceOptions.onResult?.(normalized);
        if (update) {
          await update({
            ...(enhanceOptions.reset !== undefined ? { reset: enhanceOptions.reset } : {}),
            ...(enhanceOptions.invalidateAll !== undefined ? { invalidateAll: enhanceOptions.invalidateAll } : {}),
          });
        }
      };
    };
  }

  return {
    serialize,
    parse: parseFormActionPayload,
    submit,
    enhance,
  };
}
