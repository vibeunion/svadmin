import type { SurfaceAgentMessage } from './agent.js';
import {
  createSurfaceCatalogManifest,
  selectSurfaceCatalog,
  SURFACE_AGENT_LIMITS,
} from './agent-contract.js';
import { buildSurfaceDslCallMap, SURFACE_DSL_FENCE_TAG, SURFACE_DSL_VERSION } from './dsl-lexer.js';
import type { JsonObject, JsonValue, SurfaceCatalog, SurfacePolicy, SurfaceResourcePolicy } from './types.js';

/**
 * 动态 Catalog 与 Resource Policy 按需裁剪及紧凑签名提示词编译器。
 *
 * 解决中后台数十个资源与大组件目录一次性注入 System Prompt 导致的 Token 膨胀问题，
 * 同时保证裁剪后的 `catalog` 与 `policy` 可直接用于运行时 `validateSurfaceSpec`。
 */
export interface SliceSurfaceContractOptions<TCatalog extends SurfaceCatalog = SurfaceCatalog> {
  readonly request: string;
  readonly catalog: TCatalog;
  readonly policy: SurfacePolicy;
  readonly activeResource?: string;
  readonly maxResources?: number;
  readonly maxWidgets?: number;
  readonly alwaysIncludeWidgets?: readonly string[];
}

export interface SlicedSurfaceContract<TCatalog extends SurfaceCatalog = SurfaceCatalog> {
  readonly catalog: Omit<TCatalog, 'widgets'> & { readonly widgets: readonly TCatalog['widgets'][number][] };
  readonly policy: SurfacePolicy;
  readonly selectedResources: readonly string[];
  readonly selectedWidgets: readonly string[];
}

function extractTokens(text: string): ReadonlySet<string> {
  const normalized = text.toLowerCase();
  const latin = normalized.match(/[a-z0-9_]{2,}/gu) ?? [];
  const cjk = normalized.match(/[\p{Script=Han}]{2,}/gu) ?? [];
  const cjkBigrams: string[] = [];
  for (const chunk of cjk) {
    for (let i = 0; i <= chunk.length - 2; i += 1) {
      cjkBigrams.push(chunk.slice(i, i + 2));
    }
  }
  return new Set([...latin, ...cjk, ...cjkBigrams]);
}

function scoreOverlap(haystack: string, queryLower: string, tokens: ReadonlySet<string>): number {
  const lower = haystack.toLowerCase();
  let score = 0;
  if (lower.length >= 2 && queryLower.includes(lower)) score += 6;
  for (const token of tokens) {
    if (lower.includes(token)) score += 2;
  }
  return score;
}

export function sliceSurfaceContractForIntent<TCatalog extends SurfaceCatalog>(
  options: SliceSurfaceContractOptions<TCatalog>,
): SlicedSurfaceContract<TCatalog> {
  const {
    request,
    catalog,
    policy,
    activeResource,
    maxResources = 6,
    maxWidgets = 10,
    alwaysIncludeWidgets = [],
  } = options;

  const queryLower = request.toLowerCase();
  const tokens = extractTokens(request);

  const resourceEntries = Object.entries(policy.resources);
  const scoredResources = resourceEntries.map(([name, rule], index) => {
    let score = 0;
    if (activeResource && name === activeResource) score += 100;
    score += scoreOverlap(name, queryLower, tokens) * 2;
    for (const field of rule.readFields) {
      score += scoreOverlap(field, queryLower, tokens);
    }
    return { name, rule, score, index };
  });

  scoredResources.sort((a, b) => (b.score - a.score) || (a.index - b.index));
  const boundedResourceCount = Math.max(1, Math.min(resourceEntries.length, Math.trunc(maxResources)));
  const chosenResources = scoredResources.slice(0, boundedResourceCount);
  const nextResources: Record<string, SurfaceResourcePolicy> = {};
  for (const entry of chosenResources) {
    nextResources[entry.name] = entry.rule;
  }

  const pinnedSet = new Set(alwaysIncludeWidgets);
  const hasGetOne = chosenResources.some((entry) => entry.rule.allowGetOne === true);
  const scoredWidgets = catalog.widgets.map((widget, index) => {
    let score = pinnedSet.has(widget.type) ? 100 : 0;
    // 默认优先保留至少一个列表类组件与一个指标类组件，确保常规后台问答开箱可用
    if (widget.dataKind === 'items' && index < 4) score += 4;
    if (widget.dataKind === 'scalar' && index < 4) score += 3;
    if (widget.dataKind === 'record' && !hasGetOne) score -= 50;
    score += scoreOverlap(widget.type, queryLower, tokens) * 2;
    if (widget.description) {
      score += scoreOverlap(widget.description, queryLower, tokens);
    }
    return { type: widget.type, dataKind: widget.dataKind, score, index };
  });

  scoredWidgets.sort((a, b) => (b.score - a.score) || (a.index - b.index));
  const boundedWidgetCount = Math.max(1, Math.min(catalog.widgets.length, Math.trunc(maxWidgets)));
  const chosenWidgetTypes = scoredWidgets
    .slice(0, boundedWidgetCount)
    .sort((a, b) => a.index - b.index)
    .map((item) => item.type);

  const slicedCatalog = selectSurfaceCatalog(catalog, chosenWidgetTypes);
  const slicedPolicy: SurfacePolicy = { resources: nextResources };

  return {
    catalog: slicedCatalog,
    policy: slicedPolicy,
    selectedResources: Object.keys(nextResources),
    selectedWidgets: chosenWidgetTypes,
  };
}

