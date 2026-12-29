import type { Schemas } from '@qdrant/js-client-rest';
import type { Filter } from '@svadmin/core';

export type QdrantSchemas = Schemas;
export type QdrantFilter = Schemas['Filter'];
export type QdrantCondition = Schemas['Condition'];

export interface QdrantFilterGroup {
  must?: QdrantCondition[];
  must_not?: QdrantCondition[];
  should?: QdrantCondition[];
}

function validateQdrantField(field: string): string {
  if (typeof field !== 'string' || field.trim().length === 0) {
    throw new Error(`Invalid Qdrant filter field: ${String(field)}`);
  }
  return field;
}

function validateMatchScalar(value: unknown, operator: string): string | number | boolean {
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Unsupported Qdrant filter value for ${operator}: expected a finite number`);
    }
    return value;
  }
  throw new Error(`Unsupported Qdrant filter value for ${operator}: ${String(value)}`);
}

function buildRangeCondition(
  field: string,
  operator: 'gt' | 'gte' | 'lt' | 'lte',
  value: unknown,
): QdrantCondition {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Unsupported Qdrant range value for ${operator}: expected a finite number`);
    }
    return { key: field, range: { [operator]: value } };
  }
  if (typeof value === 'string' && value.length > 0) {
    return { key: field, range: { [operator]: value } };
  }
  throw new Error(
    `Unsupported Qdrant range value for ${operator}: expected a finite number or ISO datetime string`,
  );
}

function buildBetweenCondition(field: string, operator: string, value: unknown): QdrantCondition {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new Error(
      `Unsupported Qdrant filter operator ${operator}: expected a [min, max] tuple of length 2`,
    );
  }
  const [min, max] = value as [unknown, unknown];
  if (typeof min === 'number' && typeof max === 'number') {
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      throw new Error(`Unsupported Qdrant filter operator ${operator}: expected finite numbers`);
    }
    return { key: field, range: { gte: min, lte: max } };
  }
  if (typeof min === 'string' && typeof max === 'string' && min.length > 0 && max.length > 0) {
    return { key: field, range: { gte: min, lte: max } };
  }
  throw new Error(
    `Unsupported Qdrant filter operator ${operator}: expected two finite numbers or two non-empty datetime strings`,
  );
}

