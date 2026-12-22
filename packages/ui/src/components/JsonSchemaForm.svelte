<script lang="ts">
  import {
    applySchemaFormComputed,
    assertSchemaFormSchema,
    isSchemaFormNodeDisabled,
    isSchemaFormNodeRequired,
    isSchemaFormNodeVisible,
    type SchemaFormLayoutGroup,
    type SchemaFormSchema,
  } from '@svadmin/core/schema-form';
  import SchemaFormLayoutShell from './SchemaFormLayoutShell.svelte';
  import { tick, onDestroy, untrack, type Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentText } from './component-messages.js';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';
  import {
    initializeSchemaForm, schemaFormArrayItem,
    schemaFormSnapshot, writeSchemaFormPath,
  } from './json-schema-form-state.js';
  import {
    readRecursiveSchemaForm, schemaFormPointer,
    type RecursiveSchemaFormNode,
  } from './enterprise/recursive-schema-form.js';
  import { resolveSchemaFormReferences } from './enterprise/schema-form-references.js';
  import { parseSchemaNumber, type SchemaFormIssue } from './enterprise/json-schema-form.js';
  import { buildFreshSchemaValues, choices, collectStepFieldKeys, discriminatorLocked, getSchemaLayoutGroups, mapSchemaRuleErrors, mergeDefaults, mergeLightFilterPatch, nodeType, normalizeFieldValueForSchema, normalizeSchemaPathSegments, pathReadonly, readSchemaPath, RICH_BETA_VALUE_TYPES, shiftArrayIssues, validateSchemaSubmission, type JsonSchema } from './json-schema-form-helpers.js';
  import { applyBetaConvertValues, applyBetaTransforms, buildBetaFieldDefinition, collectBetaDependencyFilter, columnsToJsonSchema, getBetaSchemaMeta, hasDependencyValuesChanged, pickDependencyValues, resolveBetaFieldMeta, schemaPropertiesToLightFilterItems, seedBetaColumnDefaults } from './beta-schema-columns.js';
  import FieldRenderer from './FieldRenderer.svelte';
  import SchemaFormListBlock from './pro-form/SchemaFormListBlock.svelte';
  import SchemaFormSetBlock from './pro-form/SchemaFormSetBlock.svelte';
  import SchemaFormOneOfBlock from './pro-form/SchemaFormOneOfBlock.svelte';
  import SchemaFormPrimitiveField from './pro-form/SchemaFormPrimitiveField.svelte';
  import SchemaFormArrayBlock from './pro-form/SchemaFormArrayBlock.svelte';
  import SchemaFormFooter from './pro-form/SchemaFormFooter.svelte';
  import SchemaFormGroupSection from './pro-form/SchemaFormGroupSection.svelte';
  import SchemaFormQueryItems from './pro-form/SchemaFormQueryItems.svelte';
  import SchemaStepsBar from './pro-form/SchemaStepsBar.svelte';
  import {
    provideProFormContext,
    type ProFormInstance,
  } from './pro-form/pro-form-context.svelte.js';
  import {
    clearSchemaUrlParams,
    createSchemaFormInstance,
    hasSchemaFormListDependency,
    readSchemaUrlOverrides,
    resolveSchemaDependencyNodeNames,
    writeSchemaUrlParam,
    writeSchemaUrlSnapshot,
    type JsonSchemaFormProps,
  } from './pro-form/schema-form-runtime-helpers.js';
  import { omitNilValues } from './auto-form-pro-utils.js';
  import { focusFirstActionableControl, formLayoutStyle, scrollFieldIntoView } from './auto-form-values.js';

  let {
    schema: schemaProp,
    columns,
    steps,
    current = $bindable<number | undefined>(undefined),
    onStepChange,
    stepsRender,
    value = $bindable({}),
    onsubmit,
    params: formParams,
    request: formRequest,
    onRequestError,
    formRef,
    omitNil = false,
    syncToUrl = false,
    syncToUrlAsImportant = false,
    extraUrlParams,
    onValuesChange,
    onReset,
    submitText = 'Submit Form',
    submitter,
    disabled = false,
    readonly = false,
    locale,
    onerror,
    onvalidationerror,
    onschemaerror,
    referenceDocuments = {},
    idPrefix,
    layout = 'vertical',
    layoutType = 'Form',
    open = $bindable(false),
    title,
    triggerText,
    trigger,
    onopenchange,
    labelWidth,
    labelAlign = 'left',
    labelCol,
    wrapperCol,
    size = 'default',
    validateTrigger = 'submit',
    autoFocusFirstInput = false,
    scrollToFirstError = true,
    grid = false,
    rowProps,
    colProps,
    cols = 3,
    defaultCollapsed = true,
    collapsed = $bindable(),
    defaultColsNumber,
    optionRender,
    shouldUpdate = true,
    class: className = '',
  }: JsonSchemaFormProps = $props();

  const i18n = useTranslation();
  const instanceId = $props.id();
  const prefix = $derived(idPrefix ?? `json-form-${instanceId}`);
  const formId = $derived(`${prefix}-form`);

  let dependencySnapshot = $state<Record<string, unknown>>(untrack(() => seedBetaColumnDefaults(columns, value)));
  const dependencyFilter = $derived(collectBetaDependencyFilter(columns, dependencySnapshot));
  let lastObservedSig = untrack(() => JSON.stringify(value));
  $effect.pre(() => {
    const sig = JSON.stringify(value);
    if (sig === lastObservedSig) return;
    const prev = dependencySnapshot;
    lastObservedSig = sig;
    if (shouldUpdate === false) return;
    if (typeof shouldUpdate === 'function' && !shouldUpdate({ ...value }, prev)) return;
    if (
      columns
      && columns.length > 0
      && !dependencyFilter.watchAll
      && dependencyFilter.names.length > 0
      && !hasDependencyValuesChanged(value, prev, dependencyFilter.names)
    ) {
      return;
    }
    dependencySnapshot = { ...value };
  });

  const schema = $derived<JsonSchema>(
    columns && columns.length > 0
      ? (columnsToJsonSchema(columns, title, dependencySnapshot, steps) as JsonSchema)
      : (schemaProp ?? { type: 'object', properties: {} }),
  );
  const schemaMeta = $derived(getBetaSchemaMeta(schema));
  const triggerList = $derived(Array.isArray(validateTrigger) ? validateTrigger : [validateTrigger]);
  const activeLocale = $derived(locale ?? i18n.locale);
  const labels = $derived({
    add: componentText(i18n, activeLocale, 'schemaForm.addItem'),
    remove: componentText(i18n, activeLocale, 'schemaForm.removeItem'),
    empty: componentText(i18n, activeLocale, 'schemaForm.emptyItems'),
    failed: componentText(i18n, activeLocale, 'schemaForm.submitFailed'),
    invalid: componentText(i18n, activeLocale, 'schemaForm.invalidInput'),
  });
  let isSubmitting = $state(false);
  let requestLoading = $state(false);
  let activeStepIndex = $state(untrack(() => current ?? 0));
  $effect(() => {
    if (current !== undefined && current !== activeStepIndex) activeStepIndex = current;
  });
  function setStepIndex(next: number): void {
    if (next === activeStepIndex) return;
    activeStepIndex = next;
    if (current !== undefined) current = next;
    onStepChange?.(next);
  }
  const urlSyncedKeys = new Set<string>();

  let urlSeeded = false;
  $effect.pre(() => {
    if (!urlSeeded) {
      urlSeeded = true;
      const patch = readSchemaUrlOverrides(syncToUrl, syncToUrlAsImportant, value, urlSyncedKeys);
      if (Object.keys(patch).length > 0) {
        value = syncToUrlAsImportant ? { ...value, ...patch } : { ...patch, ...value };
      }
    }
  });
  const resolution = $derived(resolveSchemaFormReferences(schema, referenceDocuments));
  const resolvedSchema = $derived(resolution.schema);
  const model = $derived(readRecursiveSchemaForm(resolvedSchema));
  const coreSchema = $derived.by(() => {
    if (!resolvedSchema) return undefined;
    try { assertSchemaFormSchema(resolvedSchema as SchemaFormSchema); return resolvedSchema as SchemaFormSchema; }
    catch { return undefined; }
  });
  const configurationIssues = $derived(resolution.issues.length
    ? resolution.issues
    : model.issues.length && !coreSchema ? model.issues : []);
  let validationIssues = $state<SchemaFormIssue[]>([]);
  let ruleErrorMessages = $state<Record<string, string>>({});
  let parseIssues = $state<SchemaFormIssue[]>([]);
  let failure = $state<'invalid' | 'failed' | null>(null);
  let formElement = $state<HTMLFormElement | undefined>(undefined);
  let embedElement = $state<HTMLDivElement | undefined>(undefined);
  let destroyed = false;
  let authorityRevision = 0;
  let identity: readonly unknown[] = [];
  let internalValue: Record<string, unknown> | undefined;
  let convertSeeded = false;
  $effect.pre(() => {
    if (convertSeeded || !schemaMeta) return;
    convertSeeded = true;
    if (Object.keys(schemaMeta.convertValueMap).length > 0 || Object.keys(schemaMeta.formListMetas).length > 0) {
      const converted = applyBetaConvertValues(value, schemaMeta);
      if (JSON.stringify(converted) !== JSON.stringify(value)) {
        value = converted;
        internalValue = converted;
      }
    }
  });

  const prepared = $derived.by(() => {
    try {
      if (configurationIssues.length || !resolvedSchema) return { ok: false as const };
      const seeded = mergeDefaults(resolvedSchema as JsonSchema, value, true);
      return { ok: true as const, value: initializeSchemaForm(resolvedSchema as JsonSchema, seeded as Record<string, unknown>) };
    } catch {
      return { ok: false as const };
    }
  });
  const computedValue = $derived.by(() => {
    if (!coreSchema || !prepared.ok) return undefined;
    try {
      const result = applySchemaFormComputed(coreSchema, prepared.value);
      return result !== null && typeof result === 'object' && !Array.isArray(result)
        ? result as Record<string, unknown>
        : undefined;
    } catch {
      return undefined;
    }
  });
  const layoutGroups = (node: JsonSchema) => getSchemaLayoutGroups(coreSchema, node);
  const locked = $derived(disabled || readonly || isSubmitting || !prepared.ok);
  const lightFilterItems = $derived(
    layoutType === 'LightFilter'
      ? schemaPropertiesToLightFilterItems(resolvedSchema?.properties, schemaMeta)
      : [],
  );
  let reportedConfiguration = '';
  let reportedSchema: JsonSchema | undefined;
  $effect.pre(() => {
    const issues = configurationIssues;
    if (!issues.length) {
      reportedConfiguration = '';
      reportedSchema = schema;
      return;
    }
    const fingerprint = issues.map(issue => `${issue.code}@${issue.path}`).join('|');
    if (schema === reportedSchema && fingerprint === reportedConfiguration) return;
    reportedConfiguration = fingerprint;
    reportedSchema = schema;
    untrack(() => {
      try { onschemaerror?.(issues.map(issue => ({ ...issue }))); }
      catch { /* 配置观察者不参与可用性判定。 */ }
    });
  });
  $effect.pre(() => {
    const next = [schema, value, disabled, readonly, onsubmit];
    untrack(() => {
      if (next.some((part, index) => part !== identity[index])) {
        authorityRevision += 1;
        failure = null;
        validationIssues = [];
        ruleErrorMessages = {};
        if (schema !== identity[0] || value !== internalValue) parseIssues = [];
        internalValue = undefined;
      }
      identity = next;
    });
  });
  onDestroy(() => { destroyed = true; });

  function getRootEl(): HTMLElement | undefined {
    return layoutType === 'Embed' || layoutType === 'QueryFilter' || layoutType === 'LightFilter' ? embedElement : formElement;
  }
  function editable(): boolean {
    const rootEl = getRootEl();
    return !destroyed && !disabled && !readonly && !isSubmitting && prepared.ok
      && !rootEl?.closest('fieldset[disabled]');
  }
  function isReadonlyPath(path: readonly string[]): boolean {
    return pathReadonly(resolvedSchema, prepared.ok ? prepared.value : value, path);
  }
  function isDiscriminatorLocked(path: readonly string[]): boolean {
    return discriminatorLocked(resolvedSchema, prepared.ok ? prepared.value : value, path);
  }
  function invalid(issues: SchemaFormIssue[], messages: Record<string, string> = {}): void {
    failure = 'invalid';
    validationIssues = issues;
    ruleErrorMessages = messages;
    try { onvalidationerror?.(issues); } catch { /* Observers do not authorize submission. */ }
  }
  function fieldErrorMsg(path: readonly string[]): string | undefined {
    return ruleErrorMessages[schemaFormPointer(path)];
  }
  function fieldInvalid(path: readonly string[]): boolean {
    const ptr = schemaFormPointer(path);
    return [...validationIssues, ...parseIssues].some(issue => issue.path === ptr);
  }
  function writeNumber(path: string[], input: HTMLInputElement): void {
    if (!editable() || isReadonlyPath(path)) return;
    const pointer = schemaFormPointer(path);
    parseIssues = parseIssues.filter(issue => issue.path !== pointer);
    try {
      if (input.validity.badInput) throw new Error('Invalid numeric input');
      writePath(path, parseSchemaNumber(input.value));
    } catch {
      parseIssues = [...parseIssues, { path: pointer, code: 'invalid-value' }];
      invalid(parseIssues);
    }
  }
  const resolvedOptionRender = $derived(submitter === false ? false : optionRender);
  const shellBaseOpts = $derived(definedOptions({
    title, triggerText, trigger, onopenchange, defaultColsNumber, labelWidth,
    searchText: typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined,
    resetText: typeof submitter === 'object' ? submitter.searchConfig?.resetText : undefined,
    showResetButton: typeof submitter === 'object' ? !submitter.resetButtonProps?.hidden : undefined,
    optionRender: resolvedOptionRender,
  }));
  const isOverlayLayout = $derived(layoutType === 'ModalForm' || layoutType === 'DrawerForm');
  const isEmbedLayout = $derived(layoutType === 'Embed' || layoutType === 'QueryFilter' || layoutType === 'LightFilter');
  const readPath = (path: string[]): unknown => readSchemaPath(computedValue ?? (prepared.ok ? prepared.value : {}), path);
  function writePath(path: string[], nextValue: unknown): boolean {
    if (!editable() || !prepared.ok || isReadonlyPath(path)) return false;
    try {
      value = path.length ? writeSchemaFormPath(prepared.value, path, nextValue) : schemaFormSnapshot(nextValue);
      internalValue = value;
      failure = null;
      validationIssues = [];
      const ptr = schemaFormPointer(path);
      if (ruleErrorMessages[ptr]) {
        const { [ptr]: _drop, ...rest } = ruleErrorMessages;
        ruleErrorMessages = rest;
      }
      if (path.length > 0) {
        const k = path.join('.');
        onValuesChange?.({ [k]: nextValue }, value);
        writeSchemaUrlParam(syncToUrl, syncToUrlAsImportant, k, nextValue, urlSyncedKeys, applyBetaTransforms(value, schemaMeta), extraUrlParams);
        if (triggerList.includes('change')) void validateTriggerPath(path);
      }
      return true;
    } catch { failure = 'invalid'; return false; }
  }
  async function validateTriggerPath(path?: readonly string[]): Promise<void> {
    if (!prepared.ok) return;
    const keys = path?.[0] ? new Set([path[0]]) : undefined;
    const maybe = runValidation(keys);
    const verdict = maybe instanceof Promise ? await maybe : maybe;
    if (!verdict.ok) {
      validationIssues = verdict.problems;
      ruleErrorMessages = verdict.messages;
      failure = 'invalid';
    }
  }
  const schemaFormApi: ProFormInstance = createSchemaFormInstance({
    readPath,
    writePath: (path, nextVal) => {
      const key = path.join('.');
      const conv = schemaMeta?.convertValueMap[key];
      const finalVal = conv ? conv(nextVal, value) : nextVal;
      return writePath(path, finalVal);
    },
    normalizeSegments: normalizeSchemaPathSegments,
    getValuesSnapshot: () => ({ ...(prepared.ok ? prepared.value : value) }),
    runValidation: () => runValidation(),
    reset: handleQueryReset,
    submit: executeSubmit,
  });
  let autoFocused = false;
  $effect(() => {
    const rootEl = getRootEl();
    if (!autoFocusFirstInput || autoFocused || !rootEl || readonly || disabled) return;
    autoFocused = true;
    queueMicrotask(() => {
      const target = getRootEl();
      if (target) focusFirstActionableControl(target);
    });
  });
  $effect(() => {
    formRef?.(schemaFormApi);
  });

  const formParamsSig = $derived(formParams ? JSON.stringify(formParams) : '');
  $effect(() => {
    void formParamsSig;
    const loader = formRequest;
    if (!loader) return;
    let cancelled = false;
    requestLoading = true;
    void loader(formParams)
      .then((res) => {
        if (!cancelled && res && typeof res === 'object') {
          const merged = Object.fromEntries(
            Object.entries({ ...value, ...res }).filter(([, v]) => v !== undefined),
          );
          const converted = applyBetaConvertValues(merged, schemaMeta);
          value = syncToUrlAsImportant ? { ...converted, ...readSchemaUrlOverrides(syncToUrl, syncToUrlAsImportant, converted, urlSyncedKeys) } : converted;
          internalValue = value;
        }
      })
      .catch((err) => { if (!cancelled) onRequestError?.(err); })
      .finally(() => { if (!cancelled) requestLoading = false; });
    return () => { cancelled = true; };
  });
  provideProFormContext({
    get values() { return prepared.ok ? prepared.value : value; },
    get errors() { return mapSchemaRuleErrors(ruleErrorMessages); },
    get readonly() { return readonly; },
    get disabled() { return disabled; },
    get size() { return size; },
    get layout() { return layout; },
    get labelWidth() { return labelWidth; },
    get labelAlign() { return labelAlign; },
    get labelCol() { return labelCol; },
    get wrapperCol() { return wrapperCol; },
    get grid() { return grid; },
    get colProps() { return colProps; },
    get submitting() { return isSubmitting; },
    get validateTrigger() { return validateTrigger; },
    get autoFocusFirstInput() { return autoFocusFirstInput; },
    get formRef() { return schemaFormApi; },
    getValue: (n) => schemaFormApi.getFieldValue(n),
    setValue: (n, v) => schemaFormApi.setFieldValue(n, v),
    getPathValue: (n) => schemaFormApi.getFieldValue(n),
    setPathValue: (n, v) => schemaFormApi.setFieldValue(n, v),
    registerField: () => () => {},
    notifyFieldBlur: (n) => { if (triggerList.includes('blur')) void validateTriggerPath([String(n).split('.')[0] ?? '']); },
    validateField: async () => true,
    validateAll: schemaFormApi.validateAll,
    reset: handleQueryReset,
    submit: executeSubmit,
  });
  function editArrayField(path: string[], itemSchema: JsonSchema): void {
    addArrayItem(path, itemSchema);
  }
  function addArrayItem(path: string[], itemSchema: JsonSchema): void {
    if (!editable()) return;
    const current = readPath(path);
    const items = Array.isArray(current) ? current : [];
    try { writePath(path, [...items, schemaFormArrayItem(itemSchema)]); } catch { failure = 'invalid'; }
  }
  function removeArrayItem(path: string[], index: number): void {
    if (!editable()) return;
    const current = readPath(path);
    if (!Array.isArray(current) || !Number.isSafeInteger(index) || index < 0 || index >= current.length) return;
    const nextIssues = shiftArrayIssues(parseIssues, path, index);
    if (writePath(path, current.filter((_, itemIndex) => itemIndex !== index))) parseIssues = nextIssues;
  }
  const runValidation = (targetKeys?: ReadonlySet<string>) => validateSchemaSubmission({
    model, preparedValue: prepared.ok ? prepared.value : {}, coreSchema, resolvedSchema, schemaMeta, parseIssues, targetKeys,
  });
  async function reportInvalidVerdict(problems: SchemaFormIssue[], messages: Record<string, string>): Promise<void> {
    invalid(problems, messages);
    await tick();
    const firstInvalid = getRootEl()?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
    if (firstInvalid) {
      if (scrollToFirstError) scrollFieldIntoView(firstInvalid);
      firstInvalid.focus();
    }
  }
  async function executeSubmit(): Promise<void> {
    if (!editable() || !prepared.ok || !onsubmit) return;
    let payload: Record<string, unknown>;
    try {
      const maybeVerdict = runValidation();
      const verdict = maybeVerdict instanceof Promise ? await maybeVerdict : maybeVerdict;
      if (!verdict.ok) { await reportInvalidVerdict(verdict.problems, verdict.messages); return; }
      const transformed = applyBetaTransforms(verdict.payload, schemaMeta);
      payload = omitNil ? omitNilValues(transformed) : transformed;
      writeSchemaUrlSnapshot(syncToUrl, syncToUrlAsImportant, payload, urlSyncedKeys, extraUrlParams);
    } catch { invalid([{ path: '', code: 'invalid-value' }]); return; }
    const currentValue = value, currentSchema = schema, handler = onsubmit, revision = authorityRevision;
    const fingerprint = JSON.stringify(schemaFormSnapshot(prepared.value));
    failure = null;
    isSubmitting = true;
    try {
      const result = await handler(payload);
      if (!destroyed && (layoutType === 'ModalForm' || layoutType === 'DrawerForm') && result !== false) {
        open = false; onopenchange?.(false);
      }
    } catch (error) {
      if (!destroyed && revision === authorityRevision && !disabled && !readonly && currentValue === value && currentSchema === schema && handler === onsubmit) {
        try {
          if (JSON.stringify(schemaFormSnapshot(prepared.ok ? prepared.value : value)) === fingerprint) {
            failure = 'failed';
            try { onerror?.(error); } catch { /* ignore */ }
          }
        } catch { /* ignore */ }
      }
    } finally {
      if (!destroyed) isSubmitting = false;
    }
  }
  const handleSubmit = async (event: SubmitEvent): Promise<void> => { event.preventDefault(); await executeSubmit(); };
  async function advanceStep(groups: readonly SchemaFormLayoutGroup[], targetIndex?: number): Promise<void> {
    if (!prepared.ok) return;
    const endStep = targetIndex !== undefined ? Math.max(0, targetIndex - 1) : activeStepIndex;
    const maybeVerdict = runValidation(collectStepFieldKeys(groups, endStep));
    const verdict = maybeVerdict instanceof Promise ? await maybeVerdict : maybeVerdict;
    if (!verdict.ok) { await reportInvalidVerdict(verdict.problems, verdict.messages); return; }
    const nextStep = targetIndex !== undefined
      ? Math.max(0, Math.min(groups.length - 1, targetIndex))
      : Math.min(groups.length - 1, activeStepIndex + 1);
    setStepIndex(nextStep);
  }
  function handleQueryReset(): void {
    if (!resolvedSchema) return;
    const fresh = applyBetaConvertValues(buildFreshSchemaValues(resolvedSchema), schemaMeta);
    value = fresh; internalValue = fresh; failure = null;
    validationIssues = []; ruleErrorMessages = {}; parseIssues = [];
    clearSchemaUrlParams(syncToUrl, syncToUrlAsImportant, urlSyncedKeys, Object.keys(resolvedSchema.properties ?? {}), extraUrlParams);
    onReset?.();
  }
  const rootGroups = $derived(prepared.ok && resolvedSchema ? layoutGroups(resolvedSchema) : []);
  const isStepsFinal = $derived(layoutType !== 'StepsForm' || rootGroups.length <= 1 || activeStepIndex >= rootGroups.length - 1);
  const resolvedSubmitLabel = $derived((typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined) ?? submitText);
  const resolvedResetLabel = $derived((typeof submitter === 'object' ? submitter.searchConfig?.resetText : undefined) ?? componentText(i18n, activeLocale, 'queryFilter.reset'));
  const showFormResetBtn = $derived(typeof submitter === 'object' && !submitter.resetButtonProps?.hidden && (submitter.searchConfig?.resetText !== undefined || submitter.resetButtonProps !== undefined));
