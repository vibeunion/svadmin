import { decodedJsonPointerToken, jsonPointer, jsonValueIssue } from "./json.js";
import { checkLiteJsonSchema, validateLiteJsonSchema } from "./json-schema-lite.js";
import { surfaceSpecSchema } from './schema.js';
import {
  SURFACE_LIMITS,
  SURFACE_SCHEMA_VERSION,
  type JsonObject,
  type JsonValue,
  type SurfaceCatalog,
  type SurfaceDataSource,
  type SurfacePolicy,
  type SurfaceResourcePolicy,
  type SurfaceSpec,
  type SurfaceValidationIssue,
  type SurfaceValidationResult,
  type SurfaceWidget,
  type SurfaceWidgetDefinition,
} from "./types.js";

const forbiddenPropertyNames = new Set([
  "class", "className", "color", "href", "html", "innerHTML", "src", "style", "url",
]);
const strictSchemaProbeKey = "__surface_unknown_property_probe__";

function invalidJsonIssue(pathSegments: readonly (string | number)[], message: string): SurfaceValidationIssue {
  return { code: "invalid_json", path: jsonPointer(pathSegments), message };
}

interface SchemaErrorLike {
  instancePath?: string;
  path?: string;
  keyword?: string;
  params?: Record<string, unknown>;
  message: string;
}

function escapePointerSegment(segment: string): string {
  return segment.replaceAll('~', '~0').replaceAll('/', '~1');
}

/** TypeBox 1.x groups missing properties into one Ajv-style error; split them per field. */
export function surfaceSchemaIssues(errors: Iterable<SchemaErrorLike>): { path: string; message: string }[] {
  const issues: { path: string; message: string }[] = [];
  for (const error of errors) {
    const base = error.instancePath ?? error.path ?? '';
    const required = error.params?.['requiredProperties'];
    if (error.keyword === 'required' && Array.isArray(required)) {
      for (const property of required) {
        if (typeof property !== 'string') continue;
        issues.push({ path: `${base}/${escapePointerSegment(property)}`, message: `must have required property '${property}'` });
      }
      continue;
    }
    const additional = error.params?.['additionalProperty'];
    issues.push({
      path: typeof additional === 'string' ? `${base}/${escapePointerSegment(additional)}` : base,
      message: error.message,
    });
  }
  return issues;
}

function schemaErrors(errors: Iterable<SchemaErrorLike>): SurfaceValidationIssue[] {
  return surfaceSchemaIssues(errors).map((issue) => ({
    code: "invalid_json",
    path: issue.path,
    message: issue.message,
  }));
}

function catalogDefinitions(catalog: SurfaceCatalog): Map<string, SurfaceWidgetDefinition> {
  return new Map(catalog.widgets.map((widgetDefinition) => [widgetDefinition.type, widgetDefinition]));
}

function resourcePolicyFor(policy: SurfacePolicy, resource: string): SurfaceResourcePolicy | undefined {
  return Object.hasOwn(policy.resources, resource) ? policy.resources[resource] : undefined;
}

function sourcePolicyIssue(source: SurfaceDataSource, policy: SurfacePolicy, index: number): SurfaceValidationIssue | null {
  const resourcePolicy = resourcePolicyFor(policy, source.resource);
  if (!resourcePolicy) {
    return {
      code: "resource_denied",
      path: `/dataSources/${index}/resource`,
      message: `Resource "${source.resource}" is not allowed`,
      sourceId: source.id,
    };
  }

  if (source.type === "resource-one" && resourcePolicy.allowGetOne !== true) {
    return {
      code: "resource_denied",
      path: `/dataSources/${index}`,
      message: `Resource "${source.resource}" does not allow getOne`,
      sourceId: source.id,
    };
  }

  if (source.type === "resource-list") {
    const pageSizeLimit = Math.min(resourcePolicy.maxPageSize ?? SURFACE_LIMITS.maxPageSize, SURFACE_LIMITS.maxPageSize);
    if ((source.pageSize ?? 10) > pageSizeLimit) {
      return {
        code: "limit_exceeded",
        path: `/dataSources/${index}/pageSize`,
        message: `Page size exceeds ${pageSizeLimit}`,
        sourceId: source.id,
      };
    }
    const disallowedSorter = source.sorters?.find((sorter) => !resourcePolicy.sortFields?.includes(sorter.field));
    if (disallowedSorter) {
      return {
        code: "field_denied",
        path: `/dataSources/${index}/sorters`,
        message: `Sorting by "${disallowedSorter.field}" is not allowed`,
        sourceId: source.id,
      };
    }
    const disallowedFilter = source.filters?.find((filter) => !resourcePolicy.filterFields?.includes(filter.field));
    if (disallowedFilter) {
      return {
        code: "field_denied",
        path: `/dataSources/${index}/filters`,
        message: `Filtering by "${disallowedFilter.field}" is not allowed`,
        sourceId: source.id,
      };
    }
  }

  return null;
}