function summarizeJsonSchemaField(schema: JsonObject, depth = 0): string {
  if (depth > 3) return 'json';
  const constVal = schema['const'];
  if (constVal !== undefined) return JSON.stringify(constVal);
  const enumVals = schema['enum'];
  if (Array.isArray(enumVals) && enumVals.length > 0) {
    return enumVals.map((v) => JSON.stringify(v)).join('|');
  }
  const branches = schema['anyOf'] ?? schema['oneOf'];
  if (Array.isArray(branches) && branches.length > 0) {
    return branches
      .filter((b): b is JsonObject => Boolean(b && typeof b === 'object' && !Array.isArray(b)))
      .map((b) => summarizeJsonSchemaField(b, depth + 1))
      .join('|');
  }
  const kind = schema['type'];
  if (kind === 'string') return 'str';
  if (kind === 'integer') return 'int';
  if (kind === 'number') return 'num';
  if (kind === 'boolean') return 'bool';
  if (kind === 'null') return 'null';
  if (kind === 'array') {
    const items = schema['items'];
    if (items && typeof items === 'object' && !Array.isArray(items)) {
      return `${summarizeJsonSchemaField(items as JsonObject, depth + 1)}[]`;
    }
    return 'unknown[]';
  }
  if (kind === 'object') {
    const props = schema['properties'];
    if (!props || typeof props !== 'object' || Array.isArray(props)) return '{}';
    const req = new Set<string>(
      Array.isArray(schema['required'])
        ? (schema['required'] as JsonValue[]).filter((k): k is string => typeof k === 'string')
        : [],
    );
    const parts = Object.entries(props as Record<string, JsonValue>).map(([key, sub]) => {
      const opt = req.has(key) ? '' : '?';
      const subSummary = sub && typeof sub === 'object' && !Array.isArray(sub)
        ? summarizeJsonSchemaField(sub as JsonObject, depth + 1)
        : 'json';
      return `${key}${opt}:${subSummary}`;
    });
    return `{${parts.join(', ')}}`;
  }
  return 'json';
}

export interface CompactSurfaceDslPromptOptions {
  readonly presentation?: 'dsl' | 'chat';
  readonly resourceContext?: string;
}

/**
 * 生成紧凑签名版 `surface-dsl/v1` 提示词：用紧凑属性类型签名替代冗长的 JSON Schema 展开，
 * 在不降低任何运行时校验强度的前提下显著减少 System Prompt 输入 Token。
 */
export function buildCompactSurfaceDslMessages(
  request: string,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
  options: CompactSurfaceDslPromptOptions = {},
): readonly SurfaceAgentMessage[] {
  if (typeof request !== 'string' || request.trim().length === 0 || request.length > SURFACE_AGENT_LIMITS.maxRequestCharacters) {
    throw new Error('Surface DSL request must be non-empty and within the request character limit');
  }
  const manifest = createSurfaceCatalogManifest(catalog);
  const callMap = buildSurfaceDslCallMap(catalog);

  const widgetSignatures: string[] = [];
  for (const [callName, widgetType] of callMap.entries()) {
    const widget = manifest.widgets.find((item) => item.type === widgetType);
    if (!widget) continue;
    const bindSpec = widget.dataKind === 'none'
      ? 'null'
      : widget.dataKind === 'items'
        ? '{sourceId,pointer:"/items"}'
        : widget.dataKind === 'record'
          ? '{sourceId,pointer:""}'
          : '{sourceId,pointer:"/total"|"/field"}';
    const compactProps = summarizeJsonSchemaField(widget.propsSchema);
    const desc = widget.description ? ` // ${widget.description}` : '';
    widgetSignatures.push(`- ${callName}(id:str, props:${compactProps}, bind:${bindSpec}, span?:1..12)${desc}`);
  }

  const compactResources = Object.entries(policy.resources).map(([res, rule]) => {
    const read = rule.readFields.join(',');
    const filter = (rule.filterFields ?? []).join(',') || '-';
    const sort = (rule.sortFields ?? []).join(',') || '-';
    const one = rule.allowGetOne ? 'one:yes' : 'one:no';
    const max = rule.maxPageSize ?? 100;
    return `- ${res}: read=[${read}] filter=[${filter}] sort=[${sort}] ${one} maxPage=${max}`;
  });

  const modeRule = options.presentation === 'chat'
    ? `Reply in concise prose first, then output one \`\`\`${SURFACE_DSL_FENCE_TAG} block.`
    : 'Output ONLY surface-dsl/v1 lines (no Markdown fences or prose).';

  const systemContent = [
    `[svadmin ${SURFACE_DSL_VERSION} compact]`,
    modeRule,
    'Line 1 MUST be: root = Surface(surfaceId, title, [srcRefs], [widgetRefs], "md")',
    'Source line: s1 = Source({"id":"s1","type":"resource-list","resource":"...","pageSize":10})',
    'Refusal line: root = CannotFulfill("unsupported_request"|"insufficient_permissions"|"insufficient_context", "reason")',
    'Use double-quoted JSON keys/strings; no nested calls, expressions, HTML, CSS, URLs, or mutations.',
    `Widgets (catalog=${manifest.catalogVersion}):\n${widgetSignatures.join('\n')}`,
    `Authorized resources:\n${compactResources.join('\n') || '(none)'}`,
    ...(options.resourceContext ? [`Context:\n${options.resourceContext}`] : []),
  ].join('\n');

  if (systemContent.length > SURFACE_AGENT_LIMITS.maxContractCharacters) {
    throw new Error('Compact Surface DSL prompt exceeds contract character limit');
  }

  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: request },
  ];
}
