/**
 * Command-First 领域动作契约（零 DOM、零 Node 依赖，兼容 `"types": []` 严格微内核）。
 *
 * 在传统 CRUD 之外提供一等公民的 Domain Action 抽象：
 * - TypeBox 闭集入参/出参校验；
 * - 确定性 64-bit FNV-1a 规范化摘要；
 * - Dry-Run 预演模式（不写入幂等账本）；
 * - 人工审批挂起（Human-in-the-loop `pending_approval`）与摘要校验放行；
 * - 幂等键重放（`replayed`）与参数篡改冲突拦截（`409 IDEMPOTENCY_CONFLICT`）；
 * - 乐观更新 apply / 异常自动 rollback 与审计溯源元数据（provenance）。
 */
import type { TObject, TSchema } from 'typebox';
import {
  safeCommandDiagnostic,
  type CommandDiagnostics,
  type CommandErrorDiagnostics,
  type CommandInput,
  type CommandOutput,
} from './command-contract';
import { snapshotPlainData } from './plain-data';
import { closeContractSchema, type SafeSchema } from './resource-contract';
import { checkExact } from './schema-validation';
import { HttpError } from './types';

const brand: unique symbol = Symbol('DomainActionContract');

export interface DomainActionContract<I extends TObject = TObject, O extends TSchema = TSchema> {
  readonly name: string;
  readonly resource?: string | undefined;
  readonly idempotent: boolean;
  readonly supportsDryRun: boolean;
  readonly requiresApproval: boolean;
  readonly [brand]: { input: I; output: O };
}

export interface DomainActionConfig<I extends TObject, O extends TSchema> {
  readonly resource?: string | undefined;
  readonly input: I & SafeSchema<I>;
  readonly output: O & SafeSchema<O>;
  readonly idempotent?: boolean | undefined;
  readonly supportsDryRun?: boolean | undefined;
  readonly requiresApproval?: boolean | undefined;
  readonly diagnostics?: CommandDiagnostics | undefined;
}

export interface DomainActionApprovalGrant {
  readonly ticketId: string;
  readonly inputDigest: string;
  readonly approvedBy: string;
  readonly approvedAt?: string | undefined;
}

export interface DomainActionRequest<I extends TObject> {
  readonly input: CommandInput<I>;
  readonly mode?: 'execute' | 'dry-run' | undefined;
  readonly idempotencyKey?: string | undefined;
  readonly actor?: string | undefined;
  readonly traceId?: string | undefined;
  readonly approvalGrant?: DomainActionApprovalGrant | undefined;
}

export interface DomainActionProvenance {
  readonly actionName: string;
  readonly resource?: string | undefined;
  readonly inputDigest: string;
  readonly idempotencyKey?: string | undefined;
  readonly actor?: string | undefined;
  readonly traceId?: string | undefined;
  readonly executedAt: string;
  readonly mode: 'execute' | 'dry-run';
}

export interface DomainActionContext {
  readonly mode: 'execute' | 'dry-run';
  readonly inputDigest: string;
  readonly idempotencyKey?: string | undefined;
  readonly actor?: string | undefined;
  readonly traceId?: string | undefined;
  readonly approvalGrant?: DomainActionApprovalGrant | undefined;
}

export type DomainActionHandler<I extends TObject, O extends TSchema> = (
  input: CommandInput<I>,
  context: DomainActionContext,
) => Promise<CommandOutput<O>> | CommandOutput<O>;

export interface IdempotencyRecord {
  readonly inputDigest: string;
  readonly output: unknown;
  readonly provenance: DomainActionProvenance;
}

export interface DomainActionIdempotencyStore {
  get(key: string): IdempotencyRecord | undefined;
  set(key: string, record: IdempotencyRecord): void;
}

export interface DomainActionOptimisticHook<TToken = unknown> {
  apply(): TToken;
  rollback(token: TToken): void;
}

export interface ExecuteDomainActionOptions<TToken = unknown> {
  readonly idempotencyStore?: DomainActionIdempotencyStore | undefined;
  readonly optimistic?: DomainActionOptimisticHook<TToken> | undefined;
  readonly now?: (() => string) | undefined;
}

export type DomainActionOutcome<O extends TSchema> =
  | {
    readonly status: 'committed';
    readonly data: CommandOutput<O>;
    readonly provenance: DomainActionProvenance;
  }
  | {
    readonly status: 'replayed';
    readonly data: CommandOutput<O>;
    readonly provenance: DomainActionProvenance;
  }
  | {
    readonly status: 'dry_run';
    readonly data: CommandOutput<O>;
    readonly provenance: DomainActionProvenance;
  }
  | {
    readonly status: 'pending_approval';
    readonly approvalTicketId: string;
    readonly inputDigest: string;
    readonly provenance: DomainActionProvenance;
  };

