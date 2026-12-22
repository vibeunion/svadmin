/**
 * Single-Source-of-Truth OpenUI Component Library Builder, `.ref` Child-Slot Validator,
 * Conditional System Prompt Generator & Policy Autofix Engine (`@svadmin/surface/openui`).
 */

import type { Component } from 'svelte';
import type { TSchema } from 'typebox';
import { Value } from 'typebox/value';
import {
  defineSurfaceCatalog,
  type SurfaceRenderCatalog,
  type SurfaceWidgetRegistration,
  type SurfaceWidgetRendererProps,
} from './render-catalog.js';
import {
  createCompactOpenUISignatureManifest,
  parseReactiveOpenUISurface,
  type CompactWidgetSignature,
  type OpenUIActionSlotContract,
  type ReactiveOpenUISurfaceResult,
} from './openui-compact.js';
import {
  generateConditionalOpenUIPrompt,
  type ConditionalOpenUIPromptOptions,
} from './openui-expressions.js';
import { sanitizeOpenUIProgramLines } from './openui-reliability.js';
import type { JsonObject, SurfacePolicy, SurfaceSpec, SurfaceWidgetDefinition } from './types.js';

export type SurfaceDataKind = SurfaceWidgetDefinition['dataKind'];

/**
 * `.ref` typed child-slot constraint on container widgets (e.g. `TabsContainer` requiring
 * children from `allowedTypes: ['metric', 'resource-table']`).
 */
export interface OpenUIChildSlotRefRule {
  readonly allowedTypes: readonly string[];
  readonly required?: boolean;
  /** Extracts child widget IDs assigned to this specific slot from the parent widget's props. */
  readonly extractSlotWidgetIds?: (props: JsonObject) => readonly string[];
}

export interface DefineOpenUIWidgetOptions<TSchemaType extends TSchema = TSchema> {
  readonly type: string;
  readonly dataKind: SurfaceDataKind;
  readonly description: string;
  readonly propsSchema: TSchemaType;
  readonly component: Component<SurfaceWidgetRendererProps>;
  readonly examples?: readonly JsonObject[];
  readonly presentation?: 'surface-appearance/v1';
  readonly getReferencedFields?: (props: JsonObject) => readonly string[];
  readonly getChildWidgetIds?: (props: JsonObject) => readonly string[];
  readonly childSlots?: Readonly<Record<string, OpenUIChildSlotRefRule>>;
}

export interface OpenUIWidgetBlueprint<TSchemaType extends TSchema = TSchema> {
  readonly type: string;
  readonly openUiName: string;
  readonly propsSchema: TSchemaType;
  readonly registration: SurfaceWidgetRegistration;
  readonly signature: CompactWidgetSignature;
  readonly childSlots?: Readonly<Record<string, OpenUIChildSlotRefRule>>;
}

export interface ExtendOpenUILibraryOptions {
  readonly version?: string;
  readonly add?: readonly OpenUIWidgetBlueprint[];
  readonly override?: readonly OpenUIWidgetBlueprint[];
  readonly remove?: readonly string[];
}

export interface OpenUIChildSlotValidationIssue {
  readonly parentWidgetId: string;
  readonly parentType: string;
  readonly slotName: string;
  readonly childWidgetId?: string;
  readonly message: string;
}

export interface OpenUILibrary {
  readonly version: string;
  readonly catalog: SurfaceRenderCatalog;
  readonly signatures: readonly CompactWidgetSignature[];
  readonly childSlotsByType: ReadonlyMap<string, Readonly<Record<string, OpenUIChildSlotRefRule>>>;
  prompt(policy: SurfacePolicy, options?: ConditionalOpenUIPromptOptions): string;
  messages(
    request: string,
    policy: SurfacePolicy,
    options?: ConditionalOpenUIPromptOptions,
  ): readonly [
    { readonly role: 'system'; readonly content: string },
    { readonly role: 'user'; readonly content: string },
  ];
  validateChildSlots(spec: SurfaceSpec): readonly OpenUIChildSlotValidationIssue[];
  extend(options: ExtendOpenUILibraryOptions): OpenUILibrary;
}

/**
 * Defines a single-source-of-truth OpenUI widget from one TypeBox schema and Svelte 5 component.
 * Property declaration order in `propsSchema` deterministically locks OpenUI positional arguments.
 */