</script>

  {#snippet renderField(node: JsonSchema, compiled: RecursiveSchemaFormNode | undefined, path: string[], title: string, required = false)}
    {@const fieldKey = path.join('.')}
    {@const current = readPath(path)}
    {@const id = `${prefix}_${path.map(encodeURIComponent).join('/')}`}
    {@const type = nodeType(node)}
    {@const currentRoot = prepared.ok ? prepared.value : {}}
    {@const fieldDisabled = coreSchema ? isSchemaFormNodeDisabled(node as SchemaFormSchema, currentRoot) : false}
    {@const fieldRequired = coreSchema ? isSchemaFormNodeRequired(node as SchemaFormSchema, required, currentRoot) : required}
    {@const fieldLocked = locked || isReadonlyPath(path) || fieldDisabled || Boolean(coreSchema && (node as SchemaFormSchema).computed)}
    {@const error = fieldInvalid(path)}
    {@const errorText = fieldErrorMsg(path) ?? i18n.t('validation.invalidFormat')}
    {@const options = choices(node)}
    {@const descriptionId = node.description ? `${id}:description` : undefined}
    {@const errorId = error ? `${id}:error` : undefined}
    {@const oneOf = compiled?.kind === 'oneOf' ? compiled : undefined}
    {@const selectorLocked = fieldLocked || isDiscriminatorLocked(path)}
    {@const selectionError = oneOf ? validationIssues.some(issue => issue.path === schemaFormPointer([...path, oneOf.propertyName]) || issue.path === schemaFormPointer([...path, 'oneOf'])) : false}
    {@const formSetMeta = schemaMeta?.formSets[fieldKey]}
    {@const fieldMeta = resolveBetaFieldMeta(schemaMeta, path)}
    {@const resolvedFp = typeof fieldMeta.fieldProps === 'function' ? fieldMeta.fieldProps(schemaFormApi, { entity: currentRoot, rowKey: fieldKey }) : (fieldMeta.fieldProps ?? {})}
    {#if coreSchema && !isSchemaFormNodeVisible(node as SchemaFormSchema, prepared.ok ? prepared.value : {})}
      <!-- hidden field -->
    {:else if node.valueType === 'divider' || schemaMeta?.dividerKeys.has(fieldKey)}
      <div class="col-span-full py-1" data-svadmin-schema-divider={fieldKey}>
        {#if node.title}
          <div class="flex items-center gap-2"><span class="text-xs font-medium text-muted-foreground">{node.title}</span><hr class="flex-1 border-border/60" /></div>
        {:else}
          <hr class="border-border/60" />
        {/if}
      </div>
    {:else if formSetMeta}
      <SchemaFormSetBlock {id} {path} {fieldKey} {title} {current} {currentRoot} {fieldLocked} {formSetMeta} {schemaFormApi} onWritePath={writePath} />
    {:else if oneOf}
      <SchemaFormOneOfBlock
        {id} {path} {title} {node} {oneOf} {current} {required} {fieldLocked} {fieldRequired} {selectorLocked} {selectionError} {descriptionId}
        canEdit={editable()} onWritePath={writePath}
      >
        {#snippet renderChildField(childNode: JsonSchema, childCompiled: RecursiveSchemaFormNode | undefined, childPath: string[], childTitle: string, childReq: boolean)}
          {@render renderField(childNode, childCompiled, childPath, childTitle, childReq)}
        {/snippet}
      </SchemaFormOneOfBlock>
    {:else if node.valueType === 'dependency' && typeof node.columns === 'function'}
      {@const currentVals = (prepared.ok ? prepared.value : value) as Record<string, unknown>}
      {@const nodeDepNames = resolveSchemaDependencyNodeNames(node)}
      {@const dynamicCols = node.columns(nodeDepNames ? pickDependencyValues(currentVals, nodeDepNames) : currentVals)}
      <div class="space-y-3" data-schema-dependency={path.join('.')}>
        {#each dynamicCols as depField, depIdx (depIdx)}
          {@const typedDep = depField as JsonSchema}
          {@const depKey = String(Reflect.get(depField, 'key') ?? Reflect.get(depField, 'dataIndex') ?? `dep_${depIdx}`)}
          {@render renderField(typedDep, undefined, [...path.slice(0, -1), depKey], typedDep.title ?? depKey, Boolean(Reflect.get(depField, 'required')))}
        {/each}
      </div>
    {:else if node.valueType && (RICH_BETA_VALUE_TYPES.has(node.valueType) || fieldMeta.request || fieldMeta.params || fieldMeta.dependencies)}
      {@const fieldDef = buildBetaFieldDefinition({ fieldKey, title, valueType: node.valueType, required: fieldRequired, description: node.description, placeholder: node.placeholder, valueEnum: node.valueEnum, enumOptions: options ?? node.enum, treeOptions: node.treeOptions as unknown[] | undefined, cascaderOptions: node.cascaderOptions as unknown[] | undefined, column: fieldMeta.column, resolvedFieldProps: resolvedFp })}
      <div class="space-y-1" data-svadmin-field data-svadmin-field-key={fieldKey}>
        <FieldRenderer {id} field={fieldDef} value={current} disabled={fieldLocked} invalid={Boolean(error)} {...definedOptions({ errorId, fieldProps: resolvedFp, request: fieldMeta.request, params: (formParams || fieldMeta.params) ? { ...(formParams ?? {}), ...(fieldMeta.params ?? {}) } : undefined, dependencies: fieldMeta.dependencies, debounceTime: fieldMeta.column?.debounceTime })} onchange={(next: unknown) => writePath(path, normalizeFieldValueForSchema(node, next))} />
        {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
      </div>
    {:else if type === 'object' || node.properties}
      <fieldset disabled={fieldLocked} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} class="space-y-1 rounded-md">
        <legend class="block font-medium">{title}</legend>
        {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
        {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
        {@render renderObjectGroups(node, compiled, path)}
      </fieldset>
    {:else if node.valueType === 'formList'}
      <SchemaFormListBlock {path} {fieldKey} {title} {node} {current} {fieldLocked} {fieldRequired} column={fieldMeta.column} {resolvedFp} {error} {errorId} {errorText} onWritePath={writePath}>
        {#snippet renderItem(index: number)}
          {@const listCols = schemaMeta?.formListColumns[fieldKey]}
          {#if listCols && hasSchemaFormListDependency(listCols)}
            {@const rowItem = Array.isArray(current) && current[index] && typeof current[index] === 'object' ? (current[index] as Record<string, unknown>) : {}}
            {@const rowSchema = columnsToJsonSchema(listCols, undefined, { ...currentRoot, ...rowItem }) as JsonSchema}
            {@render renderObjectGroups(rowSchema, undefined, [...path, String(index)])}
          {:else if node.items?.properties}
            {@render renderObjectGroups(node.items, compiled?.kind === 'array' && compiled.item?.kind === 'object' ? compiled.item : undefined, [...path, String(index)])}
          {:else}
            {@render renderField(node.items ?? { type: 'string' }, compiled?.kind === 'array' ? compiled.item : undefined, [...path, String(index)], `${title} ${index + 1}`)}
          {/if}
        {/snippet}
      </SchemaFormListBlock>
    {:else if type === 'array'}
      <SchemaFormArrayBlock {path} {title} {node} items={Array.isArray(current) ? current : []} {fieldLocked} {error} {errorId} {descriptionId} {errorText} {labels} onAdd={editArrayField} onRemove={removeArrayItem}>
        {#snippet renderItem(index: number)}
          {@render renderField(node.items ?? { type: 'string' }, compiled?.kind === 'array' ? compiled.item : undefined, [...path, String(index)], `${title} ${index + 1}`)}
        {/snippet}
      </SchemaFormArrayBlock>
    {:else}
      <SchemaFormPrimitiveField {id} {path} {fieldKey} {title} {node} {type} {current} {options} {fieldLocked} {fieldRequired} {error} {errorId} {descriptionId} {errorText} useEnumPrefix={Boolean(coreSchema && model.issues.length)} onWritePath={writePath} onWriteNumber={writeNumber} />
    {/if}
  {/snippet}

  {#snippet renderObjectGroups(node: JsonSchema, compiled: RecursiveSchemaFormNode | undefined, path: string[])}
    {@const groups = layoutGroups(node)}
    {#if layoutType === 'StepsForm' && path.length === 0 && groups.length > 0}
      <SchemaStepsBar
        {groups}
        stepMetas={schemaMeta?.steps}
        {activeStepIndex}
        defaultStepPrefix={i18n.t('common.step') || 'Step'}
        {stepsRender}
        onSelectStep={(sIdx: number) => { if (sIdx < activeStepIndex) setStepIndex(sIdx); else if (sIdx > activeStepIndex) void advanceStep(groups, sIdx); }}
      />
    {/if}
    {#if layoutType === 'QueryFilter' && path.length === 0}
      <SchemaFormQueryItems
        {groups}
        {node}
        compiled={compiled?.kind === 'object' ? compiled : undefined}
        {path}
        {schemaMeta}
        {coreSchema}
        currentRoot={prepared.ok ? prepared.value : {}}
        {colProps}
        {cols}
      >
        {#snippet renderChildField(childNode: JsonSchema, childCompiled: RecursiveSchemaFormNode | undefined, childPath: string[], childTitle: string, childReq: boolean)}
          {@render renderField(childNode, childCompiled, childPath, childTitle, childReq)}
        {/snippet}
      </SchemaFormQueryItems>
    {:else}
      <SchemaFormGroupSection
        {groups}
        {node}
        compiled={compiled?.kind === 'object' ? compiled : undefined}
        {path}
        {schemaMeta}
        {grid}
        {rowProps}
        {colProps}
        isStepsRoot={layoutType === 'StepsForm' && path.length === 0}
        {activeStepIndex}
      >
        {#snippet renderChildField(childNode: JsonSchema, childCompiled: RecursiveSchemaFormNode | undefined, childPath: string[], childTitle: string, childReq: boolean)}
          {@render renderField(childNode, childCompiled, childPath, childTitle, childReq)}
        {/snippet}
      </SchemaFormGroupSection>
    {/if}
    {#if layoutType === 'StepsForm' && path.length === 0 && groups.length > 1}
      <div class="flex items-center justify-between pt-2">
        <Button type="button" variant="outline" size="sm" disabled={activeStepIndex === 0} onclick={() => { setStepIndex(Math.max(0, activeStepIndex - 1)); }}>{componentText(i18n, activeLocale, 'common.previous')}</Button>
        <span class="text-xs text-muted-foreground">{activeStepIndex + 1} / {groups.length}</span>
        {#if activeStepIndex < groups.length - 1}
          <Button type="button" variant="outline" size="sm" onclick={() => void advanceStep(groups)}>{componentText(i18n, activeLocale, 'common.next')}</Button>
        {:else}<span></span>{/if}
      </div>
    {/if}
  {/snippet}

{#snippet footerButtonsBlock()}
  <SchemaFormFooter
    {formId}
    {submitter}
    showResetBtn={showFormResetBtn}
    {locked}
    {isSubmitting}
    {isOverlayLayout}
    resetLabel={resolvedResetLabel}
    submitLabel={resolvedSubmitLabel}
    values={prepared.ok ? prepared.value : value}
    onSubmit={() => void executeSubmit()}
    onReset={handleQueryReset}
  />
{/snippet}

{#snippet formInnerContent()}
  {#if resolvedSchema?.title && layoutType !== 'QueryFilter' && layoutType !== 'LightFilter'}
    <div class="pb-2 border-b border-border/60">
      <h3 class="text-sm font-semibold text-foreground">{resolvedSchema.title}</h3>
      {#if resolvedSchema.description}<p class="text-xs text-muted-foreground mt-0.5">{resolvedSchema.description}</p>{/if}
    </div>
  {/if}

  {#if !prepared.ok || failure}
    <p role="alert" data-testid="schema-form-errors">{labels[!prepared.ok ? 'invalid' : failure ?? 'invalid']}</p>
  {/if}

  <fieldset form={layoutType === 'Embed' || layoutType === 'QueryFilter' || layoutType === 'LightFilter' ? undefined : formId} class="schema-form-fields space-y-4" disabled={locked}>
  {#if prepared.ok}
    {#if model.node?.kind === 'oneOf'}
      {@render renderField(resolvedSchema as JsonSchema, model.node, [], resolvedSchema?.title ?? '', false)}
    {:else}
      {@render renderObjectGroups(resolvedSchema as JsonSchema, model.node?.kind === 'object' ? model.node : undefined, [])}
    {/if}
  {/if}
  {#if !isEmbedLayout && !isOverlayLayout && submitter !== false && isStepsFinal}
    <div class="pt-4 border-t border-border/60 flex justify-end gap-2">
      {@render footerButtonsBlock()}
    </div>
  {/if}
  </fieldset>
{/snippet}

{#snippet layoutShellBlock(inner: Snippet)}
  <SchemaFormLayoutShell
    {layoutType} bind:open {cols} {defaultCollapsed} bind:collapsed loading={isSubmitting || requestLoading}
    onQuerySubmit={() => void executeSubmit()} onQueryReset={handleQueryReset}
    {lightFilterItems} lightFilterValues={prepared.ok ? prepared.value : value}
    onLightFilterChange={(nextVals: Record<string, unknown>) => { if (prepared.ok && writePath([], mergeLightFilterPatch(prepared.value, lightFilterItems, nextVals))) void executeSubmit(); }}
    onLightFilterReset={() => { handleQueryReset(); void executeSubmit(); }}
    overlayFooter={isOverlayLayout && submitter !== false && isStepsFinal ? footerButtonsBlock : undefined}
    {...shellBaseOpts}
  >{@render inner()}</SchemaFormLayoutShell>
{/snippet}

{#snippet formElementBlock(boxed: boolean)}
  <form id={formId} novalidate data-testid="json-schema-form" data-form-layout={layout} data-layout-type={layoutType} data-label-align={labelAlign} data-size={size} style={formLayoutStyle(labelWidth, labelCol?.span)} bind:this={formElement} aria-busy={isSubmitting} onsubmit={handleSubmit} onfocusout={() => { if (triggerList.includes('blur')) void validateTriggerPath(); }} class={cn('space-y-4 text-xs', boxed && 'rounded-md border border-border bg-card p-6 shadow-xs', className)}>
    {@render formInnerContent()}
  </form>
{/snippet}

{#snippet modalInnerForm()}{@render formElementBlock(false)}{/snippet}

{#if isOverlayLayout}
  {@render layoutShellBlock(modalInnerForm)}
{:else if isEmbedLayout}
  <div bind:this={embedElement} data-testid="json-schema-form" data-form-layout={layout} data-layout-type={layoutType} data-label-align={labelAlign} data-size={size} style={formLayoutStyle(labelWidth, labelCol?.span)} aria-busy={isSubmitting} onfocusout={() => { if (triggerList.includes('blur')) void validateTriggerPath(); }} class={cn('space-y-4 text-xs', className)}>
    {@render layoutShellBlock(formInnerContent)}
  </div>
{:else}
  {@render formElementBlock(true)}
{/if}

<style>
  .schema-form-fields { min-width: 0; margin: 0; padding: 0; border: 0; }
</style>
