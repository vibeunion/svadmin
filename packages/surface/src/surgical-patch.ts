/**
 * `@svadmin/surface` 手术刀式局部画布协同引擎（Point-and-Ask `@widget:<id>` 上下文拾取、局部增量 Patch 与多版本检查点回滚）。
 *
 * 允许用户在生成式画布中点选单个组件（注入 `@widget:<id>` 引用芯片），由 Agent 仅返回目标节点的局部变更，
 * 在保持其余所有组件 DOM 实例、容器嵌套关系与 `$params` 筛选状态零闪烁的前提下，完成 Fail-Closed RBAC 校验与版本回退。
 */
import type {
  JsonObject,
  SurfaceCatalog,
  SurfaceDataSource,
  SurfacePolicy,
  SurfaceSpec,
  SurfaceValidationIssue,
  SurfaceWidget,
} from './types.js';
import { validateSurfaceSpec } from './validation.js';

const WIDGET_MENTION_RE = /@widget:([A-Za-z][A-Za-z0-9_-]{0,63})/gu;

export interface SurfaceWidgetInspectPayload {
  readonly widgetId: string;
  readonly widgetType: string;
  readonly mentionToken: `@widget:${string}`;
  readonly widget: SurfaceWidget;
}

export interface ExtractedWidgetMentions {
  readonly widgetIds: readonly string[];
  readonly cleanedPrompt: string;
}

export interface SurgicalWidgetContextPacket {
  readonly surfaceId: string;
  readonly targetWidget: SurfaceWidget;
  readonly boundSource?: SurfaceDataSource;
  readonly parentContainerId?: string;
  readonly siblingWidgetIds: readonly string[];
}

export interface SurfaceSurgicalWidgetPatch {
  readonly targetWidgetId: string;
  /** 替换组件类型（如把 `funnel-chart` 局部替换为 `dual-axes-chart`）。 */
  readonly nextType?: string;
  /** 完整替换或局部合并的组件 `props`；当 `replaceProps === true` 时整块替换 `props`（适合跨组件类型切换）。 */
  readonly props?: JsonObject;
  readonly replaceProps?: boolean;
  readonly binding?: SurfaceWidget['binding'] | null;
  readonly placement?: SurfaceWidget['placement'];
  readonly visibleWhen?: SurfaceWidget['visibleWhen'] | null;
  /** 可选同步新增或更新的数据源。 */
  readonly upsertSource?: SurfaceDataSource;
}

export type SurfaceSurgicalPatchResult =
  | {
      readonly ok: true;
      readonly spec: SurfaceSpec;
      readonly targetWidgetId: string;
      readonly previousWidget: SurfaceWidget;
      readonly updatedWidget: SurfaceWidget;
    }
  | {
      readonly ok: false;
      readonly code: 'widget_not_found' | 'validation_failed';
      readonly message: string;
      readonly issues: readonly SurfaceValidationIssue[];
    };