export function defineOpenUIWidget<TSchemaType extends TSchema>(
  options: DefineOpenUIWidgetOptions<TSchemaType>,
): OpenUIWidgetBlueprint<TSchemaType> {
  if (!options.type.trim()) {
    throw new Error('OpenUI widget type must not be empty');
  }
  for (const example of options.examples ?? []) {
    if (!Value.Check(options.propsSchema, example)) {
      throw new Error(`Invalid example payload for OpenUI widget "${options.type}"`);
    }
  }
  if (options.childSlots) {
    for (const [slotName, rule] of Object.entries(options.childSlots)) {
      if (rule.allowedTypes.length === 0) {
        throw new Error(`OpenUI widget "${options.type}" childSlot "${slotName}" must allow at least one widget type`);
      }
    }
  }

  const derivedGetChildWidgetIds =
    options.getChildWidgetIds ??
    (options.childSlots
      ? (props: JsonObject): readonly string[] => {
          const collected: string[] = [];
          for (const rule of Object.values(options.childSlots ?? {})) {
            if (rule.extractSlotWidgetIds) {
              for (const cid of rule.extractSlotWidgetIds(props)) {
                if (!collected.includes(cid)) collected.push(cid);
              }
            }
          }
          return collected;
        }
      : undefined);

  const registration: SurfaceWidgetRegistration = {
    type: options.type,
    dataKind: options.dataKind,
    description: options.description,
    propsSchema: options.propsSchema,
    component: options.component,
    ...(options.examples ? { examples: [...options.examples] } : {}),
    ...(options.presentation ? { presentation: options.presentation } : {}),
    ...(options.getReferencedFields ? { getReferencedFields: options.getReferencedFields } : {}),
    ...(derivedGetChildWidgetIds ? { getChildWidgetIds: derivedGetChildWidgetIds } : {}),
  };
  const [signature] = createCompactOpenUISignatureManifest({
    version: 'probe/v1',
    widgets: [registration],
  });
  if (!signature) {
    throw new Error(`Failed to derive OpenUI signature for "${options.type}"`);
  }
  return Object.freeze({
    type: options.type,
    openUiName: signature.openUiName,
    propsSchema: options.propsSchema,
    registration,
    signature,
    ...(options.childSlots ? { childSlots: options.childSlots } : {}),
  });
}

function assertChildSlotTopologyIntegrity(
  activeWidgetTypes: ReadonlySet<string>,
  childSlotsByType: ReadonlyMap<string, Readonly<Record<string, OpenUIChildSlotRefRule>>>,
): void {
  for (const [parentType, slots] of childSlotsByType.entries()) {
    if (!activeWidgetTypes.has(parentType)) continue;
    for (const [slotName, rule] of Object.entries(slots)) {
      const survivingAllowed = rule.allowedTypes.filter((t) => activeWidgetTypes.has(t));
      if (survivingAllowed.length === 0) {
        throw new Error(
          `OpenUILibrary slot integrity violation: parent "${parentType}" slot "${slotName}" requires [${rule.allowedTypes.join(', ')}], all of which were removed or absent`,
        );
      }
    }
  }
}