// 构建符合 @qdrant/js-client-rest Schemas['Filter'] 契约的过滤器结构
export function buildQdrantFilter(filters?: Filter[]): QdrantFilterGroup | undefined {
  if (!filters || filters.length === 0) {
    return undefined;
  }

  const mustConditions: QdrantCondition[] = [];
  const mustNotConditions: QdrantCondition[] = [];
  const shouldConditions: QdrantCondition[] = [];
  const orGroups: QdrantCondition[][] = [];

  for (const f of filters) {
    if ('field' in f) {
      const field = validateQdrantField(f.field);
      const op: string = f.operator;
      const val: unknown = f.value;

      switch (op) {
        case 'eq':
        case 'eqs':
          if (val === null) {
            const nullGroup: QdrantFilterGroup = {
              should: [{ is_null: { key: field } }, { is_empty: { key: field } }],
            };
            if (filters.length === 1) {
              return nullGroup;
            }
            mustConditions.push(nullGroup);
          } else {
            mustConditions.push({
              key: field,
              match: { value: validateMatchScalar(val, op) },
            });
          }
          break;
        case 'ne':
        case 'nes':
          if (val === null) {
            mustNotConditions.push({ is_null: { key: field } }, { is_empty: { key: field } });
          } else {
            mustNotConditions.push({
              key: field,
              match: { value: validateMatchScalar(val, op) },
            });
          }
          break;
        case 'gt':
        case 'gte':
        case 'lt':
        case 'lte':
          mustConditions.push(buildRangeCondition(field, op, val));
          break;
        case 'between':
          mustConditions.push(buildBetweenCondition(field, op, val));
          break;
        case 'nbetween':
          mustNotConditions.push(buildBetweenCondition(field, op, val));
          break;
        case 'in':
        case 'nin': {
          if (!Array.isArray(val) || val.length === 0) {
            throw new Error(
              `Unsupported Qdrant filter operator ${op}: expected a non-empty array`,
            );
          }
          if (val.every((item): item is string => typeof item === 'string')) {
            const cond: QdrantCondition = { key: field, match: { any: [...val] } };
            if (op === 'in') {
              mustConditions.push(cond);
            } else {
              mustNotConditions.push(cond);
            }
          } else if (
            val.every((item): item is number => typeof item === 'number' && Number.isFinite(item))
          ) {
            const cond: QdrantCondition = { key: field, match: { any: [...val] } };
            if (op === 'in') {
              mustConditions.push(cond);
            } else {
              mustNotConditions.push(cond);
            }
          } else if (val.every((item): item is boolean => typeof item === 'boolean')) {
            if (op === 'in') {
              const boolConds: QdrantCondition[] = val.map((item) => ({
                key: field,
                match: { value: item },
              }));
              if (boolConds.length === 1 && boolConds[0]) {
                mustConditions.push(boolConds[0]);
              } else if (filters.length === 1) {
                return { should: boolConds };
              } else {
                mustConditions.push({ should: boolConds });
              }
            } else {
              for (const item of val) {
                mustNotConditions.push({ key: field, match: { value: item } });
              }
            }
          } else {
            throw new Error(
              `Unsupported Qdrant filter operator ${op}: expected a homogeneous array of strings, finite numbers, or booleans`,
            );
          }
          break;
        }
        case 'null': {
          // Qdrant 中字段为 null 或缺失/空时匹配 is_null 或 is_empty
          const nullGroup: QdrantFilterGroup = {
            should: [{ is_null: { key: field } }, { is_empty: { key: field } }],
          };
          if (filters.length === 1) {
            return nullGroup;
          }
          mustConditions.push(nullGroup);
          break;
        }
        case 'nnull':
          // 修复历史反转缺陷：nnull 必须同时排除 null 与空/缺失字段
          mustNotConditions.push({ is_null: { key: field } }, { is_empty: { key: field } });
          break;
        case 'contains':
        case 'containss':
        case 'icontains': {
          if (typeof val !== 'string') {
            throw new Error(`Unsupported Qdrant filter operator ${op}: expected a string value`);
          }
          mustConditions.push({ key: field, match: { text: val } });
          break;
        }
        case 'ncontains':
        case 'ncontainss': {
          if (typeof val !== 'string') {
            throw new Error(`Unsupported Qdrant filter operator ${op}: expected a string value`);
          }
          mustNotConditions.push({ key: field, match: { text: val } });
          break;
        }
        case 'startswith':
        case 'startswiths': {
          if (typeof val !== 'string') {
            throw new Error(`Unsupported Qdrant filter operator ${op}: expected a string value`);
          }
          mustConditions.push({ key: field, match: { prefix: val } });
          break;
        }
        case 'nstartswith':
        case 'nstartswiths': {
          if (typeof val !== 'string') {
            throw new Error(`Unsupported Qdrant filter operator ${op}: expected a string value`);
          }
          mustNotConditions.push({ key: field, match: { prefix: val } });
          break;
        }
        default:
          throw new Error(`Unsupported Qdrant filter operator: ${op}`);
      }
    } else {
      const logicalOp = typeof f.operator === 'string' ? f.operator.toLowerCase() : '';
      if (logicalOp !== 'or' && logicalOp !== 'and') {
        throw new Error(`Unsupported Qdrant logical operator: ${String(f.operator)}`);
      }
      if (!Array.isArray(f.value) || f.value.length === 0) {
        throw new Error(
          `Unsupported Qdrant logical operator ${f.operator}: expected a non-empty filter group`,
        );
      }

      if (logicalOp === 'or') {
        const subFilters = f.value
          .map((child) => buildQdrantFilter([child]))
          .filter((res): res is QdrantFilterGroup => res !== undefined);
        if (subFilters.length > 0) {
          orGroups.push(subFilters);
        }
      } else {
        const nestedAnd = buildQdrantFilter(f.value);
        if (nestedAnd) {
          if (filters.length === 1) {
            return nestedAnd;
          }
          mustConditions.push(nestedAnd);
        }
      }
    }
  }

  if (orGroups.length === 1 && orGroups[0]) {
    shouldConditions.push(...orGroups[0]);
  } else if (orGroups.length > 1) {
    for (const group of orGroups) {
      mustConditions.push({ should: group });
    }
  }

  const result: QdrantFilterGroup = {};
  if (mustConditions.length > 0) result.must = mustConditions;
  if (mustNotConditions.length > 0) result.must_not = mustNotConditions;
  if (shouldConditions.length > 0) result.should = shouldConditions;

  return Object.keys(result).length > 0 ? result : undefined;
}
