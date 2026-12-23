import type { SchemaFormLayoutType } from './components/auto-form-values.js';
import type { BetaSchemaColumn, BetaSchemaStepConfig } from './components/beta-schema-helpers.js';

export type CanonicalBetaSchemaLayoutType =
  | 'Form'
  | 'ModalForm'
  | 'DrawerForm'
  | 'StepsForm'
  | 'QueryFilter'
  | 'LightFilter';

export const BETA_SCHEMA_LAYOUT_TYPES: readonly CanonicalBetaSchemaLayoutType[] = [
  'Form',
  'ModalForm',
  'DrawerForm',
  'StepsForm',
  'QueryFilter',
  'LightFilter',
] as const;

export interface BetaSchemaLayoutColumn extends BetaSchemaColumn {
  stepIndex?: number | undefined;
  resizable?: boolean | undefined;
  minWidth?: number | undefined;
  maxWidth?: number | undefined;
}

export interface BetaSchemaLayoutStep extends BetaSchemaStepConfig {
  columns?: readonly BetaSchemaLayoutColumn[] | undefined;
  fields?: readonly string[] | undefined;
}

export interface NormalizeBetaSchemaLayoutOptions {
  layoutType?: SchemaFormLayoutType | undefined;
  columns: readonly BetaSchemaLayoutColumn[] | readonly (readonly BetaSchemaLayoutColumn[])[];
  steps?: readonly BetaSchemaLayoutStep[] | undefined;
}

export interface NormalizedBetaSchemaLayout {
  layoutType: CanonicalBetaSchemaLayoutType;
  columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[];
  steps?: readonly BetaSchemaStepConfig[] | undefined;
  isOverlay: boolean;
  isSteps: boolean;
  isFilter: boolean;
}

export function resolveBetaSchemaLayoutType(
  layoutType: SchemaFormLayoutType | string | undefined,
): CanonicalBetaSchemaLayoutType {
  if (BETA_SCHEMA_LAYOUT_TYPES.includes(layoutType as CanonicalBetaSchemaLayoutType)) {
    return layoutType as CanonicalBetaSchemaLayoutType;
  }
  return 'Form';
}

export function isBetaSchemaOverlayLayout(layoutType: CanonicalBetaSchemaLayoutType): boolean {
  return layoutType === 'ModalForm' || layoutType === 'DrawerForm';
}

export function isBetaSchemaFilterLayout(layoutType: CanonicalBetaSchemaLayoutType): boolean {
  return layoutType === 'QueryFilter' || layoutType === 'LightFilter';
}

export function isBetaSchemaStepsLayout(layoutType: CanonicalBetaSchemaLayoutType): boolean {
  return layoutType === 'StepsForm';
}

export function isTwoDimensionalBetaColumns(
  columns: readonly BetaSchemaLayoutColumn[] | readonly (readonly BetaSchemaLayoutColumn[])[] | undefined,
): columns is readonly (readonly BetaSchemaLayoutColumn[])[] {
  return Array.isArray(columns) && columns.length > 0 && Array.isArray(columns[0]);
}

function columnIdentity(column: BetaSchemaLayoutColumn): string {
  if (Array.isArray(column.dataIndex)) return column.dataIndex.join('.');
  if (typeof column.dataIndex === 'string') return column.dataIndex;
  if (Array.isArray(column.name)) return column.name.map(String).join('.');
  if (column.name !== undefined) return String(column.name);
  return column.key ?? '';
}

function normalizeStepIndex(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  const index = Math.floor(raw);
  return index >= 0 ? index : 0;
}

function groupFlatColumnsByStepIndex(
  columns: readonly BetaSchemaLayoutColumn[],
): readonly (readonly BetaSchemaColumn[])[] {
  const buckets = new Map<number, BetaSchemaColumn[]>();
  let maxIndex = 0;
  for (const column of columns) {
    const index = normalizeStepIndex(column.stepIndex) ?? 0;
    maxIndex = Math.max(maxIndex, index);
    const bucket = buckets.get(index);
    if (bucket) bucket.push(column);
    else buckets.set(index, [column]);
  }
  const groups: BetaSchemaColumn[][] = [];
  for (let index = 0; index <= maxIndex; index += 1) {
    groups.push(buckets.get(index) ?? []);
  }
  return groups;
}