function propsContainForbiddenKey(props: JsonObject, allowedKeys?: ReadonlySet<string>): string | null {
  const pending: JsonValue[] = [props];
  while (pending.length > 0) {
    const current = pending.pop();
    if (current === undefined || current === null || typeof current !== "object") continue;
    if (Array.isArray(current)) {
      pending.push(...current);
      continue;
    }
    for (const [key, entry] of Object.entries(current)) {
      if ((forbiddenPropertyNames.has(key) && !allowedKeys?.has(key)) || key.startsWith("on")) return key;
      pending.push(entry);
    }
  }
  return null;
}

function referencedFieldIssue(
  widget: SurfaceWidget,
  widgetIndex: number,
  definition: SurfaceWidgetDefinition,
  source: SurfaceDataSource,
  policy: SurfacePolicy,
): SurfaceValidationIssue | null {
  if (!definition.getReferencedFields) return definition.dataKind === 'record'
    ? { code: 'invalid_widget_props', path: `/widgets/${widgetIndex}/props`, message: 'Record widgets require an explicit field selector', widgetId: widget.id }
    : null;

  let referencedFields: readonly string[];
  try {
    referencedFields = definition.getReferencedFields(widget.props);
    if (!Array.isArray(referencedFields) || (definition.dataKind === 'record' && referencedFields.length === 0)) {
      throw new Error('Record fields must be explicit');
    }
  } catch {
    return {
      code: "invalid_widget_props",
      path: `/widgets/${widgetIndex}/props`,
      message: "Widget field references could not be resolved",
      widgetId: widget.id,
    };
  }

  const readableFields = resourcePolicyFor(policy, source.resource)?.readFields ?? [];
  const deniedIndex = referencedFields.findIndex((field) => (
    typeof field !== "string" || !readableFields.includes(field)
  ));
  return deniedIndex === -1
    ? null
    : {
        code: "field_denied",
        path: `/widgets/${widgetIndex}/props`,
        message: `Field "${String(referencedFields[deniedIndex])}" is not readable`,
        widgetId: widget.id,
        sourceId: source.id,
      };
}

function resourceOnePointerField(pointer: string): string | null {
  if (!pointer.startsWith("/") || pointer.slice(1).includes("/")) return null;
  const field = decodedJsonPointerToken(pointer.slice(1));
  return field && field.length <= SURFACE_LIMITS.maxIdLength ? field : null;
}

function checkPropsSchema(schema: unknown, data: unknown): boolean {
  if (!schema || typeof schema !== "object") return false;
  if ("Check" in schema && typeof (schema as { Check: (d: unknown) => boolean }).Check === "function") {
    return (schema as { Check: (d: unknown) => boolean }).Check(data);
  }
  return checkLiteJsonSchema(schema, data);
}

