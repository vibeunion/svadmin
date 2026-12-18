import type { TObject } from 'typebox';
import { executeAdminTool, projectAdminToolSchema, type AdminTool } from './admin-tool';
import {
  DANGEROUS_OBJECT_KEYS,
  assertTrustworthyOrigins,
  createAbortError,
  deepCloneInputSchema,
  isPotentiallyTrustworthyOrigin,
  normalizeWebMcpAnnotations,
  parseAndValidateExecuteInput,
  projectSafeAgentRecord,
  type SafeRecordProjectionOptions,
} from './webmcp-sanitize';

export {
  buildSvadminLlmsTxt,
  buildSvadminModelContextManifest,
  type SvadminAgentRouteDescriptor,
  type SvadminDiscoveryOptions,
  type SvadminDiscoveryResourceEntry,
  type SvadminModelContextManifest,
} from './webmcp-discovery';

/**
 * Official W3C WebMCP (`webmcp-types` / Chrome 154-156) tool annotations unified
 * with SVAdmin and MCP safety hints.
 *
 * - `readOnlyHint`: true when the tool only reads state.
 * - `consequentialHint`: Chrome 154+ standard hint instructing agents to request explicit human confirmation.
 * - `untrustedContentHint`: true when output includes user-generated or third-party text.
 * - `debugging`: Chrome 156+ flag marking developer-only tools (default false).
 */
export interface WebMcpToolAnnotations {
  readonly readOnlyHint: boolean;
  readonly consequentialHint?: boolean;
  readonly untrustedContentHint?: boolean;
  readonly debugging?: boolean;
  readonly destructiveHint: boolean;
  readonly idempotentHint: boolean;
  readonly requiresConfirmation: boolean;
  readonly permission?: string | null;
}

export interface WebMcpPropertySchema {
  readonly type: string;
  readonly description?: string;
  readonly enum?: readonly (string | number | boolean)[];
  readonly items?: WebMcpPropertySchema;
  readonly default?: unknown;
  readonly minimum?: number;
  readonly maximum?: number;
}

export interface WebMcpInputSchema {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, WebMcpPropertySchema>>;
  readonly required?: readonly string[];
  readonly additionalProperties?: boolean;
}

/**
 * Execution context passed as the second argument to `execute(input, options)`.
 * Always supplies a non-optional `signal: AbortSignal` per W3C WebMCP specification,
 * plus SVAdmin's `userConfirmed` flag for protocol-enforced confirmation gates.
 */
export interface WebMcpExecutionContext {
  readonly signal: AbortSignal;
  readonly userConfirmed?: boolean;
}

export interface WebMcpCallOptions {
  readonly signal?: AbortSignal;
  readonly userConfirmed?: boolean;
}

export interface WebMcpToolDescriptor {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: WebMcpInputSchema;
  readonly annotations: WebMcpToolAnnotations;
  readonly resource?: string;
  readonly component?: string;
  /** Source origin when projected across an `<iframe>` boundary. */
  readonly origin?: string;
}

/** Official `RegisteredTool` shape returned by `await document.modelContext.getTools()`. */
export type WebMcpRegisteredTool = WebMcpToolDescriptor;

export interface WebMcpToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: WebMcpInputSchema;
  readonly annotations?: Partial<WebMcpToolAnnotations>;
  readonly resource?: string;
  readonly component?: string;
  readonly origin?: string;
  execute(
    inputObject: Record<string, unknown>,
    options: WebMcpExecutionContext,
  ): unknown | Promise<unknown>;
}

export interface WebMcpCallResult {
  readonly ok: boolean;
  readonly status: 'executed' | 'confirmation_required' | 'not_found' | 'error';
  readonly tool: string;
  readonly data?: unknown;
  readonly error?: string;
  readonly annotations?: WebMcpToolAnnotations;
}

export interface WebMcpRegistrationHandle {
  unregister(): void;
}

/** Official `ModelContextRegisterToolOptions` (`registerTool(tool, { signal, exposedTo })`). */
export interface WebMcpRegisterOptions {
  readonly signal?: AbortSignal;
  /**
   * Potentially trustworthy HTTPS or loopback origins permitted to discover
   * (`getTools({ fromOrigins })`) and execute this tool across frame boundaries.
   */
  readonly exposedTo?: readonly string[];
}

/** Official `ModelContextGetToolOptions` (`getTools({ fromOrigins })`). */
export interface WebMcpGetToolsOptions {
  readonly fromOrigins?: readonly string[];
}

