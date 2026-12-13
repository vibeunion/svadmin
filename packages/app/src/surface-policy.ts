import type {
  AccessControlProvider,
  CanParams,
  FieldDefinition,
  ResolvedAdminConfig,
  ResourceDefinition,
} from '@svadmin/core';

/**
 * 基于 `ResourceDefinition` 与 `AccessControlProvider`（支持 OpenFGA / Casbin / Cerbos 等）
 * 自动派生受权限裁剪的 `SurfacePolicy` 与模型资源字典提示词。
 *
 * 与 `@svadmin/surface` 保持零运行时循环依赖（结构类型完全兼容 `SurfacePolicy`），
 * 从源头阻止无权限资源、密码/OTP 敏感字段或非法枚举值进入 LLM 上下文。
 */
export interface AuthorizedSurfaceResourceRule {
  readonly readFields: readonly string[];
  readonly filterFields: readonly string[];
  readonly sortFields: readonly string[];
  readonly allowGetOne: boolean;
  readonly maxPageSize: number;
}

export interface AuthorizedSurfacePolicy {
  readonly resources: Readonly<Record<string, AuthorizedSurfaceResourceRule>>;
}

export interface AuthorizedResourceDictionaryEntry {
  readonly name: string;
  readonly label: string;
  readonly allowGetOne: boolean;
  readonly maxPageSize: number;
  readonly fields: readonly {
    readonly key: string;
    readonly label: string;
    readonly type: FieldDefinition['type'];
    readonly filterable: boolean;
    readonly sortable: boolean;
    readonly enumValues?: readonly (string | number)[];
  }[];
}

export interface AuthorizedSurfacePolicyResult {
  readonly policy: AuthorizedSurfacePolicy;
  readonly dictionary: readonly AuthorizedResourceDictionaryEntry[];
  readonly excludedResources: readonly string[];
}

export interface DeriveAuthorizedSurfacePolicyOptions {
  /** 应用资源列表，或 `resolveAdminConfig` / `createAdminApp` 产出的配置对象。 */
  readonly resources: readonly ResourceDefinition[] | Pick<ResolvedAdminConfig, 'resources' | 'providers'>;
  /** 可选显式传入 AccessControlProvider；若 `resources` 为 `ResolvedAdminConfig`，会自动回退读取其 `providers.accessControlProvider`。 */
  readonly accessControlProvider?: Pick<AccessControlProvider, 'can' | 'canMany'> | null;
  /** 可选启用字段级 `action: 'field'` 细粒度权限检查（默认 false，仅过滤敏感字段类型与显式回调）。 */
  readonly checkFieldPermissions?: boolean;
  /** 可选自定义字段级准入判断。 */
  readonly canAccessField?: (
    resource: string,
    field: FieldDefinition,
  ) => boolean | Promise<boolean>;
  /** 可选限定本次任务允许暴露的资源名白名单。 */
  readonly allowedResources?: readonly string[];
  /** 全局最大单页条数上限（默认 50，且硬上限不超过 100）。 */
  readonly defaultMaxPageSize?: number;
  /** 透传给 `AccessControlProvider.can` 的上下文元数据（如租户或角色上下文）。 */
  readonly meta?: Record<string, unknown>;
}

const SENSITIVE_FIELD_TYPES = new Set<FieldDefinition['type']>(['password', 'otp']);
const NON_SORTABLE_FIELD_TYPES = new Set<FieldDefinition['type']>([
  'json',
  'jsonCode',
  'array',
  'richtext',
  'markdown',
  'image',
  'images',
  'file',
  'transfer',
  'avatar',
]);
const DEFAULT_FILTERABLE_TYPES = new Set<FieldDefinition['type']>([
  'select',
  'multiselect',
  'boolean',
  'radio',
  'radioButton',
  'segmented',
  'status' as FieldDefinition['type'],
]);

function isResolvedConfig(
  input: DeriveAuthorizedSurfacePolicyOptions['resources'],
): input is Pick<ResolvedAdminConfig, 'resources' | 'providers'> {
  return !Array.isArray(input) && typeof input === 'object' && input !== null && 'resources' in input;
}

