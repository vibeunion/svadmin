import type { OpenUIActionInvocation } from './openui-compact.js';
import type {
  SurfaceParamActionBinding,
  SurfaceParamDefinition,
  SurfaceParamValues,
} from './reactive-params.js';
import type {
  JsonPrimitive,
  JsonValue,
  SurfaceGridSpan,
  SurfaceWidget,
} from './types.js';
import { SurfaceOpenUIError } from './workflows/openui-guard.js';

export const OPENUI_CONTROL_MACROS = new Set([
  'SelectControl',
  'SegmentedFilter',
  'DateRangeControl',
  'SliderControl',
  'SwitchControl',
]);

export interface PackagedAssistantActionPayload {
  readonly prompt: string;
  readonly context: {
    readonly params: SurfaceParamValues;
    readonly formValues?: Readonly<Record<string, JsonValue>>;
    readonly extra?: JsonValue;
  };
}

/**
 * Packages current `$param` state and interactive form values into a structured
 * `@ToAssistant(prompt, optionalExtraContext)` payload without ejecting to static code.
 */
export function packageOpenUIAssistantContext(
  invocation: OpenUIActionInvocation,
  paramValues: SurfaceParamValues,
  formValues?: Readonly<Record<string, JsonValue>>,
): PackagedAssistantActionPayload {
  if (invocation.action !== '@ToAssistant' || typeof invocation.args[0] !== 'string' || !invocation.args[0].trim()) {
    throw new SurfaceOpenUIError('syntax', 'packageOpenUIAssistantContext requires a valid @ToAssistant invocation');
  }
  const cleanParams: Record<string, JsonPrimitive> = {};
  for (const [k, v] of Object.entries(paramValues)) {
    if (k !== '__proto__' && k !== 'prototype' && k !== 'constructor') cleanParams[k] = v;
  }
  return {
    prompt: invocation.args[0].trim(),
    context: {
      params: cleanParams,
      ...(formValues && Object.keys(formValues).length > 0 ? { formValues } : {}),
      ...(invocation.args[1] !== undefined ? { extra: invocation.args[1] } : {}),
    },
  };
}

export function compileBidirectionalControlMacro(
  callee: string,
  args: readonly unknown[],
  params: ReadonlyMap<string, SurfaceParamDefinition>,
): {
  readonly widget: SurfaceWidget;
  readonly actionBinding: SurfaceParamActionBinding;
} {
  const id = args[0];
  const label = args[1];
  if (typeof id !== 'string' || !id.trim() || typeof label !== 'string' || !label.trim()) {
    throw new SurfaceOpenUIError('syntax', `${callee} requires (id: string, label: string, ...)`);
  }

  const resolveParam = (raw: unknown): SurfaceParamDefinition => {
    if (typeof raw !== 'string' || !raw.trim()) {
      throw new SurfaceOpenUIError('syntax', `${callee} requires a "$param" string reference`);
    }
    const clean = raw.replace(/^\$/u, '');
    const def = params.get(clean);
    if (!def) {
      throw new SurfaceOpenUIError('invalid_surface', `${callee} references undeclared parameter "$${clean}"`);
    }
    return def;
  };

  const toSpan = (candidate: unknown, fallback: SurfaceGridSpan = 4): SurfaceGridSpan =>
    typeof candidate === 'number' && Number.isInteger(candidate) && candidate >= 1 && candidate <= 12
      ? (candidate as SurfaceGridSpan)
      : fallback;

  if (callee === 'SelectControl' || callee === 'SegmentedFilter') {
    const paramDef = resolveParam(args[2]);
    const rawOpts = Array.isArray(args[3]) ? args[3] : (paramDef.options ?? []);
    const span = toSpan(Array.isArray(args[3]) ? args[4] : args[3], callee === 'SegmentedFilter' ? 6 : 4);
    const options = rawOpts
      .filter((v): v is string | number => typeof v === 'string' || typeof v === 'number')
      .map((v) => ({ label: v === '' ? 'All' : String(v), value: v }));
    if (options.length === 0) {
      throw new SurfaceOpenUIError('syntax', `${callee} requires at least one option via argument or Param enum options`);
    }
    return {
      widget: {
        id,
        type: 'surface-form',
        placement: { columnSpan: span },
        props: {
          title: label,
          liveSubmit: true,
          fields: [
            {
              name: paramDef.name,
              label,
              kind: callee === 'SegmentedFilter' ? 'segmented' : 'select',
              ...(typeof paramDef.defaultValue === 'string' || typeof paramDef.defaultValue === 'number'
                ? { defaultValue: paramDef.defaultValue }
                : {}),
              options,
            },
          ],
        },
      },
      actionBinding: {
        widgetId: id,
        event: 'submit-values',
        paramMap: { [paramDef.name]: paramDef.name },
      },
    };
  }

  if (callee === 'DateRangeControl') {
    const startParam = resolveParam(args[2]);
    const endParam = resolveParam(args[3]);
    const span = toSpan(args[4], 6);
    return {
      widget: {
        id,
        type: 'surface-form',
        placement: { columnSpan: span },
        props: {
          title: label,
          liveSubmit: true,
          fields: [
            {
              name: startParam.name,
              label: `${label} (Start)`,
              kind: 'date',
              ...(typeof startParam.defaultValue === 'string' ? { defaultValue: startParam.defaultValue } : {}),
            },
            {
              name: endParam.name,
              label: `${label} (End)`,
              kind: 'date',
              ...(typeof endParam.defaultValue === 'string' ? { defaultValue: endParam.defaultValue } : {}),
            },
          ],
        },
      },
      actionBinding: {
        widgetId: id,
        event: 'submit-values',
        paramMap: {
          [startParam.name]: startParam.name,
          [endParam.name]: endParam.name,
        },
      },
    };
  }

  if (callee === 'SliderControl') {
    const paramDef = resolveParam(args[2]);
    const min = typeof args[3] === 'number' ? args[3] : (paramDef.min ?? 0);
    const max = typeof args[4] === 'number' ? args[4] : (paramDef.max ?? 100);
    const step = typeof args[5] === 'number' ? args[5] : 1;
    const span = toSpan(args[6], 4);
    return {
      widget: {
        id,
        type: 'surface-form',
        placement: { columnSpan: span },
        props: {
          title: label,
          liveSubmit: true,
          fields: [
            {
              name: paramDef.name,
              label,
              kind: 'slider',
              min,
              max,
              step,
              ...(typeof paramDef.defaultValue === 'number' ? { defaultValue: paramDef.defaultValue } : {}),
            },
          ],
        },
      },
      actionBinding: {
        widgetId: id,
        event: 'submit-values',
        paramMap: { [paramDef.name]: paramDef.name },
      },
    };
  }

  const paramDef = resolveParam(args[2]);
  const span = toSpan(args[3], 3);
  return {
    widget: {
      id,
      type: 'surface-form',
      placement: { columnSpan: span },
      props: {
        title: label,
        liveSubmit: true,
        fields: [
          {
            name: paramDef.name,
            label,
            kind: 'boolean',
            ...(typeof paramDef.defaultValue === 'boolean' ? { defaultValue: paramDef.defaultValue } : {}),
          },
        ],
      },
    },
    actionBinding: {
      widgetId: id,
      event: 'submit-values',
      paramMap: { [paramDef.name]: paramDef.name },
    },
  };
}