/** Official `ModelContextExecuteToolOptions` (`executeTool(tool, input, { signal })`). */
export interface WebMcpExecuteToolOptions {
  readonly signal?: AbortSignal;
  readonly userConfirmed?: boolean;
}

/**
 * Official W3C / Chrome 150-156 `document.modelContext` (`ModelContext` extending `EventTarget`)
 * interface compatible with `webmcp-types` and `@w3c/webmcp-polyfill`.
 */
export interface W3cModelContext extends EventTarget {
  registerTool(tool: WebMcpToolDefinition, options?: WebMcpRegisterOptions): Promise<void>;
  getTools(options?: WebMcpGetToolsOptions): Promise<WebMcpRegisteredTool[]>;
  executeTool(
    tool: WebMcpRegisteredTool | { readonly name: string } | string,
    inputObject?: Record<string, unknown> | string,
    options?: WebMcpExecuteToolOptions,
  ): Promise<string>;
}

export interface SvadminAgentBridge {
  readonly version: '2026-11';
  readonly modelContext: W3cModelContext;
  listTools(options?: WebMcpGetToolsOptions): WebMcpToolDescriptor[];
  getTools(options?: WebMcpGetToolsOptions): Promise<WebMcpRegisteredTool[]>;
  getTool(name: string): WebMcpToolDescriptor | undefined;
  registerTool(tool: WebMcpToolDefinition, options?: WebMcpRegisterOptions): WebMcpRegistrationHandle;
  unregisterTool(name: string): boolean;
  executeTool(
    tool: WebMcpRegisteredTool | { readonly name: string } | string,
    inputObject?: Record<string, unknown> | string,
    options?: WebMcpExecuteToolOptions,
  ): Promise<string>;
  callTool(
    name: string,
    args?: Record<string, unknown>,
    context?: WebMcpCallOptions,
  ): Promise<WebMcpCallResult>;
  clear(): void;
}

export {
  isPotentiallyTrustworthyOrigin,
  normalizeWebMcpAnnotations,
  projectSafeAgentRecord,
  type SafeRecordProjectionOptions,
};

interface StoredToolEntry {
  readonly def: WebMcpToolDefinition;
  readonly annotations: WebMcpToolAnnotations;
  readonly exposedTo: readonly string[];
  readonly origin: string | undefined;
  readonly token: symbol;
  readonly cleanupNative?: () => void;
}

function currentDocumentOrigin(): string | undefined {
  if (typeof location !== 'undefined' && typeof location.origin === 'string' && location.origin !== 'null') {
    return location.origin;
  }
  return undefined;
}

function toPublicDescriptor(entry: StoredToolEntry): WebMcpToolDescriptor {
  return {
    name: entry.def.name,
    description: entry.def.description,
    inputSchema: deepCloneInputSchema(entry.def.inputSchema),
    annotations: { ...entry.annotations },
    ...(entry.def.resource !== undefined ? { resource: entry.def.resource } : {}),
    ...(entry.def.component !== undefined ? { component: entry.def.component } : {}),
    ...(entry.origin !== undefined ? { origin: entry.origin } : {}),
  };
}

interface NativeDocumentModelContextLike {
  registerTool?: (
    tool: {
      name: string;
      description: string;
      inputSchema: WebMcpInputSchema;
      annotations?: WebMcpToolAnnotations;
      execute: (
        inputObject: Record<string, unknown>,
        options: { signal: AbortSignal },
      ) => unknown | Promise<unknown>;
    },
    options?: { signal?: AbortSignal; exposedTo?: readonly string[] },
  ) => Promise<void> | void;
  __svadminShim?: boolean;
}



/**
 * Creates a W3C WebMCP (`document.modelContext`) + `window.__SVADMIN_AGENT__` registry
 * supporting `EventTarget` (`toolchange`), `exposedTo` / `fromOrigins` cross-frame opt-in,
 * deep-cloned `getTools()`, `executeTool()` JSON stringification, per-call `AbortSignal`,
 * and mandatory confirmation gating.
 */
