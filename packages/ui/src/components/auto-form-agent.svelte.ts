import {
  projectSafeAgentRecord,
  registerWebMcpTool,
  type WebMcpInputSchema,
  type WebMcpPropertySchema,
  type WebMcpToolDefinition,
} from '@svadmin/core/webmcp';
import type { FieldDefinition, ResourceDefinition } from '@svadmin/core';

export interface AutoFormAgentBindingOptions {
  readonly getResourceName: () => string;
  readonly getResource: () => ResourceDefinition;
  readonly getMode: () => 'create' | 'edit' | 'clone' | 'show';
  readonly getAllowed: () => boolean;
  readonly getIsReadonly: () => boolean;
  readonly getIsReady: () => boolean;
  readonly getIsSubmitting: () => boolean;
  readonly getIsTainted: () => boolean;
  readonly getFormFields: () => readonly FieldDefinition[];
  readonly getValues: () => Readonly<Record<string, unknown>>;
  readonly getErrors: () => Readonly<Record<string, string | undefined>>;
  readonly setFieldValue: (key: string, value: unknown) => void;
  readonly resetForm: () => void;
  readonly submitForm: () => Promise<void>;
}

function fieldToJsonProperty(field: FieldDefinition): WebMcpPropertySchema {
  const enumValues = field.options?.map((opt) => opt.value);
  const baseType =
    field.type === 'number' || field.type === 'currency' || field.type === 'money' || field.type === 'percent'
      ? 'number'
      : field.type === 'boolean'
        ? 'boolean'
        : field.type === 'tags' || field.type === 'images' || field.type === 'multiselect' || field.type === 'array'
          ? 'array'
          : field.type === 'json' || field.type === 'jsonCode'
            ? 'object'
            : 'string';

  return {
    type: baseType,
    description: `${field.label || field.key}${field.required ? ' (required)' : ''}`,
    ...(enumValues && enumValues.length > 0 ? { enum: enumValues } : {}),
  };
}

function isFieldEditableInMode(
  field: FieldDefinition,
  mode: 'create' | 'edit' | 'clone' | 'show',
  primaryKey: string,
): boolean {
  if (mode === 'show' || field.showInForm === false || field.type === 'password') return false;
  if (field.key === primaryKey && field.showInCreate !== true && field.showInEdit !== true) return false;
  if (mode === 'edit' && field.showInEdit === false) return false;
  if ((mode === 'create' || mode === 'clone') && field.showInCreate === false) return false;
  return true;
}

function buildFillInputSchema(
  fields: readonly FieldDefinition[],
  mode: 'create' | 'edit' | 'clone' | 'show',
  primaryKey: string,
): WebMcpInputSchema {
  const properties: Record<string, WebMcpPropertySchema> = {};
  for (const field of fields) {
    if (!isFieldEditableInMode(field, mode, primaryKey)) continue;
    properties[field.key] = fieldToJsonProperty(field);
  }
  return {
    type: 'object',
    properties,
    additionalProperties: false,
  };
}

/**
 * Registers live WebMCP + `window.__SVADMIN_AGENT__` tools for an `AutoForm` instance:
 * - `svadmin_form_<resource>_inspect` (read-only)
 * - `svadmin_form_<resource>_fill` (safe draft prefill without committing mutations)
 * - `svadmin_form_<resource>_reset` (safe draft reset)
 * - `svadmin_form_<resource>_submit` (confirmation-gated mutation commit)
 */