function extractEnumValues(field: FieldDefinition): readonly (string | number)[] | undefined {
  if (Array.isArray(field.options) && field.options.length > 0) {
    const values = field.options
      .filter((opt) => !opt.disabled && (typeof opt.value === 'string' || typeof opt.value === 'number'))
      .map((opt) => opt.value);
    if (values.length > 0) return values.slice(0, 32);
  }
  if (field.valueEnum) {
    const keys = field.valueEnum instanceof Map
      ? [...field.valueEnum.keys()].map((k) => (typeof k === 'number' ? k : String(k)))
      : Object.keys(field.valueEnum);
    if (keys.length > 0) return keys.slice(0, 32);
  }
  return undefined;
}

async function evaluateBatchCan(
  provider: Pick<AccessControlProvider, 'can' | 'canMany'>,
  checks: readonly CanParams[],
): Promise<readonly boolean[]> {
  if (checks.length === 0) return [];
  if (provider.canMany) {
    try {
      const results = await provider.canMany(checks);
      if (Array.isArray(results) && results.length === checks.length) {
        return results.map((res) => res?.can === true);
      }
    } catch {
      return checks.map(() => false);
    }
  }
  return Promise.all(
    checks.map(async (item) => {
      try {
        const res = await provider.can(item);
        return res?.can === true;
      } catch {
        return false;
      }
    }),
  );
}

/**
 * 从应用资源定义与权限提供器自动构建零越权 `SurfacePolicy` 与结构化字段字典。
 */
export async function deriveAuthorizedSurfacePolicy(
  options: DeriveAuthorizedSurfacePolicyOptions,
): Promise<AuthorizedSurfacePolicyResult> {
  const resourceList = isResolvedConfig(options.resources)
    ? options.resources.resources
    : options.resources;
  const acProvider = options.accessControlProvider !== undefined
    ? options.accessControlProvider
    : isResolvedConfig(options.resources)
      ? options.resources.providers.accessControlProvider
      : undefined;

  const whitelist = options.allowedResources ? new Set(options.allowedResources) : null;
  const defaultCap = Math.max(1, Math.min(100, Math.trunc(options.defaultMaxPageSize ?? 50)));

  const candidateResources: ResourceDefinition[] = [];
  const excludedResources: string[] = [];

  for (const resource of resourceList) {
    if (whitelist && !whitelist.has(resource.name)) {
      excludedResources.push(resource.name);
      continue;
    }
    candidateResources.push(resource);
  }

  const listAllowed = acProvider
    ? await evaluateBatchCan(
      acProvider,
      candidateResources.map((res): CanParams => ({
        resource: res.name,
        action: 'list',
        ...(options.meta === undefined ? {} : { meta: options.meta }),
      })),
    )
    : candidateResources.map(() => true);

  const showAllowed = acProvider
    ? await evaluateBatchCan(
      acProvider,
      candidateResources.map((res): CanParams => ({
        resource: res.name,
        action: 'show',
        ...(options.meta === undefined ? {} : { meta: options.meta }),
      })),
    )
    : candidateResources.map((res) => res.canShow !== false);

  const policyResources: Record<string, AuthorizedSurfaceResourceRule> = {};
  const dictionary: AuthorizedResourceDictionaryEntry[] = [];

  for (let i = 0; i < candidateResources.length; i += 1) {
    const resource = candidateResources[i];
    if (!resource) continue;
    if (!listAllowed[i]) {
      excludedResources.push(resource.name);
      continue;
    }

    const allowGetOne = (resource.canShow !== false) && Boolean(showAllowed[i]);
    const nonSensitiveFields = resource.fields.filter(
      (field) =>
        !SENSITIVE_FIELD_TYPES.has(field.type) &&
        !(field.showInList === false && field.showInShow === false),
    );

    const acFieldFlags = acProvider && options.checkFieldPermissions
      ? await evaluateBatchCan(
        acProvider,
        nonSensitiveFields.map((field): CanParams => ({
          resource: resource.name,
          action: 'field',
          params: { field: field.key },
          ...(options.meta === undefined ? {} : { meta: options.meta }),
        })),
      )
      : nonSensitiveFields.map(() => true);

    const readFields: string[] = [];
    const filterFields: string[] = [];
    const sortFields: string[] = [];
    const dictFields: AuthorizedResourceDictionaryEntry['fields'][number][] = [];

    for (let fIdx = 0; fIdx < nonSensitiveFields.length; fIdx += 1) {
      const field = nonSensitiveFields[fIdx];
      if (!field) continue;
      if (!acFieldFlags[fIdx]) continue;
      if (options.canAccessField) {
        const customAllowed = await options.canAccessField(resource.name, field);
        if (!customAllowed) continue;
      }

      readFields.push(field.key);
      const isFilterable =
        field.filterable === true ||
        field.searchable === true ||
        (field.filterable !== false && DEFAULT_FILTERABLE_TYPES.has(field.type));
      const isSortable =
        field.sortable === true ||
        (field.sortable !== false && !NON_SORTABLE_FIELD_TYPES.has(field.type));

      if (isFilterable) filterFields.push(field.key);
      if (isSortable) sortFields.push(field.key);

      const enumValues = extractEnumValues(field);
      dictFields.push({
        key: field.key,
        label: field.label,
        type: field.type,
        filterable: isFilterable,
        sortable: isSortable,
        ...(enumValues === undefined ? {} : { enumValues }),
      });
    }

    // 确保主键（默认 id）在可读字段中，除非被显式拦截
    const pk = resource.primaryKey ?? 'id';
    const hasPkField = resource.fields.some((f) => f.key === pk);
    if (!hasPkField && !readFields.includes(pk)) {
      readFields.unshift(pk);
      sortFields.unshift(pk);
    }

    if (readFields.length === 0) {
      excludedResources.push(resource.name);
      continue;
    }

    const resourceCap = resource.pageSize && Number.isSafeInteger(resource.pageSize) && resource.pageSize > 0
      ? Math.min(100, Math.max(resource.pageSize, defaultCap))
      : defaultCap;

    policyResources[resource.name] = {
      readFields,
      filterFields,
      sortFields,
      allowGetOne,
      maxPageSize: resourceCap,
    };

    dictionary.push({
      name: resource.name,
      label: resource.label,
      allowGetOne,
      maxPageSize: resourceCap,
      fields: dictFields,
    });
  }

  return {
    policy: { resources: policyResources },
    dictionary,
    excludedResources,
  };
}