export function createSvadminAgentRegistry(): SvadminAgentBridge {
  const tools = new Map<string, StoredToolEntry>();
  const eventTarget = new EventTarget();

  function emitToolChange(): void {
    try {
      eventTarget.dispatchEvent(new Event('toolchange'));
    } catch {
      // Ignore synthetic environments lacking Event constructor support.
    }
  }

  function syncNativeDocumentModelContext(
    tool: WebMcpToolDefinition,
    annotations: WebMcpToolAnnotations,
    exposedTo: readonly string[],
    outerSignal?: AbortSignal,
  ): (() => void) | undefined {
    // Forward strictly to native `document.modelContext` (`navigator.modelContext` was deprecated in Chromium 150).
    if (typeof document === 'undefined') return undefined;
    const docCtx = Reflect.get(document as object, 'modelContext') as NativeDocumentModelContextLike | undefined;
    if (!docCtx || docCtx.__svadminShim || typeof docCtx.registerTool !== 'function') {
      return undefined;
    }

    const nativeController = new AbortController();
    if (outerSignal) {
      if (outerSignal.aborted) {
        nativeController.abort(outerSignal.reason);
        return undefined;
      }
      outerSignal.addEventListener('abort', () => nativeController.abort(outerSignal.reason), { once: true });
    }

    try {
      void Promise.resolve(
        docCtx.registerTool(
          {
            name: tool.name,
            description: tool.description,
            inputSchema: deepCloneInputSchema(tool.inputSchema),
            annotations,
            execute: async (rawArgs, execOpts) => {
              const res = await bridge.callTool(tool.name, rawArgs, { signal: execOpts?.signal });
              if (!res.ok) return { error: res.error ?? res.status, status: res.status };
              return res.data;
            },
          },
          {
            signal: nativeController.signal,
            ...(exposedTo.length > 0 ? { exposedTo: [...exposedTo] } : {}),
          },
        ),
      ).catch(() => {});
      return () => nativeController.abort();
    } catch {
      return undefined;
    }
  }

  function selectTools(options?: WebMcpGetToolsOptions): WebMcpToolDescriptor[] {
    const requestedOrigins = options?.fromOrigins
      ? new Set(assertTrustworthyOrigins(options.fromOrigins, 'fromOrigins'))
      : null;
    const selfOrigin = currentDocumentOrigin();

    return [...tools.values()]
      .filter((entry) => {
        if (!entry.origin || (selfOrigin && entry.origin === selfOrigin)) {
          return true;
        }
        if (!requestedOrigins || !requestedOrigins.has(entry.origin)) {
          return false;
        }
        if (selfOrigin && entry.exposedTo.length > 0 && !entry.exposedTo.includes(selfOrigin)) {
          return false;
        }
        return true;
      })
      .map(toPublicDescriptor)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function registerInternal(
    tool: WebMcpToolDefinition,
    options: WebMcpRegisterOptions = {},
  ): WebMcpRegistrationHandle {
    const validatedExposedTo = assertTrustworthyOrigins(options.exposedTo, 'exposedTo');
    if (options.signal?.aborted) {
      return { unregister() {} };
    }

    const previous = tools.get(tool.name);
    previous?.cleanupNative?.();

    const annotations = normalizeWebMcpAnnotations(tool.annotations);
    const token = Symbol(tool.name);
    const cleanupNative = syncNativeDocumentModelContext(
      tool,
      annotations,
      validatedExposedTo,
      options.signal,
    );
    tools.set(tool.name, {
      def: tool,
      annotations,
      exposedTo: validatedExposedTo,
      origin: tool.origin,
      token,
      ...(cleanupNative ? { cleanupNative } : {}),
    });
    emitToolChange();

    const unregister = () => {
      const current = tools.get(tool.name);
      if (!current || current.token !== token) return;
      current.cleanupNative?.();
      tools.delete(tool.name);
      emitToolChange();
    };

    options.signal?.addEventListener('abort', unregister, { once: true });
    return { unregister };
  }

  const modelContext: W3cModelContext & { __svadminShim: true } = Object.assign(eventTarget, {
    __svadminShim: true as const,

    async registerTool(tool: WebMcpToolDefinition, options?: WebMcpRegisterOptions): Promise<void> {
      registerInternal(tool, options);
    },

    async getTools(options?: WebMcpGetToolsOptions): Promise<WebMcpRegisteredTool[]> {
      return selectTools(options);
    },

    async executeTool(
      toolOrName: WebMcpRegisteredTool | { readonly name: string } | string,
      inputObject?: Record<string, unknown> | string,
      options: WebMcpExecuteToolOptions = {},
    ): Promise<string> {
      if (options.signal?.aborted) {
        throw createAbortError(options.signal);
      }
      const toolName = typeof toolOrName === 'string' ? toolOrName : toolOrName?.name;
      if (!toolName || typeof toolName !== 'string') {
        throw new TypeError('executeTool() requires a RegisteredTool descriptor or tool name.');
      }
      const cleanArgs = parseAndValidateExecuteInput(inputObject);
      const entry = tools.get(toolName);
      if (!entry) {
        throw new Error(`Tool '${toolName}' is not registered in document.modelContext.`);
      }

      const inlineConfirmed = cleanArgs['__userConfirmed'] === true;
      const confirmed = options.userConfirmed === true || inlineConfirmed;
      if (
        (entry.annotations.requiresConfirmation ||
          entry.annotations.consequentialHint ||
          entry.annotations.destructiveHint) &&
        !confirmed
      ) {
        return JSON.stringify({
          ok: false,
          status: 'confirmation_required',
          tool: toolName,
          annotations: entry.annotations,
          error: `Tool '${toolName}' requires explicit user confirmation before execution.`,
        });
      }

      const forwardArgs: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(cleanArgs)) {
        if (k === '__userConfirmed') continue;
        forwardArgs[k] = v;
      }
      const callSignal = options.signal;
      const execController = new AbortController();
      const onOuterAbort = () => execController.abort(callSignal?.reason);
      callSignal?.addEventListener('abort', onOuterAbort, { once: true });

      try {
        const execPromise = Promise.resolve(
          entry.def.execute(forwardArgs, {
            signal: execController.signal,
            userConfirmed: confirmed,
          }),
        );
        const result = callSignal
          ? await Promise.race([
              execPromise,
              new Promise<never>((_, reject) => {
                if (callSignal.aborted) {
                  reject(createAbortError(callSignal));
                  return;
                }
                callSignal.addEventListener(
                  'abort',
                  () => reject(createAbortError(callSignal)),
                  { once: true },
                );
              }),
            ])
          : await execPromise;
        return JSON.stringify(result ?? null);
      } finally {
        callSignal?.removeEventListener('abort', onOuterAbort);
      }
    },
  });

  const bridge: SvadminAgentBridge = {
    version: '2026-11',
    modelContext,

    listTools(options?: WebMcpGetToolsOptions): WebMcpToolDescriptor[] {
      return selectTools(options);
    },

    getTools(options?: WebMcpGetToolsOptions): Promise<WebMcpRegisteredTool[]> {
      return modelContext.getTools(options);
    },

    getTool(name: string): WebMcpToolDescriptor | undefined {
      const found = tools.get(name);
      return found ? toPublicDescriptor(found) : undefined;
    },

    registerTool(
      tool: WebMcpToolDefinition,
      options: WebMcpRegisterOptions = {},
    ): WebMcpRegistrationHandle {
      return registerInternal(tool, options);
    },

    unregisterTool(name: string): boolean {
      const existing = tools.get(name);
      if (!existing) return false;
      existing.cleanupNative?.();
      const deleted = tools.delete(name);
      if (deleted) emitToolChange();
      return deleted;
    },

    executeTool(toolOrName, inputObject, options): Promise<string> {
      return modelContext.executeTool(toolOrName, inputObject, options);
    },

    async callTool(
      name: string,
      args: Record<string, unknown> = {},
      context: WebMcpCallOptions = {},
    ): Promise<WebMcpCallResult> {
      if (context.signal?.aborted) {
        return {
          ok: false,
          status: 'error',
          tool: name,
          error: 'Tool invocation was aborted.',
        };
      }
      const entry = tools.get(name);
      if (!entry) {
        return {
          ok: false,
          status: 'not_found',
          tool: name,
          error: `Unknown page tool: ${name}`,
        };
      }

      const inlineConfirmed = args['__userConfirmed'] === true;
      const confirmed = context.userConfirmed === true || inlineConfirmed;

      if (
        (entry.annotations.requiresConfirmation ||
          entry.annotations.consequentialHint ||
          entry.annotations.destructiveHint) &&
        !confirmed
      ) {
        return {
          ok: false,
          status: 'confirmation_required',
          tool: name,
          annotations: { ...entry.annotations },
          error: `Tool '${name}' mutates state and requires explicit user confirmation before execution.`,
        };
      }

      const sanitizedArgs: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(args)) {
        if (k === '__userConfirmed' || DANGEROUS_OBJECT_KEYS.has(k)) continue;
        sanitizedArgs[k] = v;
      }

      const execController = new AbortController();
      const onOuterAbort = () => execController.abort(context.signal?.reason);
      context.signal?.addEventListener('abort', onOuterAbort, { once: true });

      try {
        const data = await entry.def.execute(sanitizedArgs, {
          signal: execController.signal,
          userConfirmed: confirmed,
        });
        return {
          ok: true,
          status: 'executed',
          tool: name,
          data,
          annotations: { ...entry.annotations },
        };
      } catch (err) {
        return {
          ok: false,
          status: 'error',
          tool: name,
          error: err instanceof Error ? err.message : String(err),
          annotations: { ...entry.annotations },
        };
      } finally {
        context.signal?.removeEventListener('abort', onOuterAbort);
      }
    },

    clear(): void {
      const hadTools = tools.size > 0;
      for (const entry of tools.values()) {
        entry.cleanupNative?.();
      }
      tools.clear();
      if (hadTools) emitToolChange();
    },
  };

  return bridge;
}