interface InternalDefinition {
  readonly name: string;
  readonly resource: string | undefined;
  readonly input: TObject;
  readonly output: TSchema;
  readonly idempotent: boolean;
  readonly supportsDryRun: boolean;
  readonly requiresApproval: boolean;
  readonly diagnostics: CommandErrorDiagnostics | undefined;
}

const definitions = new WeakMap<DomainActionContract, InternalDefinition>();

function canonicalizeValue(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeValue(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const entries = keys
    .filter((key) => record[key] !== undefined)
    .map((key) => `${JSON.stringify(key)}:${canonicalizeValue(record[key])}`);
  return `{${entries.join(',')}}`;
}

/**
 * 纯 TypeScript 64-bit FNV-1a 规范化 JSON 摘要（零 Node `crypto` 依赖）。
 */
export function computeCanonicalJsonDigest(value: unknown): string {
  const canonical = canonicalizeValue(value);
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= BigInt(canonical.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * 创建内存态幂等账本（用于客户端/沙箱/单测；生产持久化可替换为 SQLite 或服务端存储）。
 */
export function createInMemoryIdempotencyStore(): DomainActionIdempotencyStore {
  const store = new Map<string, IdempotencyRecord>();
  return {
    get(key: string): IdempotencyRecord | undefined {
      return store.get(key);
    },
    set(key: string, record: IdempotencyRecord): void {
      store.set(key, record);
    },
  };
}

function definitionOf(action: DomainActionContract): InternalDefinition {
  const def = definitions.get(action);
  if (!def) {
    throw new HttpError('Use defineDomainAction to create a domain action contract', 400, undefined, {
      code: 'INVALID_DOMAIN_ACTION_CONTRACT',
    });
  }
  return def;
}

/**
 * 定义强类型领域动作契约。
 */
export function defineDomainAction<I extends TObject, O extends TSchema>(
  name: string,
  config: DomainActionConfig<I, O>,
): DomainActionContract<I, O> {
  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new HttpError('Domain action requires a non-empty name', 400, undefined, {
      code: 'INVALID_DOMAIN_ACTION_CONTRACT',
    });
  }
  const closedInput = closeContractSchema(config.input);
  const closedOutput = closeContractSchema(config.output);
  const action = Object.freeze({
    name: trimmedName,
    ...(config.resource !== undefined ? { resource: config.resource } : {}),
    idempotent: config.idempotent ?? true,
    supportsDryRun: config.supportsDryRun ?? false,
    requiresApproval: config.requiresApproval ?? false,
    [brand]: { input: config.input, output: config.output },
  }) as DomainActionContract<I, O>;

  definitions.set(action as DomainActionContract, {
    name: trimmedName,
    resource: config.resource,
    input: closedInput,
    output: closedOutput,
    idempotent: config.idempotent ?? true,
    supportsDryRun: config.supportsDryRun ?? false,
    requiresApproval: config.requiresApproval ?? false,
    diagnostics: config.diagnostics?.safe,
  });
  return action;
}

function validateInput<I extends TObject>(def: InternalDefinition, raw: unknown): CommandInput<I> {
  try {
    const snap = snapshotPlainData(raw);
    if (typeof snap === 'object' && snap !== null && !Array.isArray(snap) && checkExact(def.input, snap)) {
      return snap as CommandInput<I>;
    }
  } catch {
    // Do not leak submitted payloads inside validation error messages.
  }
  throw new HttpError('Invalid domain action input', 422, undefined, {
    code: 'INVALID_DOMAIN_ACTION_INPUT',
  });
}

function validateOutput<O extends TSchema>(def: InternalDefinition, raw: unknown): CommandOutput<O> {
  try {
    const snap = snapshotPlainData(raw);
    if (checkExact(def.output, snap)) {
      return snap as CommandOutput<O>;
    }
  } catch {
    // Do not retain invalid outputs or trigger untrusted getters.
  }
  throw new HttpError('Invalid domain action output', 502, undefined, {
    code: 'INVALID_DOMAIN_ACTION_OUTPUT',
  });
}

function clonePlainData<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => clonePlainData(item)) as unknown as T;
  }
  const cloned: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    cloned[key] = clonePlainData(entry);
  }
  return cloned as T;
}

/**
 * 执行领域动作，依次强制执行：输入校验、摘要计算、Dry-Run 分流、审批挂起与工单校验、幂等重放/冲突拦截、乐观回滚与输出校验。
 */
