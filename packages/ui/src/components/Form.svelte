<script lang="ts" module>
/* eslint-disable no-import-assign */
  import type { Snippet } from 'svelte';
  import type { FormColSpec, FormNamePath } from './form-context.svelte.js';
  export { useForm, useWatch, createFormController, type FormInstance, type FormWatchHandle, type FormNamePath, type FormRule, type FormValidateTrigger } from './form-context.svelte.js';

  export type FormColValue = number | FormColSpec;
  export interface ResponsiveFormColSpec extends FormColSpec {
    xs?: FormColValue | undefined;
    sm?: FormColValue | undefined;
    md?: FormColValue | undefined;
    lg?: FormColValue | undefined;
    xl?: FormColValue | undefined;
  }

  export interface FormValidateMessages {
    required?: string | undefined;
    whitespace?: string | undefined;
    enum?: string | undefined;
    types?: Partial<Record<'string' | 'number' | 'email' | 'url' | 'array' | 'boolean', string>> | undefined;
    string?: { min?: string | undefined; max?: string | undefined } | undefined;
    number?: { min?: string | undefined; max?: string | undefined } | undefined;
    pattern?: { mismatch?: string | undefined } | undefined;
    [key: string]: unknown;
  }

  export interface FormFieldData {
    name: FormNamePath;
    value: unknown;
    errors: string[];
    validating: boolean;
    touched: boolean;
  }

  export type FormFeedbackStatus = 'success' | 'warning' | 'error' | 'validating';
  export type FormFeedbackIcons =
    | ((info: { status: FormFeedbackStatus; errors: string[] }) => Snippet | string | undefined)
    | Partial<Record<FormFeedbackStatus, Snippet>>;

  export interface FormExtrasContextValue {
    preserve: () => boolean;
    feedbackIcons: () => FormFeedbackIcons | undefined;
    labelCol: () => ResponsiveFormColSpec | undefined;
    wrapperCol: () => ResponsiveFormColSpec | undefined;
    unregisterFieldOnUnmount: (fieldKey: string, itemPreserve?: boolean) => void;
  }

  export const FORM_EXTRAS_CONTEXT_KEY = Symbol('svadmin-form-extras');
</script>