function widgetIssue(
  widget: SurfaceWidget,
  widgetIndex: number,
  definition: SurfaceWidgetDefinition | undefined,
  sources: ReadonlyMap<string, SurfaceDataSource>,
  policy: SurfacePolicy,
): SurfaceValidationIssue | null {
  if (!definition) {
    return {
      code: "unknown_widget_type",
      path: `/widgets/${widgetIndex}/type`,
      message: `Widget type "${widget.type}" is not registered`,
      widgetId: widget.id,
    };
  }

  const forbiddenKey = propsContainForbiddenKey(
    widget.props,
    widget.type === 'image-gallery' ? new Set(['url', 'src']) : undefined,
  );
  const propsValid = checkPropsSchema(definition.propsSchema, widget.props);
  const strictSchemaProbe = checkPropsSchema(definition.propsSchema, {
    ...widget.props,
    [strictSchemaProbeKey]: null,
  });
  if (forbiddenKey || !propsValid || strictSchemaProbe) {
    return {
      code: "invalid_widget_props",
      path: `/widgets/${widgetIndex}/props`,
      message: forbiddenKey
        ? `Property "${forbiddenKey}" is not allowed`
        : strictSchemaProbe
          ? "Catalog props schema must reject unknown properties"
          : "Widget props do not match the catalog schema",
      widgetId: widget.id,
    };
  }

  if (definition.dataKind === "none") {
    return widget.binding
      ? {
          code: "invalid_binding_pointer",
          path: `/widgets/${widgetIndex}/binding`,
          message: "This widget does not accept a data binding",
          widgetId: widget.id,
        }
      : null;
  }

  const source = widget.binding ? sources.get(widget.binding.sourceId) : undefined;
  if (!source) {
    return {
      code: "unknown_data_source",
      path: `/widgets/${widgetIndex}/binding/sourceId`,
      message: "Widget binding must reference an existing data source",
      widgetId: widget.id,
    };
  }

  const pointer = widget.binding?.pointer ?? "";
  const resourceOneField = source.type === "resource-one" ? resourceOnePointerField(pointer) : null;
  const pointerIsValid = definition.dataKind === "items"
    ? source.type === "resource-list" && pointer === "/items"
    : definition.dataKind === 'record'
      ? source.type === 'resource-one' && pointer === ''
      : definition.dataKind === 'scalar' && ((source.type === "resource-list" && pointer === "/total") || resourceOneField !== null);
  if (!pointerIsValid) {
    return {
      code: "invalid_binding_pointer",
      path: `/widgets/${widgetIndex}/binding/pointer`,
      message: "Binding pointer is not valid for this widget and data source",
      widgetId: widget.id,
      sourceId: source.id,
    };
  }

  const deniedReferencedField = referencedFieldIssue(widget, widgetIndex, definition, source, policy);
  if (deniedReferencedField) return deniedReferencedField;

  if (source.type === "resource-one" && resourceOneField !== null) {
    if (!resourcePolicyFor(policy, source.resource)?.readFields.includes(resourceOneField)) {
      return {
        code: "field_denied",
        path: `/widgets/${widgetIndex}/binding/pointer`,
        message: `Field "${resourceOneField}" is not readable`,
        widgetId: widget.id,
        sourceId: source.id,
      };
    }
  }

  return null;
}

function duplicateIdIssue(spec: SurfaceSpec): SurfaceValidationIssue | null {
  const ids = new Set<string>();
  const entries = [
    ...spec.dataSources.map((source, index) => ({ id: source.id, path: `/dataSources/${index}/id` })),
    ...spec.widgets.map((widget, index) => ({ id: widget.id, path: `/widgets/${index}/id` })),
  ];
  for (const entry of entries) {
    if (ids.has(entry.id)) return { code: "duplicate_id", path: entry.path, message: `Duplicate id "${entry.id}"` };
    ids.add(entry.id);
  }
  return null;
}

function containerHierarchyIssue(
  spec: SurfaceSpec,
  definitions: ReadonlyMap<string, SurfaceWidgetDefinition>,
): SurfaceValidationIssue | null {
  const widgetIndexById = new Map<string, number>();
  for (const [idx, widget] of spec.widgets.entries()) {
    widgetIndexById.set(widget.id, idx);
  }

  const childrenById = new Map<string, readonly string[]>();
  const parentByChild = new Map<string, string>();

  for (const [widgetIndex, widget] of spec.widgets.entries()) {
    const def = definitions.get(widget.type);
    if (!def?.getChildWidgetIds) continue;
    let childIds: readonly string[];
    try {
      childIds = def.getChildWidgetIds(widget.props);
    } catch {
      return {
        code: "invalid_widget_props",
        path: `/widgets/${widgetIndex}/props`,
        message: "Container child widget references could not be resolved",
        widgetId: widget.id,
      };
    }

    const seenInSameContainer = new Set<string>();
    for (const childId of childIds) {
      if (!widgetIndexById.has(childId)) {
        return {
          code: "invalid_widget_props",
          path: `/widgets/${widgetIndex}/props`,
          message: `Container references unknown child widget "${childId}"`,
          widgetId: widget.id,
        };
      }
      if (childId === widget.id) {
        return {
          code: "invalid_widget_props",
          path: `/widgets/${widgetIndex}/props`,
          message: `Container "${widget.id}" cannot reference itself`,
          widgetId: widget.id,
        };
      }
      if (seenInSameContainer.has(childId)) {
        return {
          code: "invalid_widget_props",
          path: `/widgets/${widgetIndex}/props`,
          message: `Container "${widget.id}" lists child widget "${childId}" more than once`,
          widgetId: widget.id,
        };
      }
      seenInSameContainer.add(childId);

      const existingParent = parentByChild.get(childId);
      if (existingParent !== undefined) {
        return {
          code: "invalid_widget_props",
          path: `/widgets/${widgetIndex}/props`,
          message: `Child widget "${childId}" is already claimed by container "${existingParent}"`,
          widgetId: widget.id,
        };
      }
      parentByChild.set(childId, widget.id);
    }
    childrenById.set(widget.id, childIds);
  }

  const visitState = new Map<string, "visiting" | "visited">();

  function measureContainerDepth(widgetId: string, ancestorChain: readonly string[]): SurfaceValidationIssue | null {
    const widgetIndex = widgetIndexById.get(widgetId) ?? 0;
    if (ancestorChain.includes(widgetId)) {
      return {
        code: "invalid_widget_props",
        path: `/widgets/${widgetIndex}/props`,
        message: `Container hierarchy contains a cycle involving "${widgetId}"`,
        widgetId,
      };
    }
    const children = childrenById.get(widgetId);
    if (!children) {
      visitState.set(widgetId, "visited");
      return null;
    }
    const containerDepth = ancestorChain.length + 1;
    if (containerDepth > SURFACE_LIMITS.maxContainerDepth) {
      return {
        code: "limit_exceeded",
        path: `/widgets/${widgetIndex}/props`,
        message: `Container nesting depth exceeds ${SURFACE_LIMITS.maxContainerDepth}`,
        widgetId,
      };
    }
    visitState.set(widgetId, "visiting");
    const nextAncestors = [...ancestorChain, widgetId];
    for (const childId of children) {
      const childIssue = measureContainerDepth(childId, nextAncestors);
      if (childIssue) return childIssue;
    }
    visitState.set(widgetId, "visited");
    return null;
  }

  for (const widget of spec.widgets) {
    if (!parentByChild.has(widget.id)) {
      const issue = measureContainerDepth(widget.id, []);
      if (issue) return issue;
    }
  }
  for (const widget of spec.widgets) {
    if (visitState.get(widget.id) !== "visited") {
      const widgetIndex = widgetIndexById.get(widget.id) ?? 0;
      return {
        code: "invalid_widget_props",
        path: `/widgets/${widgetIndex}/props`,
        message: `Container hierarchy contains a cycle involving "${widget.id}"`,
        widgetId: widget.id,
      };
    }
  }

  return null;
}