export function bindAutoFormAgentTools(options: AutoFormAgentBindingOptions): void {
  $effect(() => {
    const resourceName = options.getResourceName();
    const mode = options.getMode();
    const allowed = options.getAllowed();
    if (!resourceName || !allowed) return;

    const resource = options.getResource();
    const primaryKey = resource.primaryKey ?? 'id';
    const fields = options.getFormFields();
    const isReadonly = options.getIsReadonly() || mode === 'show';
    const controller = new AbortController();
    const prefix = `svadmin_form_${resourceName}`;

    const tools: WebMcpToolDefinition[] = [
      {
        name: `${prefix}_inspect`,
        description: `Inspect current ${resource.label || resourceName} form mode, editable fields, sanitized draft values, and validation errors.`,
        resource: resourceName,
        component: 'AutoForm',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          requiresConfirmation: false,
        },
        execute: () => ({
          resource: resourceName,
          mode,
          ready: options.getIsReady(),
          readonly: isReadonly,
          dirty: options.getIsTainted(),
          submitting: options.getIsSubmitting(),
          values: projectSafeAgentRecord(options.getValues(), { resource }),
          errors: { ...options.getErrors() },
          fields: fields
            .filter((f) => f.showInForm !== false && f.type !== 'password')
            .map((f) => ({
              key: f.key,
              label: f.label,
              type: f.type,
              required: Boolean(f.required),
              readonly: isReadonly || !isFieldEditableInMode(f, mode, primaryKey),
              ...(f.options ? { options: f.options.map((o) => ({ label: o.label, value: o.value })) } : {}),
            })),
        }),
      },
    ];

    if (!isReadonly) {
      const editableSet = new Set(
        fields
          .filter((f) => isFieldEditableInMode(f, mode, primaryKey))
          .map((f) => f.key),
      );

      tools.push(
        {
          name: `${prefix}_fill`,
          description: `Prefill draft fields on the ${resource.label || resourceName} form without submitting to the backend so the user can review.`,
          resource: resourceName,
          component: 'AutoForm',
          inputSchema: buildFillInputSchema(fields, mode, primaryKey),
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            requiresConfirmation: false,
          },
          execute: (args) => {
            if (!options.getIsReady()) {
              throw new Error(`Form '${resourceName}' is still loading and not ready to accept draft values.`);
            }
            const applied: string[] = [];
            const rejected: string[] = [];
            for (const [key, val] of Object.entries(args)) {
              if (!editableSet.has(key)) {
                rejected.push(key);
                continue;
              }
              options.setFieldValue(key, val);
              applied.push(key);
            }
            return {
              resource: resourceName,
              mode,
              appliedFields: applied,
              rejectedFields: rejected,
              dirty: options.getIsTainted(),
              values: projectSafeAgentRecord(options.getValues(), { resource }),
            };
          },
        },
        {
          name: `${prefix}_reset`,
          description: `Reset unsaved draft modifications on the ${resource.label || resourceName} form back to its initial baseline.`,
          resource: resourceName,
          component: 'AutoForm',
          inputSchema: { type: 'object', properties: {}, additionalProperties: false },
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: true,
            requiresConfirmation: false,
          },
          execute: () => {
            options.resetForm();
            return {
              resource: resourceName,
              reset: true,
              dirty: options.getIsTainted(),
            };
          },
        },
        {
          name: `${prefix}_submit`,
          description: `Commit and submit the current ${resource.label || resourceName} form (${mode}). Requires explicit user confirmation.`,
          resource: resourceName,
          component: 'AutoForm',
          inputSchema: { type: 'object', properties: {}, additionalProperties: false },
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: mode === 'edit',
            requiresConfirmation: true,
          },
          execute: async () => {
            if (!options.getIsReady()) {
              throw new Error(`Form '${resourceName}' is not ready for submission.`);
            }
            await options.submitForm();
            const errors = options.getErrors();
            const activeErrors = Object.fromEntries(
              Object.entries(errors).filter(([, msg]) => typeof msg === 'string' && msg.length > 0),
            );
            return {
              resource: resourceName,
              mode,
              submitted: Object.keys(activeErrors).length === 0,
              errors: activeErrors,
            };
          },
        },
      );
    }

    for (const tool of tools) {
      registerWebMcpTool(tool, { signal: controller.signal });
    }

    return () => {
      controller.abort();
    };
  });
}