const GLOBAL_BRIDGE_KEY = '__SVADMIN_AGENT__';

/**
 * Resolves (and lazily installs in browser globals) the singleton SVAdmin Agent Bridge
 * along with a 100% W3C-compliant `document.modelContext` shim when native WebMCP is absent.
 */
export function getSvadminAgentBridge(): SvadminAgentBridge {
  const host = globalThis as Record<string, unknown>;
  const existing = host[GLOBAL_BRIDGE_KEY] as SvadminAgentBridge | undefined;
  if (existing && typeof existing.registerTool === 'function' && existing.modelContext) {
    ensureDocumentModelContextShim(existing);
    return existing;
  }
  const created = createSvadminAgentRegistry();
  host[GLOBAL_BRIDGE_KEY] = created;
  ensureDocumentModelContextShim(created);
  return created;
}

function ensureDocumentModelContextShim(bridge: SvadminAgentBridge): void {
  if (typeof document === 'undefined') return;
  const docObj = document as unknown as Record<string, unknown>;
  if (docObj['modelContext'] !== undefined) return;

  try {
    Object.defineProperty(document, 'modelContext', {
      value: bridge.modelContext,
      configurable: true,
      enumerable: false,
      writable: true,
    });
  } catch {
    // Ignore read-only synthetic Document implementations.
  }
}