export interface BuildAuthorizedSurfaceContextOptions {
  /** `deriveAuthorizedSurfacePolicy` 的返回结果。 */
  readonly authorized: Pick<AuthorizedSurfacePolicyResult, 'dictionary'>;
  /** 可选附加业务约束说明（例如默认时间口径或租户币种）。 */
  readonly notes?: readonly string[];
}

/**
 * 将已按权限过滤的资源字典格式化为高信噪比、低 Token 的模型上下文文本，
 * 可直接传入 `@svadmin/surface` 的 `buildSurfaceDslMessages(..., { resourceContext })`。
 */
export function buildAuthorizedSurfaceContextPrompt(
  options: BuildAuthorizedSurfaceContextOptions,
): string {
  const { dictionary } = options.authorized;
  if (dictionary.length === 0) {
    return 'No authorized admin resources are available for the current actor.';
  }

  const lines = dictionary.map((res) => {
    const fieldSummaries = res.fields.map((field) => {
      const flags = [
        field.filterable ? 'F' : '',
        field.sortable ? 'S' : '',
      ].filter(Boolean).join('');
      const flagText = flags ? `[${flags}]` : '';
      const enumText = field.enumValues && field.enumValues.length > 0
        ? `=${JSON.stringify(field.enumValues)}`
        : '';
      return `${field.key}(${field.type}${flagText}${enumText} "${field.label}")`;
    });
    return `- ${res.name} ("${res.label}", getOne=${res.allowGetOne}, maxPageSize=${res.maxPageSize}): ${fieldSummaries.join(', ')}`;
  });

  const header = 'Authorized resources (legend: [F]=filterable, [S]=sortable, =[...]=exact allowed enum values):';
  const notesBlock = options.notes && options.notes.length > 0
    ? `\nDomain notes:\n${options.notes.map((note) => `- ${note}`).join('\n')}`
    : '';
  return `${header}\n${lines.join('\n')}${notesBlock}`;
}
