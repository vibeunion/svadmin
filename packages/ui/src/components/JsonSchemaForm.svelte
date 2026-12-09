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
  import { tick, onDestroy, untrack, type Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentText } from './component-messages.js';
  import { Button } from './ui/button/index.js';
  import { Loader2, Plus, Trash2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import {
    initializeSchemaForm, schemaFormArrayItem,
    schemaFormSnapshot, writeSchemaFormPath,
  } from './json-schema-form-state.js';
  import {
    readRecursiveSchemaForm, schemaFormPointer,
    selectRecursiveOneOfBranch, switchRecursiveOneOfBranch,
    type RecursiveSchemaFormNode,
  } from './enterprise/recursive-schema-form.js';
  import { resolveSchemaFormReferences, type SchemaFormReferenceDocuments } from './enterprise/schema-form-references.js';
  import { parseSchemaNumber, type SchemaFormIssue } from './enterprise/json-schema-form.js';
  import SchemaFormLayoutShell from './SchemaFormLayoutShell.svelte';
  import JsonSchemaValueTypeField from './JsonSchemaValueTypeField.svelte';
  import {
    columnsToJsonSchema,
    getBetaSchemaMeta,
    schemaColumnsClass as columnsClass,
    schemaEnumIndex as enumIndex,
    schemaEnumValue as enumValue,
    schemaPropertiesToLightFilterItems,
    schemaSpanClass as spanClass,
    schemaEnumToken,
    type BetaSchemaColumn,
    type BetaSchemaStepConfig,
  } from './beta-schema-columns.js';
  import {
    buildFreshSchemaValues,
    choices,
    discriminatorLocked,
    getSchemaLayoutGroups,
    mergeDefaults,
    mergeLightFilterPatch,
    nodeType,
    oneOfOptionIndex,
    pathReadonly,
    recordValue,
    shiftArrayIssues,
    validateSchemaSubmission,
    type JsonSchema,
  } from './json-schema-form-helpers.js';
  import { gridColStyle, gridRowStyle, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';
  import { formLayoutStyle, scrollFieldIntoView, type SchemaFormLayoutType } from './auto-form-values.js';

  interface Props {
    schema?: JsonSchema | undefined;
    columns?: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[] | undefined;
    steps?: readonly BetaSchemaStepConfig[] | undefined;
    value?: Record<string, unknown>;
    onsubmit?: ((data: Record<string, unknown>) => void | Promise<void>) | undefined;
    onValuesChange?: ((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void) | undefined;
    submitText?: string;
    disabled?: boolean;
    readonly?: boolean;
    /** 只决定此实例文案；不修改全局语言。 */
    locale?: string;
    onerror?: (error: unknown) => void;
    onvalidationerror?: (issues: SchemaFormIssue[]) => void;
    /** Schema 配置本身不可用时调用；与值校验 onvalidationerror 分离。 */
    onschemaerror?: (issues: SchemaFormIssue[]) => void;
    /** 宿主已取得的普通 Schema 文档；键必须与 `$ref` 的 URI 精确匹配。 */
    referenceDocuments?: SchemaFormReferenceDocuments;
    /** Use a unique stable prefix when several schema forms share a page. */
    idPrefix?: string;
    layout?: 'vertical' | 'horizontal' | 'inline';
    layoutType?: SchemaFormLayoutType;
    open?: boolean;
    title?: string;
    triggerText?: string;
    trigger?: Snippet<[{ open: () => void }]>;
    onopenchange?: (open: boolean) => void;
    labelWidth?: number | string;
    labelAlign?: 'left' | 'right';
    scrollToFirstError?: boolean;
    grid?: boolean;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    cols?: 1 | 2 | 3 | 4;
    defaultCollapsed?: boolean;
    collapsed?: boolean | undefined;
    defaultColsNumber?: number | undefined;
    optionRender?: false | Snippet | undefined;
    shouldUpdate?: boolean | ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean);
    class?: string;
  }

  let {
    schema: schemaProp,
    columns,
    steps,
    value = $bindable({}),
    onsubmit,
    onValuesChange,
    submitText = 'Submit Form',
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
  }: Props = $props();

  const i18n = useTranslation();
  const instanceId = $props.id();
  const prefix = $derived(idPrefix ?? `json-form-${instanceId}`);
  const formId = $derived(`${prefix}-form`);

  let dependencySnapshot = $state<Record<string, unknown>>(untrack(() => ({ ...value })));
  let lastObservedSig = untrack(() => JSON.stringify(value));
  $effect.pre(() => {
    const sig = JSON.stringify(value);
    if (sig === lastObservedSig) return;
    const prev = dependencySnapshot;
    lastObservedSig = sig;
    if (shouldUpdate === false) return;
    if (typeof shouldUpdate === 'function' && !shouldUpdate({ ...value }, prev)) return;
    dependencySnapshot = { ...value };
  });

  const schema = $derived<JsonSchema>(
    columns && columns.length > 0
      ? (columnsToJsonSchema(columns, title, dependencySnapshot, steps) as JsonSchema)
      : (schemaProp ?? { type: 'object', properties: {} }),
  );
  const schemaMeta = $derived(getBetaSchemaMeta(schema));
  const activeLocale = $derived(locale ?? i18n.locale);
  const labels = $derived({
    add: componentText(i18n, activeLocale, 'schemaForm.addItem'),
    remove: componentText(i18n, activeLocale, 'schemaForm.removeItem'),
    empty: componentText(i18n, activeLocale, 'schemaForm.emptyItems'),
    failed: componentText(i18n, activeLocale, 'schemaForm.submitFailed'),
    invalid: componentText(i18n, activeLocale, 'schemaForm.invalidInput'),
  });
  let isSubmitting = $state(false);
  let activeStepIndex = $state(0);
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
  function readPath(path: string[]): unknown {
    return path.reduce<unknown>((current, key) => (
      current && typeof current === 'object' && Object.hasOwn(current, key) ? (current as Record<string, unknown>)[key] : undefined
    ), computedValue ?? (prepared.ok ? prepared.value : {}));
  }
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
      if (path.length > 0) onValuesChange?.({ [path.join('.')]: nextValue }, value);
      return true;
    } catch { failure = 'invalid'; return false; }
  }
  function enumToken(index: number): string {
    return schemaEnumToken(index, Boolean(coreSchema && model.issues.length));
  }
  function addArrayItem(path: string[], itemSchema: JsonSchema): void {
    if (!editable()) return;
    const current = readPath(path);
    const items = Array.isArray(current) ? current : [];
    try { writePath(path, [...items, schemaFormArrayItem(itemSchema)]); }
    catch { failure = 'invalid'; }
  }
  function removeArrayItem(path: string[], index: number): void {
    if (!editable()) return;
    const current = readPath(path);
    if (!Array.isArray(current) || !Number.isSafeInteger(index) || index < 0 || index >= current.length) return;
    const nextIssues = shiftArrayIssues(parseIssues, path, index);
    if (writePath(path, current.filter((_, itemIndex) => itemIndex !== index))) parseIssues = nextIssues;
  }

  function runValidation(targetKeys?: ReadonlySet<string>): ReturnType<typeof validateSchemaSubmission> {
    return validateSchemaSubmission({
      model,
      preparedValue: prepared.ok ? prepared.value : {},
      coreSchema,
      resolvedSchema,
      schemaMeta,
      parseIssues,
      targetKeys,
    });
  }

  async function reportInvalidVerdict(problems: SchemaFormIssue[], messages: Record<string, string>): Promise<void> {
    invalid(problems, messages);
    await tick();
    const firstInvalid = getRootEl()?.querySelector<HTMLElement>('[aria-invalid="true"]');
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
      if (!verdict.ok) {
        await reportInvalidVerdict(verdict.problems, verdict.messages);
        return;
      }
      payload = verdict.payload;
    } catch { invalid([{ path: '', code: 'invalid-value' }]); return; }
    const currentValue = value, currentSchema = schema, handler = onsubmit, revision = authorityRevision;
    const fingerprint = JSON.stringify(schemaFormSnapshot(prepared.value));
    failure = null;
    isSubmitting = true;
    try {
      await handler(payload);
    } catch (error) {
      if (!destroyed && revision === authorityRevision && !disabled && !readonly && currentValue === value && currentSchema === schema && handler === onsubmit) {
        try {
          if (JSON.stringify(schemaFormSnapshot(prepared.ok ? prepared.value : value)) === fingerprint) {
            failure = 'failed';
            try { onerror?.(error); } catch { /* 错误观察者不改变提交状态。 */ }
          }
        } catch { /* 新草稿不接收旧请求的错误。 */ }
      }
    } finally {
      if (!destroyed) isSubmitting = false;
    }
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    await executeSubmit();
  }

  async function advanceStep(groups: readonly SchemaFormLayoutGroup[]): Promise<void> {
    if (!prepared.ok) return;
    const activeGroup = groups[activeStepIndex];
    const stepKeys = new Set((activeGroup?.fields ?? []).map((f) => f.key));
    const maybeVerdict = runValidation(stepKeys);
    const verdict = maybeVerdict instanceof Promise ? await maybeVerdict : maybeVerdict;
    if (!verdict.ok) {
      await reportInvalidVerdict(verdict.problems, verdict.messages);
      return;
    }
    activeStepIndex = Math.min(groups.length - 1, activeStepIndex + 1);
  }

  function handleQueryReset(): void {
    if (!resolvedSchema) return;
    const fresh = buildFreshSchemaValues(resolvedSchema);
    value = fresh; internalValue = fresh; failure = null;
    validationIssues = []; ruleErrorMessages = {}; parseIssues = [];
  }