<script lang="ts">
  import { onDestroy, onMount, setContext, untrack } from 'svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { componentMessageCatalog, componentText, resolveComponentLocale } from './component-messages.js';
  import {
    CONFIG_CONTEXT_KEY,
    hasComponentConfig,
    useComponentConfig,
    type ControlVariant,
    type ResolvedComponentConfig,
  } from './component-config.js';
  import { provideFormValuesContext } from './form-values-context.js';
  import { useOptionalFormProviderContext } from './form-provider-context.js';
  import {
    deleteByNamePath,
    getByNamePath,
    namePathToKey,
    provideDeclarativeFormContext,
    runFieldValidationDetailed,
    setByNamePath,
    type FormInstance,
    type FormLayout,
    type FormRequiredSymbol,
    type FormRule,
    type FormValidateTrigger,
    type RegisteredFormField,
  } from './form-context.svelte.js';
  import {
    scrollAndFocusInvalidFormField,
    type FormScrollToFirstErrorOption,
    type FormValidateFieldsOptions,
  } from '../form-validation-ergonomics.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';

  interface Props {
    name?: string | undefined;
    form?: FormInstance | undefined;
    model?: Record<string, unknown>;
    initialValues?: Record<string, unknown>;
    rules?: Record<string, FormRule[]>;
    layout?: FormLayout;
    labelCol?: ResponsiveFormColSpec;
    wrapperCol?: ResponsiveFormColSpec;
    labelAlign?: 'left' | 'right';
    requiredSymbol?: FormRequiredSymbol;
    requiredMark?: FormRequiredSymbol;
    colon?: boolean;
    feedback?: boolean;
    hasFeedback?: boolean;
    feedbackIcons?: FormFeedbackIcons | undefined;
    validateMessages?: FormValidateMessages | undefined;
    preserve?: boolean | undefined;
    validateTrigger?: FormValidateTrigger | FormValidateTrigger[];
    validateDebounce?: number | undefined;
    validateFirst?: boolean | 'parallel' | undefined;
    scrollToFirstError?: FormScrollToFirstErrorOption;
    variant?: ControlVariant | undefined;
    size?: 'mini' | 'small' | 'default' | 'large';
    disabled?: boolean;
    autoLabelWidth?: boolean;
    class?: string;
    style?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Form'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Form'>>;
    footer?: Snippet;
    children?: Snippet;
    onValuesChange?: (changedValues: Record<string, unknown>, allValues: Record<string, unknown>) => void;
    onFieldsChange?: (changedFields: FormFieldData[], allFields: FormFieldData[]) => void;
    onsubmit?: (values: Record<string, unknown>) => void | Promise<void>;
    onFinish?: (values: Record<string, unknown>) => void | Promise<void>;
    onsubmitFailed?: (errors: Record<string, string>) => void;
    onFinishFailed?: (errors: Record<string, string>) => void;
  }

  let {
    name: formName,
    form,
    model = $bindable<Record<string, unknown>>({}),
    initialValues,
    rules = {},
    layout: layoutProp,
    labelCol,
    wrapperCol,
    labelAlign: labelAlignProp,
    requiredSymbol,
    requiredMark,
    colon = true,
    feedback = false,
    hasFeedback,
    feedbackIcons,
    validateMessages,
    preserve = true,
    validateTrigger = 'submit',
    validateDebounce,
    validateFirst,
    scrollToFirstError: scrollToFirstErrorProp,
    variant: variantProp,
    size = 'default',
    disabled: disabledProp,
    autoLabelWidth = false,
    class: className = '',
    style: styleProp,
    classNames,
    styles,
    footer,
    children,
    onValuesChange,
    onFieldsChange,
    onsubmit,
    onFinish,
    onsubmitFailed,
    onFinishFailed,
  }: Props = $props();

  const componentConfig = useComponentConfig();
  const hasParentConfig = hasComponentConfig();
  const disabled = $derived(disabledProp ?? componentConfig.componentDisabled);
  const formDefaults = $derived(componentConfig.componentDefaults?.Form ?? {});
  const layout = $derived<FormLayout>(layoutProp ?? formDefaults.layout ?? 'horizontal');
  const labelAlign = $derived<'left' | 'right'>(labelAlignProp ?? formDefaults.labelAlign ?? 'left');
  const scrollToFirstError = $derived<FormScrollToFirstErrorOption>(
    scrollToFirstErrorProp ?? formDefaults.scrollToFirstError ?? false,
  );
  const variant = $derived<ControlVariant | undefined>(variantProp ?? formDefaults.variant ?? componentConfig.variant);

  if (hasParentConfig || untrack(() => variantProp) !== undefined) {
    setContext(CONFIG_CONTEXT_KEY, {
      get theme() { return componentConfig.theme; },
      get colorPreset() { return componentConfig.colorPreset; },
      get themeConfig() { return componentConfig.themeConfig; },
      get density() { return componentConfig.density; },
      get direction() { return componentConfig.direction; },
      get locale() { return componentConfig.locale; },
      get componentSize() { return componentConfig.componentSize; },
      get size() { return componentConfig.size; },
      get componentDisabled() { return Boolean(disabled); },
      get zIndex() { return componentConfig.zIndex; },
      get variant() { return variant; },
      get componentDefaults() { return componentConfig.componentDefaults; },
      get componentConfig() { return componentConfig.componentConfig; },
      get empty() { return componentConfig.empty; },
      get renderEmpty() { return componentConfig.renderEmpty; },
      get pagination() { return componentConfig.pagination; },
      get tablePagination() { return componentConfig.tablePagination; },
      get effectGlobalNotice() { return componentConfig.effectGlobalNotice; },
      get focusLock() { return componentConfig.focusLock; },
      get getPopupContainer() { return componentConfig.getPopupContainer; },
      get cssOverrides() { return componentConfig.cssOverrides; },
      get autoInsertSpaceInButton() { return componentConfig.autoInsertSpaceInButton; },
      get localeMessages() { return componentConfig.localeMessages; },
      get valueTypeMap() { return componentConfig.valueTypeMap; },
      get semanticClassNames() { return componentConfig.semanticClassNames; },
      get semanticStyles() { return componentConfig.semanticStyles; },
      get scopedContainer() { return componentConfig.scopedContainer; },
      get resolvedScheme() { return componentConfig.resolvedScheme; },
      get inlineCssOverrides() { return componentConfig.inlineCssOverrides; },
      get motion() { return componentConfig.motion; }, get wave() { return componentConfig.wave; },
    } satisfies ResolvedComponentConfig);
  }

  const i18n = useTranslation();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: hasParentConfig ? componentConfig.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  function resolveValidateMessageOverride(key: string): string | undefined {
    if (!validateMessages) return undefined;
    switch (key) {
      case 'validation.required': return validateMessages.required;
      case 'validation.invalidEmail': return validateMessages.types?.email;
      case 'validation.invalidUrl': return validateMessages.types?.url;
      case 'validation.invalidNumber': return validateMessages.types?.number;
      case 'validation.minLength': return validateMessages.string?.min;
      case 'validation.maxLength': return validateMessages.string?.max;
      case 'form.minValue': return validateMessages.number?.min;
      case 'form.maxValue': return validateMessages.number?.max;
      case 'validation.invalidFormat': return validateMessages.pattern?.mismatch;
      default: {
        const direct = validateMessages[key];
        return typeof direct === 'string' ? direct : undefined;
      }
    }
  }
  const translateRuleMessage = (key: string, params?: Record<string, string | number>): string => {
    const customTemplate = resolveValidateMessageOverride(key);
    if (customTemplate !== undefined) {
      let msg = customTemplate;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          msg = msg.replaceAll(`\${${k}}`, String(v)).replaceAll(`{${k}}`, String(v));
        }
      }
      return msg;
    }
    if (key in componentMessageCatalog) {
      let msg = componentText(i18n, effectiveLocale, key as keyof typeof componentMessageCatalog, componentConfig.localeMessages);
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          msg = msg.replaceAll(`{${k}}`, String(v));
        }
      }
      return msg;
    }
    return effectiveLocale !== i18n.locale
      ? translateForLocale(effectiveLocale, key, params)
      : i18n.t(key, params);
  };

  let snapshotInitial = untrack(() => ({ ...(initialValues ?? {}), ...model }));
  $effect.pre(() => {
    if (initialValues) {
      for (const [key, val] of Object.entries(initialValues)) {
        if (getByNamePath(model, key) === undefined) {
          model = setByNamePath(model, key, val);
        }
      }
    }
  });

  let formEl = $state<HTMLFormElement | null>(null);
  let measuredLabelWidthPx = $state(0);
  const formProviderCtx = useOptionalFormProviderContext();
  let errors = $state<Record<string, string>>({});
  let fieldErrorsList = $state<Record<string, readonly string[]>>({});
  let warnings = $state<Record<string, string>>({});
  let validatingFields = $state<Record<string, boolean>>({});
  let touchedFields = $state<Record<string, boolean>>({});
  let formDestroyed = false;
  const fieldRegistry = new Map<string, RegisteredFormField>();
  const dependencyMap = new Map<string, Map<string, () => void>>();
  const validateSeqMap = new Map<string, number>();
  const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const resolvedRequiredSymbol = $derived<FormRequiredSymbol>(requiredSymbol ?? requiredMark ?? true);
  const resolvedFeedback = $derived(hasFeedback ?? feedback);
  const triggerList = $derived<FormValidateTrigger[]>(
    Array.isArray(validateTrigger) ? validateTrigger : [validateTrigger],
  );

  function scheduleAutoValidate(key: string): void {
    const existing = debounceTimers.get(key);
    if (existing !== undefined) {
      clearTimeout(existing);
      debounceTimers.delete(key);
    }
    const delay = fieldRegistry.get(key)?.getValidateDebounce?.() ?? validateDebounce ?? 0;
    if (delay > 0) {
      const timer = setTimeout(() => {
        debounceTimers.delete(key);
        if (!formDestroyed) void validateField(key);
      }, delay);
      debounceTimers.set(key, timer);
    } else {
      void validateField(key);
    }
  }

  function buildFieldData(key: string): FormFieldData {
    const list = fieldErrorsList[key];
    return {
      name: key,
      value: getByNamePath(model, key),
      errors: list && list.length > 0 ? [...list] : (errors[key] ? [errors[key]] : []),
      validating: Boolean(validatingFields[key]),
      touched: Boolean(touchedFields[key]),
    };
  }

  function emitFieldsChange(changedKeys: string[]): void {
    if (!onFieldsChange || changedKeys.length === 0) return;
    const allKeys = Array.from(new Set([...fieldRegistry.keys(), ...Object.keys(model), ...changedKeys]));
    onFieldsChange(changedKeys.map(buildFieldData), allKeys.map(buildFieldData));
  }

  function getFieldValue(name: FormNamePath): unknown {
    return getByNamePath(model, name);
  }

  function setFieldValue(name: FormNamePath, nextValue: unknown): void {
    model = setByNamePath(model, name, nextValue);
    const key = namePathToKey(name);
    const changedPatch = setByNamePath({}, name, nextValue);
    touchedFields = { ...touchedFields, [key]: true };
    onValuesChange?.(changedPatch, model);
    if (formName) formProviderCtx?.notifyFormChange(formName, changedPatch, model);
    emitFieldsChange([key]);
    notifyFieldChange(name);
  }

  function setFieldsValue(values: Record<string, unknown>): void {
    let nextModel = { ...model };
    const changedKeys: string[] = [];
    for (const [key, val] of Object.entries(values)) {
      nextModel = setByNamePath(nextModel, key, val);
      changedKeys.push(namePathToKey(key));
    }
    model = nextModel;
    const changedPatch = { ...values };
    onValuesChange?.(changedPatch, model);
    if (formName) formProviderCtx?.notifyFormChange(formName, changedPatch, model);
    emitFieldsChange(changedKeys);
    for (const key of Object.keys(values)) {
      notifyFieldChange(key);
    }
  }

  function getRules(name: FormNamePath): FormRule[] {
    const key = namePathToKey(name);
    const rawStr = typeof name === 'string' ? name : key;
    const formLevel = rules[key] ?? (rawStr !== key ? rules[rawStr] : undefined) ?? [];
    const fieldLevel = fieldRegistry.get(key)?.getRules() ?? [];
    return [...formLevel, ...fieldLevel];
  }

  function effectiveTriggersFor(key: string): FormValidateTrigger[] {
    return fieldRegistry.get(key)?.getTriggers?.() ?? triggerList;
  }

  function notifyFieldChange(name: FormNamePath): void {
    const key = namePathToKey(name);
    if (effectiveTriggersFor(key).includes('change')) {
      scheduleAutoValidate(key);
    }
    const deps = dependencyMap.get(key);
    if (deps) {
      for (const cb of deps.values()) {
        cb();
      }
    }
  }

  function notifyFieldBlur(name: FormNamePath): void {
    const key = namePathToKey(name);
    touchedFields = { ...touchedFields, [key]: true };
    emitFieldsChange([key]);
    if (effectiveTriggersFor(key).includes('blur')) {
      scheduleAutoValidate(key);
    }
  }

  export async function validateField(name: FormNamePath): Promise<string | undefined> {
    const key = namePathToKey(name);
    const pendingTimer = debounceTimers.get(key);
    if (pendingTimer !== undefined) {
      clearTimeout(pendingTimer);
      debounceTimers.delete(key);
    }
    const entry = fieldRegistry.get(key);
    const fieldRules = getRules(key);
    const reqFlag = entry?.getRequired() ?? false;
    const labelText = entry?.getLabel?.() ?? key;
    const effectiveFirst = entry?.getValidateFirst?.() ?? validateFirst;
    const seq = (validateSeqMap.get(key) ?? 0) + 1;
    validateSeqMap.set(key, seq);
    validatingFields = { ...validatingFields, [key]: true };
    entry?.setValidating?.(true);

    try {
      const outcome = await runFieldValidationDetailed(
        getByNamePath(model, key),
        model,
        fieldRules,
        reqFlag,
        labelText,
        (msgKey, msgParams) => translateRuleMessage(msgKey, { label: labelText, name: key, ...msgParams }),
        effectiveFirst !== undefined ? { validateFirst: effectiveFirst } : undefined,
      );
      if (validateSeqMap.get(key) !== seq) return outcome.error;
      if (outcome.warning) {
        warnings = { ...warnings, [key]: outcome.warning };
        entry?.setWarning?.(outcome.warning);
      } else if (key in warnings) {
        const nextWarnings = { ...warnings };
        Reflect.deleteProperty(nextWarnings, key);
        warnings = nextWarnings;
        entry?.setWarning?.(undefined);
      } else {
        entry?.setWarning?.(undefined);
      }
      if (outcome.error) {
        errors = { ...errors, [key]: outcome.error };
        fieldErrorsList = { ...fieldErrorsList, [key]: outcome.errors ?? [outcome.error] };
        entry?.setError(outcome.error);
      } else if (key in errors) {
        const nextErrors = { ...errors };
        const nextErrList = { ...fieldErrorsList };
        Reflect.deleteProperty(nextErrors, key);
        Reflect.deleteProperty(nextErrList, key);
        errors = nextErrors;
        fieldErrorsList = nextErrList;
        entry?.setError(undefined);
      } else {
        entry?.setError(undefined);
      }
      emitFieldsChange([key]);
      return outcome.error;
    } finally {
      if (validateSeqMap.get(key) === seq) {
        const nextValidating = { ...validatingFields };
        Reflect.deleteProperty(nextValidating, key);
        validatingFields = nextValidating;
        entry?.setValidating?.(false);
      }
    }
  }

  export async function validateFields(
    names?: FormNamePath[],
    options?: FormValidateFieldsOptions,
  ): Promise<{ valid: boolean; values: Record<string, unknown>; errors: Record<string, string>; warnings: Record<string, string> }> {
    const targets = names && names.length > 0
      ? names.map(namePathToKey)
      : Array.from(new Set([...Object.keys(rules).map(namePathToKey), ...fieldRegistry.keys()]));
    const collectedErrors: Record<string, string> = {};
    const collectedWarnings: Record<string, string> = {};
    if (options?.validateOnly) {
      for (const fieldName of targets) {
        const entry = fieldRegistry.get(fieldName);
        const labelText = entry?.getLabel?.() ?? fieldName;
        const effFirst = entry?.getValidateFirst?.() ?? validateFirst;
        const out = await runFieldValidationDetailed(
          getByNamePath(model, fieldName),
          model,
          getRules(fieldName),
          entry?.getRequired() ?? false,
          labelText,
          (msgKey, msgParams) => translateRuleMessage(msgKey, { label: labelText, name: fieldName, ...msgParams }),
          effFirst !== undefined ? { validateFirst: effFirst } : undefined,
        );
        if (out.error) collectedErrors[fieldName] = out.error;
        if (out.warning) collectedWarnings[fieldName] = out.warning;
      }
      return { valid: Object.keys(collectedErrors).length === 0, values: { ...model }, errors: collectedErrors, warnings: collectedWarnings };
    }
    for (const fieldName of targets) {
      const err = await validateField(fieldName);
      if (err) collectedErrors[fieldName] = err;
      if (warnings[fieldName]) collectedWarnings[fieldName] = warnings[fieldName];
    }
    return { valid: Object.keys(collectedErrors).length === 0, values: { ...model }, errors: collectedErrors, warnings: collectedWarnings };
  }

  export async function validate(options?: FormValidateFieldsOptions) {
    return validateFields(undefined, options);
  }

  export function clearValidate(names?: FormNamePath[]): void {
    if (!names || names.length === 0) {
      errors = {};
      warnings = {};
      validatingFields = {};
      for (const entry of fieldRegistry.values()) {
        entry.setError(undefined);
        entry.setWarning?.(undefined);
        entry.setValidating?.(false);
      }
      return;
    }
    const next = { ...errors };
    const nextWarn = { ...warnings };
    const nextVal = { ...validatingFields };
    for (const rawName of names) {
      const key = namePathToKey(rawName);
      Reflect.deleteProperty(next, key);
      Reflect.deleteProperty(nextWarn, key);
      Reflect.deleteProperty(nextVal, key);
      const entry = fieldRegistry.get(key);
      entry?.setError(undefined);
      entry?.setWarning?.(undefined);
      entry?.setValidating?.(false);
    }
    errors = next;
    warnings = nextWarn;
    validatingFields = nextVal;
  }

  export function resetFields(names?: FormNamePath[]): void {
    if (!names || names.length === 0) {
      let nextModel: Record<string, unknown> = structuredCloneSafe(snapshotInitial);
      for (const [key, entry] of fieldRegistry.entries()) {
        const initVal = entry.getInitialValue();
        if (getByNamePath(nextModel, key) === undefined && initVal !== undefined) {
          nextModel = setByNamePath(nextModel, key, initVal);
        }
      }
      model = nextModel;
      clearValidate();
      return;
    }
    let nextModel = { ...model };
    for (const rawName of names) {
      const key = namePathToKey(rawName);
      const entry = fieldRegistry.get(key);
      const snapVal = getByNamePath(snapshotInitial, key);
      const fallback = snapVal !== undefined ? snapVal : entry?.getInitialValue();
      if (fallback === undefined) nextModel = deleteByNamePath(nextModel, key);
      else nextModel = setByNamePath(nextModel, key, fallback);
    }
    model = nextModel;
    clearValidate(names);
  }

  function structuredCloneSafe(obj: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (Array.isArray(v)) out[k] = v.map((item) => (item && typeof item === 'object' ? { ...(item as Record<string, unknown>) } : item));
      else if (v && typeof v === 'object') out[k] = { ...(v as Record<string, unknown>) };
      else out[k] = v;
    }
    return out;
  }

  export function scrollToField(
    name: FormNamePath,
    options?: Exclude<Parameters<HTMLElement['scrollIntoView']>[0], boolean | undefined>,
  ): void {
    if (!formEl) return;
    const key = namePathToKey(name);
    const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(key) : key;
    const target = formEl.querySelector<HTMLElement>(`[data-field="${escaped}"]`);
    target?.scrollIntoView?.(options ?? { behavior: 'smooth', block: 'center' });
  }

  function syncAutoLabelWidth(): void {
    if (!autoLabelWidth || layout !== 'horizontal' || !formEl) {
      measuredLabelWidthPx = 0;
      return;
    }
    const labels = Array.from(formEl.querySelectorAll<HTMLElement>('.svadmin-form-item__label'));
    let maxW = 0;
    for (const lbl of labels) {
      const prevWidth = lbl.style.width;
      lbl.style.width = 'auto';
      const w = Math.max(lbl.scrollWidth, lbl.getBoundingClientRect().width);
      lbl.style.width = prevWidth;
      if (w > maxW) maxW = w;
    }
    if (maxW > 0) measuredLabelWidthPx = Math.ceil(maxW);
  }

  onMount(() => {
    syncAutoLabelWidth();
    if (!formEl || typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(() => syncAutoLabelWidth());
    mo.observe(formEl, { childList: true, subtree: true });
    return () => mo.disconnect();
  });

  $effect(() => {
    void [autoLabelWidth, layout];
    syncAutoLabelWidth();
  });

  const hostBinding = {
    getFieldsValue: () => ({ ...model }),
    getFieldValue,
    setFieldValue,
    setFieldsValue,
    resetFields,
    validate,
    validateFields,
    clearValidate,
    scrollToField,
  };

  $effect(() => {
    if (!form) return;
    form._bindFormHost(hostBinding);
  });

  $effect(() => {
    if (!formName || !formProviderCtx) return;
    return formProviderCtx.registerForm(formName, hostBinding);
  });

  onDestroy(() => {
    formDestroyed = true;
    for (const timer of debounceTimers.values()) clearTimeout(timer);
    debounceTimers.clear();
    form?._bindFormHost(null);
  });

  setContext<FormExtrasContextValue>(FORM_EXTRAS_CONTEXT_KEY, {
    preserve: () => preserve,
    feedbackIcons: () => feedbackIcons,
    labelCol: () => labelCol,
    wrapperCol: () => wrapperCol,
    unregisterFieldOnUnmount: (fieldKey, itemPreserve) => {
      if (formDestroyed) return;
      if (itemPreserve ?? preserve) return;
      if (getByNamePath(model, fieldKey) !== undefined) {
        model = deleteByNamePath(model, fieldKey);
        onValuesChange?.({ [fieldKey]: undefined }, model);
      }
      if (fieldKey in errors) {
        const nextErrors = { ...errors };
        Reflect.deleteProperty(nextErrors, fieldKey);
        errors = nextErrors;
      }
      emitFieldsChange([fieldKey]);
    },
  });

  provideFormValuesContext({
    get values() {
      return model;
    },
    setFieldValue,
  });

  provideDeclarativeFormContext({
    layout: () => layout,
    labelCol: () => labelCol,
    wrapperCol: () => wrapperCol,
    labelAlign: () => labelAlign,
    requiredSymbol: () => resolvedRequiredSymbol,
    colon: () => colon,
    feedback: () => resolvedFeedback,
    validateTrigger: () => triggerList,
    size: () => size,
    disabled: () => disabled,
    getModel: () => model,
    getFieldValue,
    getRules,
    getError: (name) => errors[namePathToKey(name)],
    getWarning: (name) => warnings[namePathToKey(name)],
    isValidating: (name) => Boolean(validatingFields[namePathToKey(name)]),
    setFieldValue,
    registerField: (entry) => {
      const key = namePathToKey(entry.name);
      fieldRegistry.set(key, entry);
      untrack(() => {
        const existingVal = getByNamePath(model, key);
        const itemInit = entry.getInitialValue();
        if (existingVal === undefined && itemInit !== undefined) {
          model = setByNamePath(model, key, itemInit);
          if (getByNamePath(snapshotInitial, key) === undefined) {
            snapshotInitial = setByNamePath(snapshotInitial, key, itemInit);
          }
        } else if (getByNamePath(snapshotInitial, key) === undefined && existingVal !== undefined) {
          snapshotInitial = setByNamePath(snapshotInitial, key, existingVal);
        }
      });
      return () => {
        if (fieldRegistry.get(key) === entry) {
          fieldRegistry.delete(key);
        }
      };
    },
    validateField,
    notifyFieldChange,
    notifyFieldBlur,
    subscribeDependencies: (fieldName, deps, callback) => {
      const targetKey = namePathToKey(fieldName);
      const depKeys = deps.map(namePathToKey);
      for (const dep of depKeys) {
        let listeners = dependencyMap.get(dep);
        if (!listeners) {
          listeners = new Map();
          dependencyMap.set(dep, listeners);
        }
        listeners.set(targetKey, callback);
      }
      return () => {
        for (const dep of depKeys) {
          dependencyMap.get(dep)?.delete(targetKey);
        }
      };
    },
  });

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const res = await validate();
    if (!res.valid) {
      const firstErrorField = Object.keys(res.errors)[0];
      if (scrollToFirstError && firstErrorField) {
        scrollAndFocusInvalidFormField(formEl, firstErrorField, scrollToFirstError);
      }
      onsubmitFailed?.(res.errors);
      onFinishFailed?.(res.errors);
      return;
    }
    await onsubmit?.(res.values);
    await onFinish?.(res.values);
    if (formName) await formProviderCtx?.notifyFormFinish(formName, res.values);
  }

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Form',
      props: { layout, labelAlign, variant, size, disabled, autoLabelWidth },
      configClassNames: componentConfig.semanticClassNames,
      configStyles: componentConfig.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<form
  bind:this={formEl}
  data-svadmin-component="Form"
  data-layout={layout}
  data-label-align={labelAlign}
  data-control-variant={variant}
  data-size={size}
  data-disabled={disabled ? 'true' : undefined}
  data-auto-label-width={autoLabelWidth ? 'true' : undefined}
  style={joinInlineStyles(autoLabelWidth && measuredLabelWidthPx > 0 ? `--svadmin-form-auto-label-width:${measuredLabelWidthPx}px` : undefined, styleProp, anatomy.styles.root)}
  class={cn(
    'svadmin-declarative-form w-full data-[auto-label-width=true]:[&_.svadmin-form-item__label]:w-[var(--svadmin-form-auto-label-width,auto)] data-[auto-label-width=true]:[&_.svadmin-form-item__label]:min-w-[var(--svadmin-form-auto-label-width,auto)] data-[auto-label-width=true]:[&_.svadmin-form-item__label]:flex-none',
    layout === 'inline' ? 'flex flex-wrap items-start gap-x-4 gap-y-3' : 'space-y-4',
    anatomy.classes.root,
    className,
  )}
  onsubmit={handleSubmit}
  novalidate
>
  <fieldset disabled={disabled || undefined} class={cn(anatomy.classes.body || anatomy.styles.body ? 'block min-w-0 border-0 p-0 m-0' : 'contents', anatomy.classes.body)} style={anatomy.styles.body}>
    {@render children?.()}
  </fieldset>
  {#if footer}
    <div class={cn('svadmin-form__footer', anatomy.classes.footer)} style={anatomy.styles.footer}>
      {@render footer()}
    </div>
  {/if}
</form>