export function createOpenUILibrary(options: {
  readonly version: string;
  readonly widgets?: readonly OpenUIWidgetBlueprint[];
  readonly baseCatalog?: SurfaceRenderCatalog;
  readonly inheritedChildSlots?: ReadonlyMap<string, Readonly<Record<string, OpenUIChildSlotRefRule>>>;
}): OpenUILibrary {
  const baseWidgets = options.baseCatalog ? [...options.baseCatalog.widgets] : [];
  const blueprints = options.widgets ?? [];
  const addedRegistrations = blueprints.map((w) => w.registration);
  const seen = new Set(baseWidgets.map((w) => w.type));
  for (const reg of addedRegistrations) {
    if (seen.has(reg.type)) {
      throw new Error(`Duplicate OpenUI widget type "${reg.type}" in library`);
    }
    seen.add(reg.type);
  }
  const mergedWidgets = [...baseWidgets, ...addedRegistrations];
  if (mergedWidgets.length === 0) {
    throw new Error('OpenUILibrary requires at least one widget');
  }

  const childSlotsByType = new Map<string, Readonly<Record<string, OpenUIChildSlotRefRule>>>(
    options.inheritedChildSlots ?? [],
  );
  for (const bp of blueprints) {
    if (bp.childSlots) {
      childSlotsByType.set(bp.type, bp.childSlots);
    }
  }
  assertChildSlotTopologyIntegrity(seen, childSlotsByType);

  const catalog = defineSurfaceCatalog({
    version: options.version,
    widgets: mergedWidgets,
  });
  const signatures = createCompactOpenUISignatureManifest(catalog);

  return {
    version: catalog.version,
    catalog,
    signatures,
    childSlotsByType,
    prompt(policy: SurfacePolicy, promptOptions?: ConditionalOpenUIPromptOptions): string {
      return generateConditionalOpenUIPrompt(catalog, policy, promptOptions);
    },
    messages(
      request: string,
      policy: SurfacePolicy,
      promptOptions?: ConditionalOpenUIPromptOptions,
    ) {
      if (typeof request !== 'string' || !request.trim() || request.length > 8000) {
        throw new Error('Invalid Surface request');
      }
      return [
        { role: 'system', content: generateConditionalOpenUIPrompt(catalog, policy, promptOptions) },
        { role: 'user', content: request },
      ] as const;
    },
    validateChildSlots(spec: SurfaceSpec): readonly OpenUIChildSlotValidationIssue[] {
      const issues: OpenUIChildSlotValidationIssue[] = [];
      const widgetsById = new Map(spec.widgets.map((w) => [w.id, w]));
      for (const widget of spec.widgets) {
        const slots = childSlotsByType.get(widget.type);
        if (!slots) continue;
        for (const [slotName, rule] of Object.entries(slots)) {
          const childIds = rule.extractSlotWidgetIds ? rule.extractSlotWidgetIds(widget.props) : [];
          if (rule.required && childIds.length === 0) {
            issues.push({
              parentWidgetId: widget.id,
              parentType: widget.type,
              slotName,
              message: `Required child slot "${slotName}" on "${widget.id}" (${widget.type}) is empty`,
            });
          }
          const allowedSet = new Set(rule.allowedTypes);
          for (const cid of childIds) {
            const target = widgetsById.get(cid);
            if (!target) {
              issues.push({
                parentWidgetId: widget.id,
                parentType: widget.type,
                slotName,
                childWidgetId: cid,
                message: `Child slot "${slotName}" on "${widget.id}" references missing widget "${cid}"`,
              });
            } else if (!allowedSet.has(target.type)) {
              issues.push({
                parentWidgetId: widget.id,
                parentType: widget.type,
                slotName,
                childWidgetId: cid,
                message: `Child "${cid}" of type "${target.type}" is not permitted in "${widget.type}.${slotName}" (allowed: ${rule.allowedTypes.join(', ')})`,
              });
            }
          }
        }
      }
      return issues;
    },
    extend(ext: ExtendOpenUILibraryOptions): OpenUILibrary {
      const removeSet = new Set(ext.remove ?? []);
      if (removeSet.has('Surface') || removeSet.has('root')) {
        throw new Error('Cannot remove root Surface container from OpenUILibrary');
      }
      for (const rem of removeSet) {
        if (!catalog.widgets.some((w) => w.type === rem)) {
          throw new Error(`Cannot remove non-existent widget "${rem}" from OpenUILibrary`);
        }
      }
      const overrideMap = new Map((ext.override ?? []).map((b) => [b.type, b]));
      for (const ovType of overrideMap.keys()) {
        if (!catalog.widgets.some((w) => w.type === ovType)) {
          throw new Error(`Cannot override non-existent widget "${ovType}" in OpenUILibrary`);
        }
      }
      const retained = catalog.widgets
        .filter((w) => !removeSet.has(w.type))
        .map((w) => overrideMap.get(w.type)?.registration ?? w);
      const retainedTypes = new Set(retained.map((w) => w.type));
      for (const added of ext.add ?? []) {
        if (retainedTypes.has(added.type)) {
          throw new Error(`Cannot add existing widget "${added.type}"; use override instead`);
        }
      }

      const nextChildSlots = new Map<string, Readonly<Record<string, OpenUIChildSlotRefRule>>>();
      for (const [k, v] of childSlotsByType.entries()) {
        if (!removeSet.has(k)) nextChildSlots.set(k, v);
      }
      for (const ov of ext.override ?? []) {
        if (ov.childSlots) nextChildSlots.set(ov.type, ov.childSlots);
        else nextChildSlots.delete(ov.type);
      }
      for (const added of ext.add ?? []) {
        if (added.childSlots) nextChildSlots.set(added.type, added.childSlots);
      }

      const nextWidgets = [...retained, ...(ext.add ?? []).map((b) => b.registration)];
      if (nextWidgets.length === 0) {
        throw new Error('Extended OpenUILibrary cannot remove all widgets');
      }
      assertChildSlotTopologyIntegrity(new Set(nextWidgets.map((w) => w.type)), nextChildSlots);

      const nextCatalog = defineSurfaceCatalog({
        version: ext.version ?? `${catalog.version}+ext`,
        widgets: nextWidgets,
      });
      return createOpenUILibrary({
        version: nextCatalog.version,
        baseCatalog: nextCatalog,
        inheritedChildSlots: nextChildSlots,
      });
    },
  };
}