</script>

{#snippet formBodyContent()}
  {#if resolvedSchema?.title && layoutType !== 'QueryFilter' && layoutType !== 'LightFilter'}
    <div class="pb-2 border-b border-border/60">
      <h3 class="text-sm font-semibold text-foreground">{resolvedSchema.title}</h3>
      {#if resolvedSchema.description}<p class="text-xs text-muted-foreground mt-0.5">{resolvedSchema.description}</p>{/if}
    </div>
  {/if}

  {#if !prepared.ok || failure}
    <p role="alert" data-testid="schema-form-errors">{labels[!prepared.ok ? 'invalid' : failure ?? 'invalid']}</p>
  {/if}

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
    {@const oneOfSelection = oneOf ? selectRecursiveOneOfBranch(oneOf, current) : 'oneOf-unselected'}
    {@const branchIndex = typeof oneOfSelection === 'number' ? oneOfSelection : -1}
    {@const branchSchema = oneOf && branchIndex >= 0 ? node.oneOf?.[branchIndex] : undefined}
    {@const branchCompiled = oneOf && branchIndex >= 0 ? oneOf.branches[branchIndex] : undefined}
    {@const oneOfValue = oneOf ? recordValue(current, oneOf.propertyName) : undefined}
    {@const selectorId = `${id}:branch`}
    {@const selectorLocked = fieldLocked || isDiscriminatorLocked(path)}
    {@const selectionError = oneOf ? validationIssues.some(issue => issue.path === schemaFormPointer([...path, oneOf.propertyName]) || issue.path === schemaFormPointer([...path, 'oneOf'])) : false}
    {@const formSetMeta = schemaMeta?.formSets[fieldKey]}
    {#if coreSchema && !isSchemaFormNodeVisible(node as SchemaFormSchema, prepared.ok ? prepared.value : {})}
      <!-- 隐藏字段保留草稿，但不进入提交数据。 -->
    {:else if node.valueType === 'divider' || schemaMeta?.dividerKeys.has(fieldKey)}
      <div class="col-span-full py-1" data-svadmin-schema-divider={fieldKey}>
        {#if node.title}
          <div class="flex items-center gap-2">
            <span class="text-xs font-medium text-muted-foreground">{node.title}</span>
            <hr class="flex-1 border-border/60" />
          </div>
        {:else}
          <hr class="border-border/60" />
        {/if}
      </div>
    {:else if formSetMeta}
      {@const tupleVal = Array.isArray(current) ? current : []}
      <fieldset disabled={fieldLocked} data-svadmin-schema-formset={fieldKey} class="space-y-1.5 rounded-md border border-border/60 p-3">
        <legend class="px-1 text-xs font-medium text-foreground">{title}</legend>
        <div class="flex flex-wrap items-start gap-2">
          {#each formSetMeta.columns as setCol, setIdx (setIdx)}
            {@const setColType = setCol.valueType ?? 'text'}
            {@const itemVal = tupleVal[setIdx]}
            <div class="min-w-28 flex-1 space-y-1">
              {#if setCol.title ?? setCol.label}
                <label class="block text-[11px] text-muted-foreground" for={`${id}-set-${setIdx}`}>{setCol.title ?? setCol.label}</label>
              {/if}
              <input
                id={`${id}-set-${setIdx}`}
                type={setColType === 'digit' || setColType === 'number' ? 'number' : 'text'}
                disabled={fieldLocked}
                value={itemVal == null ? '' : String(itemVal)}
                oninput={(e) => {
                  const raw = e.currentTarget.value;
                  const nextTuple = [...tupleVal];
                  nextTuple[setIdx] = setColType === 'digit' || setColType === 'number' ? (raw === '' ? undefined : Number(raw)) : raw;
                  writePath(path, nextTuple);
                }}
                class="svadmin-select w-full"
                data-size="compact"
              />
            </div>
          {/each}
        </div>
      </fieldset>
    {:else if oneOf}
      <fieldset disabled={fieldLocked} aria-describedby={[descriptionId, selectionError ? `${selectorId}:error` : undefined].filter(Boolean).join(' ') || undefined} class="space-y-1 rounded-md">
        <legend class="block font-medium">{title}</legend>
        {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
        <div class="space-y-1">
          <label for={selectorId} class="block font-medium text-foreground">
            {oneOf.propertyName}{#if fieldRequired}<span class="text-destructive">*</span>{/if}
          </label>
          <select id={selectorId} disabled={selectorLocked} aria-invalid={selectionError ? 'true' : undefined} aria-describedby={selectionError ? `${selectorId}:error` : undefined} value={oneOfOptionIndex(oneOf.values, oneOfValue)} onchange={(event) => {
            if (selectorLocked || !editable()) return;
            const token = event.currentTarget.value;
            if (!/^(0|[1-9]\d*):(0|[1-9]\d*)$/u.test(token)) return;
            const [branchToken, valueToken] = token.split(':');
            const branch = Number(branchToken), valueIndex = Number(valueToken);
            const selected = oneOf.values[branch]?.[valueIndex];
            const next = switchRecursiveOneOfBranch(oneOf, current ?? {}, branch, selected);
            const targetBranch = next ? node.oneOf?.[branch] : undefined;
            const seeded = targetBranch
              ? mergeDefaults(targetBranch as JsonSchema, next, true) as Record<string, unknown>
              : next;
            if (next) writePath(path, seeded as Record<string, unknown>);
          }} class="svadmin-select" data-size="compact">
            <option value="">{i18n.t('common.selectOption')}</option>
            {#each oneOf.values as branchValues, branch (branch)}
              {#each branchValues as v, valueIndex (valueIndex)}
                <option value={`${branch}:${valueIndex}`}>{String(v)}</option>
              {/each}
            {/each}
          </select>
          {#if selectionError}<p id={`${selectorId}:error`} class="text-destructive text-[11px]">{i18n.t('validation.invalidFormat')}</p>{/if}
        </div>
        {#if branchSchema && branchCompiled}
          {#if branchCompiled.kind === 'object'}
            <fieldset disabled={fieldLocked} class="space-y-1 rounded-md">
              <legend class="block font-medium">{branchSchema.title ?? title}</legend>
              {#if branchSchema.description}<p class="text-[11px] text-muted-foreground">{branchSchema.description}</p>{/if}
              <div class="space-y-3.5">
                {#each Object.entries(branchSchema.properties ?? {}) as [key, child] (key)}
                  {#if key !== oneOf.propertyName}
                    {@render renderField(child, branchCompiled.properties[key], [...path, key], child.title ?? key, branchSchema.required?.includes(key) ?? false)}
                  {/if}
                {/each}
              </div>
            </fieldset>
          {:else}
            {@render renderField(branchSchema, branchCompiled, path, title, required)}
          {/if}
        {/if}
      </fieldset>
    {:else if node.valueType === 'dependency' && typeof node.columns === 'function'}
      {@const currentVals = (prepared.ok ? prepared.value : value) as Record<string, unknown>}
      {@const dynamicCols = node.columns(currentVals)}
      <div class="space-y-3" data-schema-dependency={path.join('.')}>
        {#each dynamicCols as depField, depIdx (depIdx)}
          {@const typedDep = depField as JsonSchema}
          {@const depKey = String(Reflect.get(depField, 'key') ?? Reflect.get(depField, 'dataIndex') ?? `dep_${depIdx}`)}
          {@render renderField(typedDep, undefined, [...path.slice(0, -1), depKey], typedDep.title ?? depKey, Boolean(Reflect.get(depField, 'required')))}
        {/each}
      </div>
    {:else if node.valueType && ['date', 'datetime', 'dateTime', 'daterange', 'dateRange', 'money', 'currency', 'digitRange', 'select', 'cascader', 'treeSelect', 'tree-select', 'upload', 'rate', 'rating', 'slider', 'color', 'switch', 'segmented'].includes(node.valueType)}
      <div class="space-y-1" data-svadmin-field data-svadmin-field-key={fieldKey}>
        <label for={id} class="block font-medium text-foreground">
          {title}{#if fieldRequired}<span class="text-destructive">*</span>{/if}
        </label>
        {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
        <JsonSchemaValueTypeField
          {id}
          name={fieldKey}
          valueType={node.valueType}
          {title}
          value={current}
          disabled={fieldLocked}
          invalid={Boolean(error)}
          describedBy={[descriptionId, errorId].filter(Boolean).join(' ') || undefined}
          options={options ?? node.enum}
          valueEnum={node.valueEnum}
          treeOptions={node.treeOptions as never}
          cascaderOptions={node.cascaderOptions as never}
          placeholder={node.placeholder}
          onValueChange={(next: unknown) => writePath(path, next)}
        />
        {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
      </div>
    {:else if type === 'object' || node.properties}
      <fieldset disabled={fieldLocked} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} class="space-y-1 rounded-md">
        <legend class="block font-medium">{title}</legend>
        {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
        {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
        {@render renderObjectGroups(node, compiled, path)}
      </fieldset>
    {:else if type === 'array'}
      {@const items = Array.isArray(current) ? current : []}
      <fieldset disabled={fieldLocked} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} class="space-y-1 rounded-md">
        <legend class="block font-medium">{title}</legend>
        {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
        {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
        {#each items as _, index (index)}
          {@render renderField(node.items ?? { type: 'string' }, compiled?.kind === 'array' ? compiled.item : undefined, [...path, String(index)], `${title} ${index + 1}`)}
          <Button type="button" variant="ghost" size="sm" disabled={fieldLocked || (node.minItems !== undefined && items.length <= node.minItems)} onclick={() => removeArrayItem(path, index)}>
            <Trash2 class="h-3.5 w-3.5" /> {labels.remove}
          </Button>
        {:else}
          <span class="text-muted-foreground">{labels.empty}</span>
        {/each}
        <Button type="button" variant="outline" size="sm" disabled={fieldLocked || (node.maxItems !== undefined && items.length >= node.maxItems)} onclick={() => addArrayItem(path, node.items ?? { type: 'string' })}>
          <Plus class="h-3.5 w-3.5" /> {labels.add}
        </Button>
      </fieldset>
    {:else}
      <div class="space-y-1" data-svadmin-field data-svadmin-field-key={fieldKey}>
        <label for={id} class="block font-medium text-foreground">
          {title}{#if fieldRequired}<span class="text-destructive">*</span>{/if}
        </label>
        {#if node.description}<p id={descriptionId} class="text-[11px] text-muted-foreground">{node.description}</p>{/if}
        {#if options}
          <select id={id} name={fieldKey} disabled={fieldLocked} aria-invalid={error ? 'true' : undefined} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} required={fieldRequired} value={enumIndex(current, options) < 0 ? '' : enumToken(enumIndex(current, options))} onchange={(event) => writePath(path, enumValue(event.currentTarget.value, options))} class="svadmin-select" data-size="compact">
            <option value="">{i18n.t('common.selectOption')}</option>
            {#each options as option, index (index)}<option value={enumToken(index)}>{String(option)}</option>{/each}
          </select>
        {:else if node.type === 'null'}
          <input id={id} disabled={fieldLocked} aria-invalid={error ? 'true' : undefined} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} type="text" value="null" readonly />
        {:else if type === 'boolean'}
          <input id={id} name={fieldKey} disabled={fieldLocked} aria-invalid={error ? 'true' : undefined} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} type="checkbox" checked={Boolean(current)} onchange={(event) => writePath(path, event.currentTarget.checked)} />
        {:else if type === 'number' || type === 'integer'}
          <input id={id} name={fieldKey} disabled={fieldLocked} aria-invalid={error ? 'true' : undefined} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} type="number" step={type === 'integer' ? 1 : 'any'} min={node.minimum} max={node.maximum} required={fieldRequired} value={current == null ? '' : String(current)} oninput={(event) => writeNumber(path, event.currentTarget)} class="svadmin-select" data-size="compact" />
        {:else}
          <input id={id} name={fieldKey} disabled={fieldLocked} aria-invalid={error ? 'true' : undefined} aria-describedby={[descriptionId, errorId].filter(Boolean).join(' ') || undefined} type="text" minlength={node.minLength} maxlength={node.maxLength} required={fieldRequired} value={String(current ?? '')} oninput={(event) => writePath(path, event.currentTarget.value)} class="svadmin-select" data-size="compact" />
        {/if}
        {#if error}<p id={errorId} class="text-destructive text-[11px]">{errorText}</p>{/if}
      </div>
    {/if}
  {/snippet}

  {#snippet renderObjectGroups(node: JsonSchema, compiled: RecursiveSchemaFormNode | undefined, path: string[])}
    {@const groups = layoutGroups(node)}
    {#if layoutType === 'StepsForm' && path.length === 0 && groups.length > 0}
      <div class="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3" data-svadmin-steps-bar role="tablist">
        {#each groups as stepGroup, sIdx (stepGroup.key || sIdx)}
          {@const stepMeta = schemaMeta?.steps[sIdx]}
          {@const stepTitle = stepMeta?.title ?? stepGroup.title ?? `${i18n.t('common.step') || 'Step'} ${sIdx + 1}`}
          {@const isActive = sIdx === activeStepIndex}
          {@const isDone = sIdx < activeStepIndex}
          <button
            type="button"
            role="tab"
            aria-selected={isActive}
            data-step-index={sIdx}
            data-step-active={isActive ? 'true' : undefined}
            data-step-completed={isDone ? 'true' : undefined}
            class={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
              isActive ? 'bg-primary text-primary-foreground' : isDone ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
            )}
            onclick={() => { if (sIdx < activeStepIndex) activeStepIndex = sIdx; }}
          >
            <span class="inline-flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px]">{sIdx + 1}</span>
            <span>{stepTitle}</span>
          </button>
        {/each}
      </div>
    {/if}
    {#if layoutType === 'QueryFilter' && path.length === 0}
      <div class="contents" data-svadmin-query-fields>
        {#each groups as group (group.key)}
          {#each group.fields as field (field.key)}
            {@const child = node.properties?.[field.key]}
            {#if child}
              {@render renderField(child, compiled?.kind === 'object' ? compiled.properties[field.key] : undefined, [...path, field.key], child.title ?? field.key, node.required?.includes(field.key) ?? false)}
            {/if}
          {/each}
        {/each}
      </div>
    {:else}
      {#each (layoutType === 'StepsForm' && path.length === 0 ? groups.slice(activeStepIndex, activeStepIndex + 1) : groups) as group (group.key)}
        {@const groupMeta = schemaMeta?.groups.find((g) => g.title === group.title || g.fieldKeys.some((fk) => group.fields.some((f) => f.key === fk)))}
        {@const useGrid24 = Boolean(grid || groupMeta?.grid || group.fields.some((f) => schemaMeta?.colPropsMap[f.key]))}
        <div class="space-y-2">
          {#if group.title}
            <h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h3>
            {#if group.description}<p class="text-[11px] text-muted-foreground">{group.description}</p>{/if}
          {/if}
          <div
            class={useGrid24 ? 'grid grid-cols-24 gap-3.5' : columnsClass(group.columns)}
            style={useGrid24 ? gridRowStyle(groupMeta?.rowProps ?? rowProps) : undefined}
            data-svadmin-form-group={group.key}
          >
            {#each group.fields as field (field.key)}
              {@const child = node.properties?.[field.key]}
              {@const fieldCol = schemaMeta?.colPropsMap[field.key] ?? groupMeta?.colProps ?? colProps}
              {#if child}
                <div
                  class={useGrid24 ? undefined : spanClass(field.span)}
                  style={useGrid24 ? (gridColStyle(fieldCol) ?? 'grid-column: span 24 / span 24;') : undefined}
                >
                  {@render renderField(child, compiled?.kind === 'object' ? compiled.properties[field.key] : undefined, [...path, field.key], child.title ?? field.key, node.required?.includes(field.key) ?? false)}
                </div>
              {/if}
            {/each}
          </div>
        </div>
      {/each}
    {/if}
    {#if layoutType === 'StepsForm' && path.length === 0 && groups.length > 1}
      <div class="flex items-center justify-between pt-2">
        <Button type="button" variant="outline" size="sm" disabled={activeStepIndex === 0} onclick={() => { activeStepIndex = Math.max(0, activeStepIndex - 1); }}>
          {componentText(i18n, activeLocale, 'common.previous')}
        </Button>
        <span class="text-xs text-muted-foreground">{activeStepIndex + 1} / {groups.length}</span>
        <Button type="button" variant="outline" size="sm" disabled={activeStepIndex >= groups.length - 1} onclick={() => void advanceStep(groups)}>
          {componentText(i18n, activeLocale, 'common.next')}
        </Button>
      </div>
    {/if}
  {/snippet}

  <SchemaFormLayoutShell
    {layoutType}
    bind:open
    {cols}
    {defaultCollapsed}
    bind:collapsed
    loading={isSubmitting}
    onQuerySubmit={() => void executeSubmit()}
    onQueryReset={handleQueryReset}
    {lightFilterItems}
    lightFilterValues={prepared.ok ? prepared.value : value}
    onLightFilterChange={(nextVals: Record<string, unknown>) => {
      if (prepared.ok) writePath([], mergeLightFilterPatch(prepared.value, lightFilterItems, nextVals));
    }}
    onLightFilterReset={handleQueryReset}
    {...definedOptions({ title, triggerText, trigger, onopenchange, defaultColsNumber, labelWidth, optionRender })}
  >
    <fieldset form={layoutType === 'Embed' || layoutType === 'QueryFilter' || layoutType === 'LightFilter' ? undefined : formId} class="schema-form-fields space-y-4" disabled={locked}>
    {#if prepared.ok}
      {#if model.node?.kind === 'oneOf'}
        {@render renderField(resolvedSchema as JsonSchema, model.node, [], resolvedSchema?.title ?? '', false)}
      {:else}
        {@render renderObjectGroups(resolvedSchema as JsonSchema, model.node?.kind === 'object' ? model.node : undefined, [])}
      {/if}
    {/if}
    {#if layoutType !== 'Embed' && layoutType !== 'QueryFilter' && layoutType !== 'LightFilter'}
      <div class="pt-4 border-t border-border/60 flex justify-end">
        <Button
          type="submit"
          form={formId}
          size="sm"
          disabled={locked}
          class="gap-1 min-w-24"
          onclick={(e: MouseEvent) => {
            if (layoutType === 'ModalForm' || layoutType === 'DrawerForm') {
              e.preventDefault();
              formElement?.requestSubmit();
            }
          }}
        >
          {#if isSubmitting}<Loader2 class="h-3.5 w-3.5 animate-spin" />{/if}
          {submitText}
        </Button>
      </div>
    {/if}
    </fieldset>
  </SchemaFormLayoutShell>
{/snippet}

{#if layoutType === 'Embed' || layoutType === 'QueryFilter' || layoutType === 'LightFilter'}
  <div
    bind:this={embedElement}
    data-testid="json-schema-form"
    data-form-layout={layout}
    data-layout-type={layoutType}
    data-label-align={labelAlign}
    style={formLayoutStyle(labelWidth)}
    aria-busy={isSubmitting}
    class={cn('space-y-4 text-xs', className)}
  >
    {@render formBodyContent()}
  </div>
{:else}
  <form
    id={formId}
    novalidate
    data-testid="json-schema-form"
    data-form-layout={layout}
    data-layout-type={layoutType}
    data-label-align={labelAlign}
    style={formLayoutStyle(labelWidth)}
    bind:this={formElement}
    aria-busy={isSubmitting}
    onsubmit={handleSubmit}
    class={cn('space-y-4 rounded-md border border-border bg-card p-6 shadow-xs text-xs', className)}
  >
    {@render formBodyContent()}
  </form>
{/if}

<style>
  .schema-form-fields { min-width: 0; margin: 0; padding: 0; border: 0; }
</style>