export interface SurfaceCheckpointEntry {
  readonly id: string;
  readonly revision: number;
  readonly label: string;
  readonly targetWidgetId?: string;
  readonly createdAt: string;
  readonly spec: SurfaceSpec;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function formatWidgetMentionToken(widgetId: string): `@widget:${string}` {
  return `@widget:${widgetId}`;
}

/**
 * 从用户自然语言输入中提取所有 `@widget:<id>` 点选引用标识。
 */
export function extractWidgetMentions(promptText: string): ExtractedWidgetMentions {
  const seen = new Set<string>();
  for (const match of promptText.matchAll(WIDGET_MENTION_RE)) {
    const id = match[1];
    if (id) seen.add(id);
  }
  const cleanedPrompt = promptText.replace(WIDGET_MENTION_RE, '').replace(/\s{2,}/gu, ' ').trim();
  return {
    widgetIds: [...seen],
    cleanedPrompt,
  };
}

function findParentContainerId(spec: SurfaceSpec, targetId: string): string | undefined {
  for (const w of spec.widgets) {
    const p = w.props;
    if (w.type === 'tabs-container' && Array.isArray(p['tabs'])) {
      for (const tab of p['tabs']) {
        if (
          tab &&
          typeof tab === 'object' &&
          Array.isArray((tab as Record<string, unknown>)['widgetIds']) &&
          ((tab as Record<string, unknown>)['widgetIds'] as unknown[]).includes(targetId)
        ) {
          return w.id;
        }
      }
    }
    if (w.type === 'collapse-container' && Array.isArray(p['panels'])) {
      for (const panel of p['panels']) {
        if (
          panel &&
          typeof panel === 'object' &&
          Array.isArray((panel as Record<string, unknown>)['widgetIds']) &&
          ((panel as Record<string, unknown>)['widgetIds'] as unknown[]).includes(targetId)
        ) {
          return w.id;
        }
      }
    }
    if (w.type === 'split-container') {
      const left = Array.isArray(p['leftWidgetIds']) ? (p['leftWidgetIds'] as unknown[]) : [];
      const right = Array.isArray(p['rightWidgetIds']) ? (p['rightWidgetIds'] as unknown[]) : [];
      if (left.includes(targetId) || right.includes(targetId)) return w.id;
    }
  }
  return undefined;
}

/**
 * 为 `@widget:<id>` 点选生成最小化局部上下文包，避免向大模型发送整张复杂画布的冗余 JSON。
 */
export function buildSurgicalWidgetContext(
  spec: SurfaceSpec,
  widgetId: string,
): SurgicalWidgetContextPacket | null {
  const targetWidget = spec.widgets.find((w) => w.id === widgetId);
  if (!targetWidget) return null;
  const boundSource = targetWidget.binding
    ? spec.dataSources.find((s) => s.id === targetWidget.binding?.sourceId)
    : undefined;
  const parentContainerId = findParentContainerId(spec, widgetId);

  return {
    surfaceId: spec.surfaceId,
    targetWidget: deepClone(targetWidget),
    ...(boundSource !== undefined ? { boundSource: deepClone(boundSource) } : {}),
    ...(parentContainerId !== undefined ? { parentContainerId } : {}),
    siblingWidgetIds: spec.widgets.filter((w) => w.id !== widgetId).map((w) => w.id),
  };
}

/**
 * 对指定 `targetWidgetId` 执行手术刀式原地增量更新，保持组件在栅格与父级容器中的顺序位置完全不变，
 * 并强制经过 `validateSurfaceSpec` + `SurfacePolicy` RBAC 白名单闭环校验（Fail-Closed）。
 */
export function applySurfaceSurgicalPatch(options: {
  readonly baseSpec: SurfaceSpec;
  readonly patch: SurfaceSurgicalWidgetPatch;
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
}): SurfaceSurgicalPatchResult {
  const { baseSpec, patch, catalog, policy } = options;
  const targetIdx = baseSpec.widgets.findIndex((w) => w.id === patch.targetWidgetId);
  const existing = targetIdx >= 0 ? baseSpec.widgets[targetIdx] : undefined;

  if (!existing) {
    return {
      ok: false,
      code: 'widget_not_found',
      message: `Target widget "${patch.targetWidgetId}" was not found in surface "${baseSpec.surfaceId}"`,
      issues: [],
    };
  }

  const nextType = patch.nextType ?? existing.type;
  const shouldReplaceProps = patch.replaceProps === true || nextType !== existing.type;
  const nextProps: JsonObject =
    patch.props === undefined
      ? deepClone(existing.props)
      : shouldReplaceProps
        ? deepClone(patch.props)
        : { ...deepClone(existing.props), ...deepClone(patch.props) };

  const candidateWidget: SurfaceWidget = {
    id: existing.id,
    type: nextType,
    props: nextProps,
    ...(patch.binding === null
      ? {}
      : patch.binding !== undefined
        ? { binding: deepClone(patch.binding) }
        : existing.binding !== undefined
          ? { binding: deepClone(existing.binding) }
          : {}),
    ...(patch.placement !== undefined
      ? { placement: deepClone(patch.placement) }
      : existing.placement !== undefined
        ? { placement: deepClone(existing.placement) }
        : {}),
    ...(patch.visibleWhen === null
      ? {}
      : patch.visibleWhen !== undefined
        ? { visibleWhen: deepClone(patch.visibleWhen) }
        : existing.visibleWhen !== undefined
          ? { visibleWhen: deepClone(existing.visibleWhen) }
          : {}),
  };

  const nextWidgets = baseSpec.widgets.map((w, idx) =>
    idx === targetIdx ? candidateWidget : deepClone(w),
  );

  let nextSources = baseSpec.dataSources.map((s) => deepClone(s));
  if (patch.upsertSource !== undefined) {
    const sIdx = nextSources.findIndex((s) => s.id === patch.upsertSource?.id);
    if (sIdx >= 0) nextSources[sIdx] = deepClone(patch.upsertSource);
    else nextSources = [...nextSources, deepClone(patch.upsertSource)];
  }

  const candidateSpec: SurfaceSpec = {
    ...deepClone(baseSpec),
    dataSources: nextSources,
    widgets: nextWidgets,
  };

  const validation = validateSurfaceSpec(candidateSpec, catalog, policy);
  if (!validation.ok) {
    return {
      ok: false,
      code: 'validation_failed',
      message: validation.issues.map((i) => `${i.code} at ${i.path}: ${i.message}`).join('; '),
      issues: validation.issues,
    };
  }

  const validatedWidget = validation.value.widgets[targetIdx] ?? candidateWidget;
  return {
    ok: true,
    spec: validation.value,
    targetWidgetId: existing.id,
    previousWidget: deepClone(existing),
    updatedWidget: deepClone(validatedWidget),
  };
}

/**
 * 轻量不可变画布版本检查点时间轴，支持多轮局部 AI 修改后的任意节点一键无损回退。
 */
export function createSurfaceCheckpointTimeline(initialSpec: SurfaceSpec, initialLabel = 'Initial Canvas') {
  let entries: SurfaceCheckpointEntry[] = [
    {
      id: 'cp-0',
      revision: 0,
      label: initialLabel,
      createdAt: new Date().toISOString(),
      spec: deepClone(initialSpec),
    },
  ];
  let cursor = 0;

  return {
    get checkpoints(): readonly SurfaceCheckpointEntry[] {
      return entries;
    },
    get currentIndex(): number {
      return cursor;
    },
    get current(): SurfaceCheckpointEntry {
      return entries[cursor] ?? (entries[0] as SurfaceCheckpointEntry);
    },
    get canUndo(): boolean {
      return cursor > 0;
    },
    get canRedo(): boolean {
      return cursor < entries.length - 1;
    },
    commit(nextSpec: SurfaceSpec, label: string, targetWidgetId?: string): SurfaceCheckpointEntry {
      const nextRev = (entries[entries.length - 1]?.revision ?? 0) + 1;
      const entry: SurfaceCheckpointEntry = {
        id: `cp-${nextRev}`,
        revision: nextRev,
        label,
        ...(targetWidgetId !== undefined ? { targetWidgetId } : {}),
        createdAt: new Date().toISOString(),
        spec: deepClone(nextSpec),
      };
      entries = [...entries.slice(0, cursor + 1), entry];
      cursor = entries.length - 1;
      return entry;
    },
    rollbackTo(checkpointId: string): SurfaceCheckpointEntry | null {
      const idx = entries.findIndex((item) => item.id === checkpointId);
      if (idx < 0) return null;
      cursor = idx;
      return entries[cursor] ?? null;
    },
    undo(): SurfaceCheckpointEntry | null {
      if (cursor <= 0) return null;
      cursor -= 1;
      return entries[cursor] ?? null;
    },
    redo(): SurfaceCheckpointEntry | null {
      if (cursor >= entries.length - 1) return null;
      cursor += 1;
      return entries[cursor] ?? null;
    },
  };
}