export type OpenUIAutofixStatus = 'clean' | 'line_sanitized' | 'autofixed' | 'failed';

export interface OpenUIAutofixSummary {
  readonly status: OpenUIAutofixStatus;
  readonly fixedErrors: readonly string[];
  readonly unfixedErrors: readonly string[];
}

export interface OpenUIAutofixOutcome {
  readonly ok: boolean;
  readonly program: string;
  readonly result: ReactiveOpenUISurfaceResult | null;
  readonly usedModelAutofix: boolean;
  readonly fixSummary: OpenUIAutofixSummary;
}

export interface RepairOpenUIWithAutofixOptions {
  readonly rawInput: string;
  readonly catalog: SurfaceRenderCatalog;
  readonly policy: SurfacePolicy;
  readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
  readonly repairComplete?: (autofixPrompt: string) => Promise<string> | string;
}

function buildPolicyAutofixPrompt(
  brokenProgram: string,
  validationError: string,
  catalog: SurfaceRenderCatalog,
  policy: SurfacePolicy,
): string {
  const sigs = createCompactOpenUISignatureManifest(catalog)
    .map((s) => `  ${s.signatureLine}`)
    .join('\n');
  const resources = Object.entries(policy.resources)
    .map(([name, rule]) => `  - ${name}: readFields=[${rule.readFields.join(', ')}]`)
    .join('\n');
  return [
    'Repair the following OpenUI Lang program so it strictly satisfies the component signatures and resource policy.',
    'Return ONLY valid OpenUI Lang lines (no Markdown fences, no prose).',
    `Validation Error: ${validationError}`,
    'Allowed Resources & Readable Fields:',
    resources,
    'Allowed Component Signatures:',
    sigs,
    'Program to Repair:',
    brokenProgram,
  ].join('\n');
}

export async function repairOpenUIWithAutofix(
  options: RepairOpenUIWithAutofixOptions,
): Promise<OpenUIAutofixOutcome> {
  const pass1 = sanitizeOpenUIProgramLines(options.rawInput, { catalog: options.catalog });
  const localRepairs = pass1.issues.map((i) => `${i.kind}: ${i.detail}`);

  try {
    const parsed = parseReactiveOpenUISurface(pass1.program, {
      catalog: options.catalog,
      policy: options.policy,
      ...(options.actionSlots ? { actionSlots: options.actionSlots } : {}),
    });
    return {
      ok: true,
      program: pass1.program,
      result: parsed,
      usedModelAutofix: false,
      fixSummary: {
        status: pass1.hadRepairs ? 'line_sanitized' : 'clean',
        fixedErrors: localRepairs,
        unfixedErrors: [],
      },
    };
  } catch (firstErr) {
    const errMessage = firstErr instanceof Error ? firstErr.message : String(firstErr);
    if (!options.repairComplete) {
      return {
        ok: false,
        program: pass1.program,
        result: null,
        usedModelAutofix: false,
        fixSummary: {
          status: 'failed',
          fixedErrors: localRepairs,
          unfixedErrors: [errMessage],
        },
      };
    }

    const prompt = buildPolicyAutofixPrompt(pass1.program, errMessage, options.catalog, options.policy);
    const repairedRaw = await options.repairComplete(prompt);
    const pass2 = sanitizeOpenUIProgramLines(repairedRaw, { catalog: options.catalog });
    const allRepairs = [
      ...localRepairs,
      `autofix_resolved: ${errMessage}`,
      ...pass2.issues.map((i) => `${i.kind}: ${i.detail}`),
    ];

    try {
      const parsed2 = parseReactiveOpenUISurface(pass2.program, {
        catalog: options.catalog,
        policy: options.policy,
        ...(options.actionSlots ? { actionSlots: options.actionSlots } : {}),
      });
      return {
        ok: true,
        program: pass2.program,
        result: parsed2,
        usedModelAutofix: true,
        fixSummary: {
          status: 'autofixed',
          fixedErrors: allRepairs,
          unfixedErrors: [],
        },
      };
    } catch (secondErr) {
      const secondMsg = secondErr instanceof Error ? secondErr.message : String(secondErr);
      return {
        ok: false,
        program: pass2.program,
        result: null,
        usedModelAutofix: true,
        fixSummary: {
          status: 'failed',
          fixedErrors: localRepairs,
          unfixedErrors: [secondMsg],
        },
      };
    }
  }
}