export async function executeDomainAction<I extends TObject, O extends TSchema, TToken = unknown>(
  action: DomainActionContract<I, O>,
  request: DomainActionRequest<I>,
  handler: DomainActionHandler<I, O>,
  options: ExecuteDomainActionOptions<TToken> = {},
): Promise<DomainActionOutcome<O>> {
  const def = definitionOf(action as DomainActionContract);
  const mode = request.mode ?? 'execute';
  const validatedInput = validateInput<I>(def, request.input);
  const inputDigest = computeCanonicalJsonDigest(validatedInput);
  const executedAt = options.now ? options.now() : new Date().toISOString();

  const provenance: DomainActionProvenance = Object.freeze({
    actionName: def.name,
    ...(def.resource !== undefined ? { resource: def.resource } : {}),
    inputDigest,
    ...(request.idempotencyKey !== undefined ? { idempotencyKey: request.idempotencyKey } : {}),
    ...(request.actor !== undefined ? { actor: request.actor } : {}),
    ...(request.traceId !== undefined ? { traceId: request.traceId } : {}),
    executedAt,
    mode,
  });

  if (mode === 'dry-run') {
    if (!def.supportsDryRun) {
      throw new HttpError(`Domain action "${def.name}" does not support dry-run`, 400, undefined, {
        code: 'DRY_RUN_NOT_SUPPORTED',
      });
    }
    const rawOutput = await handler(validatedInput, {
      mode,
      inputDigest,
      ...(request.idempotencyKey !== undefined ? { idempotencyKey: request.idempotencyKey } : {}),
      ...(request.actor !== undefined ? { actor: request.actor } : {}),
      ...(request.traceId !== undefined ? { traceId: request.traceId } : {}),
    });
    return { status: 'dry_run', data: validateOutput<O>(def, rawOutput), provenance };
  }

  if (def.requiresApproval) {
    const expectedTicketId = `apr_${def.name}_${inputDigest}`;
    const grant = request.approvalGrant;
    if (!grant) {
      return {
        status: 'pending_approval',
        approvalTicketId: expectedTicketId,
        inputDigest,
        provenance,
      };
    }
    if (
      grant.inputDigest !== inputDigest ||
      !grant.approvedBy.trim() ||
      !grant.ticketId.trim() ||
      grant.ticketId !== expectedTicketId
    ) {
      throw new HttpError('Approval grant ticket, digest, or approver does not match action input', 403, undefined, {
        code: 'APPROVAL_DIGEST_MISMATCH',
      });
    }
  }

  const store = options.idempotencyStore;
  const hasIdempotencyKey = typeof request.idempotencyKey === 'string' && request.idempotencyKey.trim().length > 0;
  const storageKey =
    def.idempotent && store && hasIdempotencyKey
      ? `${def.name.length}:${def.name}:${request.idempotencyKey}`
      : undefined;
  if (store && storageKey) {
    const existing = store.get(storageKey);
    if (existing) {
      if (existing.inputDigest !== inputDigest) {
        throw new HttpError(
          `Idempotency key "${request.idempotencyKey}" reused with different input digest`,
          409,
          undefined,
          { code: 'IDEMPOTENCY_CONFLICT' },
        );
      }
      return {
        status: 'replayed',
        data: clonePlainData(existing.output) as CommandOutput<O>,
        provenance: clonePlainData(existing.provenance),
      };
    }
  }

  let optimisticToken: TToken | undefined;
  let optimisticApplied = false;
  if (options.optimistic) {
    optimisticToken = options.optimistic.apply();
    optimisticApplied = true;
  }

  try {
    const rawOutput = await handler(validatedInput, {
      mode,
      inputDigest,
      ...(request.idempotencyKey !== undefined ? { idempotencyKey: request.idempotencyKey } : {}),
      ...(request.actor !== undefined ? { actor: request.actor } : {}),
      ...(request.traceId !== undefined ? { traceId: request.traceId } : {}),
      ...(request.approvalGrant !== undefined ? { approvalGrant: request.approvalGrant } : {}),
    });
    const validatedOutput = validateOutput<O>(def, rawOutput);
    if (store && storageKey) {
      store.set(storageKey, {
        inputDigest,
        output: clonePlainData(validatedOutput),
        provenance: clonePlainData(provenance),
      });
    }
    return { status: 'committed', data: clonePlainData(validatedOutput), provenance };
  } catch (error) {
    if (optimisticApplied && options.optimistic) {
      options.optimistic.rollback(optimisticToken as TToken);
    }
    if (error instanceof HttpError && error.code === 'INVALID_DOMAIN_ACTION_OUTPUT') {
      throw error;
    }
    const diagnostic = safeCommandDiagnostic(error, def.diagnostics);
    const statusCode = error instanceof HttpError ? error.statusCode : 502;
    const fallbackCode =
      error instanceof HttpError && typeof error.code === 'string' && error.code.length > 0
        ? error.code
        : 'DOMAIN_ACTION_FAILED';
    throw new HttpError(
      diagnostic?.message ?? (error instanceof Error ? error.message : 'Domain action failed'),
      statusCode,
      undefined,
      {
        code: diagnostic?.code ?? fallbackCode,
        details: { actionName: def.name, inputDigest },
      },
    );
  }
}