function groupFlatColumnsByStepFields(
  columns: readonly BetaSchemaLayoutColumn[],
  steps: readonly BetaSchemaLayoutStep[],
): readonly (readonly BetaSchemaColumn[])[] {
  const byId = new Map<string, BetaSchemaColumn>();
  for (const column of columns) {
    const id = columnIdentity(column);
    if (id) byId.set(id, column);
  }
  const claimed = new Set<string>();
  const groups = steps.map((step) => {
    const matched: BetaSchemaColumn[] = [];
    for (const field of step.fields ?? []) {
      const column = byId.get(field);
      if (column) {
        matched.push(column);
        claimed.add(field);
      }
    }
    return matched;
  });
  const leftover = columns.filter((column) => {
    const id = columnIdentity(column);
    return !id || !claimed.has(id);
  });
  if (leftover.length > 0) {
    if (groups.length === 0) groups.push([]);
    groups[groups.length - 1]?.push(...leftover);
  }
  return groups;
}

function normalizeStepMeta(step: BetaSchemaLayoutStep): BetaSchemaStepConfig {
  return {
    ...(step.title !== undefined ? { title: step.title } : {}),
    ...(step.subTitle !== undefined ? { subTitle: step.subTitle } : {}),
    ...(step.description !== undefined ? { description: step.description } : {}),
  };
}

export function normalizeBetaSchemaLayout(
  options: NormalizeBetaSchemaLayoutOptions,
): NormalizedBetaSchemaLayout {
  const layoutType = resolveBetaSchemaLayoutType(options.layoutType);
  const isOverlay = isBetaSchemaOverlayLayout(layoutType);
  const isSteps = isBetaSchemaStepsLayout(layoutType);
  const isFilter = isBetaSchemaFilterLayout(layoutType);
  const normalizedSteps = options.steps?.map(normalizeStepMeta);

  if (!isSteps) {
    return {
      layoutType,
      columns: options.columns as readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[],
      ...(normalizedSteps ? { steps: normalizedSteps } : {}),
      isOverlay,
      isSteps,
      isFilter,
    };
  }

  if (isTwoDimensionalBetaColumns(options.columns)) {
    return {
      layoutType,
      columns: options.columns as readonly (readonly BetaSchemaColumn[])[],
      ...(normalizedSteps ? { steps: normalizedSteps } : {}),
      isOverlay,
      isSteps,
      isFilter,
    };
  }

  const flatColumns = options.columns as readonly BetaSchemaLayoutColumn[];
  if (options.steps?.some((step) => Array.isArray(step.columns) && step.columns.length > 0)) {
    const groups = options.steps.map((step) => {
      if (Array.isArray(step.columns) && step.columns.length > 0) return step.columns;
      const fields = new Set(step.fields ?? []);
      if (fields.size === 0) return [];
      return flatColumns.filter((column) => fields.has(columnIdentity(column)));
    });
    return {
      layoutType,
      columns: groups,
      ...(normalizedSteps ? { steps: normalizedSteps } : {}),
      isOverlay,
      isSteps,
      isFilter,
    };
  }

  const hasStepIndex = flatColumns.some((column) => normalizeStepIndex(column.stepIndex) !== undefined);
  if (hasStepIndex) {
    return {
      layoutType,
      columns: groupFlatColumnsByStepIndex(flatColumns),
      ...(normalizedSteps ? { steps: normalizedSteps } : {}),
      isOverlay,
      isSteps,
      isFilter,
    };
  }

  if (options.steps?.some((step) => Array.isArray(step.fields) && step.fields.length > 0)) {
    return {
      layoutType,
      columns: groupFlatColumnsByStepFields(flatColumns, options.steps),
      ...(normalizedSteps ? { steps: normalizedSteps } : {}),
      isOverlay,
      isSteps,
      isFilter,
    };
  }

  return {
    layoutType,
    columns: flatColumns as readonly BetaSchemaColumn[],
    ...(normalizedSteps ? { steps: normalizedSteps } : {}),
    isOverlay,
    isSteps,
    isFilter,
  };
}

export function resolveBetaSchemaEffectiveOpen(
  open: boolean | undefined,
  visible: boolean | undefined,
  fallback = false,
): boolean {
  if (typeof open === 'boolean') return open;
  if (typeof visible === 'boolean') return visible;
  return fallback;
}