/** Registers a live page tool in `document.modelContext` and `window.__SVADMIN_AGENT__`. */
export function registerWebMcpTool(
  tool: WebMcpToolDefinition,
  options?: WebMcpRegisterOptions,
): WebMcpRegistrationHandle {
  return getSvadminAgentBridge().registerTool(tool, options);
}

function typeboxSchemaToWebMcpSchema(schema: TObject): WebMcpInputSchema {
  const raw = schema as unknown as {
    properties?: Record<string, Record<string, unknown>>;
    required?: string[];
  };
  const properties: Record<string, WebMcpPropertySchema> = {};
  for (const [key, prop] of Object.entries(raw.properties ?? {})) {
    const propType = typeof prop['type'] === 'string' ? prop['type'] : 'string';
    const description = typeof prop['description'] === 'string' ? prop['description'] : undefined;
    const enumValues = Array.isArray(prop['enum'])
      ? (prop['enum'] as (string | number | boolean)[])
      : Array.isArray(prop['anyOf'])
        ? (prop['anyOf'] as Array<Record<string, unknown>>)
            .map((item) => item['const'])
            .filter((v): v is string | number | boolean =>
              typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
        : undefined;
    properties[key] = {
      type: propType,
      ...(description ? { description } : {}),
      ...(enumValues && enumValues.length > 0 ? { enum: enumValues } : {}),
    };
  }
  return {
    type: 'object',
    properties,
    ...(Array.isArray(raw.required) && raw.required.length > 0 ? { required: [...raw.required] } : {}),
    additionalProperties: false,
  };
}

/** Adapts a TypeBox-validated `AdminTool` into a live W3C WebMCP page tool. */
export function registerAdminToolAsWebMcp<Schema extends TObject>(
  tool: AdminTool<Schema>,
  options: WebMcpRegisterOptions & { readonly resource?: string; readonly component?: string } = {},
): WebMcpRegistrationHandle {
  const projected = projectAdminToolSchema(tool);
  const readOnly = projected.readOnly === true;
  const destructive = projected.destructive === true;
  const requiresConfirmation = Boolean(projected.needsApproval || destructive || !readOnly);

  return registerWebMcpTool(
    {
      name: projected.name,
      description: projected.description,
      inputSchema: typeboxSchemaToWebMcpSchema(projected.parameters),
      annotations: {
        readOnlyHint: readOnly,
        consequentialHint: requiresConfirmation,
        destructiveHint: destructive,
        idempotentHint: readOnly,
        requiresConfirmation,
      },
      ...(options.resource ? { resource: options.resource } : {}),
      ...(options.component ? { component: options.component } : {}),
      execute: async (args) => executeAdminTool(tool, args),
    },
    options,
  );
}