export function validateSurfaceSpec(
  input: unknown,
  catalog: SurfaceCatalog,
  policy: SurfacePolicy,
): SurfaceValidationResult {
  const unsafeJson = jsonValueIssue(input);
  if (unsafeJson) return { ok: false, issues: [invalidJsonIssue(unsafeJson.path, unsafeJson.message)] };

  const specIssues = validateLiteJsonSchema(surfaceSpecSchema, input);
  if (specIssues.length > 0) {
    return { ok: false, issues: schemaErrors(specIssues) };
  }
  const spec = input as SurfaceSpec;

  if (spec.schemaVersion !== SURFACE_SCHEMA_VERSION) {
    return { ok: false, issues: [{ code: "unsupported_schema_version", path: "/schemaVersion", message: `Expected ${SURFACE_SCHEMA_VERSION}` }] };
  }
  if (spec.catalogVersion !== catalog.version) {
    return { ok: false, issues: [{ code: "catalog_version_mismatch", path: "/catalogVersion", message: `Expected ${catalog.version}` }] };
  }
  if (spec.dataSources.length > SURFACE_LIMITS.maxDataSources || spec.widgets.length > SURFACE_LIMITS.maxWidgets) {
    return { ok: false, issues: [{ code: "limit_exceeded", path: "", message: "Surface exceeds the source or widget limit" }] };
  }
  const duplicateIssue = duplicateIdIssue(spec);
  if (duplicateIssue) return { ok: false, issues: [duplicateIssue] };

  for (const [sourceIndex, source] of spec.dataSources.entries()) {
    const issue = sourcePolicyIssue(source, policy, sourceIndex);
    if (issue) return { ok: false, issues: [issue] };
    if ((source.type === "resource-list" && (source.filters?.length ?? 0) > SURFACE_LIMITS.maxFilters)
      || (source.type === "resource-list" && (source.sorters?.length ?? 0) > SURFACE_LIMITS.maxSorters)) {
      return { ok: false, issues: [{ code: "limit_exceeded", path: `/dataSources/${sourceIndex}`, message: "Source exceeds the filter or sorter limit", sourceId: source.id }] };
    }
  }

  const sources = new Map(spec.dataSources.map((source) => [source.id, source]));
  const definitions = catalogDefinitions(catalog);
  for (const [widgetIndex, widget] of spec.widgets.entries()) {
    const issue = widgetIssue(widget, widgetIndex, definitions.get(widget.type), sources, policy);
    if (issue) return { ok: false, issues: [issue] };
  }

  const hierarchyIssue = containerHierarchyIssue(spec, definitions);
  if (hierarchyIssue) return { ok: false, issues: [hierarchyIssue] };

  return { ok: true, value: spec };
}
