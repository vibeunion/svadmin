<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import * as Sheet from './ui/sheet/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import FeedbackNotice from './content/FeedbackNotice.svelte';
  import SchemaDialogFormBody from './SchemaDialogFormBody.svelte';
  import SchemaQuickFields from './SchemaQuickFields.svelte';
  import { isSchemaQuickFieldList, reloadTableActionRef, type TableActionRefLike } from './modal-form-ergonomics.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import FormDirtyDiffModal from './FormDirtyDiffModal.svelte';
  import { computeFormDirtyDiff, resolveConfirmDirtyDiffOptions, type ConfirmDirtyDiffProp } from './form-governance.js';
  import { provideFormValuesContext } from './form-values-context.js';
  import { gridRowStyle, omitNilValues, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';
  import { formLayoutStyle } from './auto-form-values.js';
  import {
    applyProFormTransforms,
    getProFormPathValue,
    hasProFormPathValue,
    normalizeProFormFieldName,
    provideProFormContext,
    runFieldValidationRules,
    setProFormPathValue,
    type ProFormFieldName,
    type ProFormFinishFailedInfo,
    type ProFormInstance,
    type ProFormSubmitterConfig,
    type ProFormValueHook,
  } from './pro-form/pro-form-context.svelte.js';
  import type { FormRule } from './form-context.svelte.js';

  interface Props {
    open?: boolean;
    visible?: boolean;
    defaultOpen?: boolean;
    defaultVisible?: boolean;
    title: string;
    description?: string;
    triggerText?: string;
    triggerVariant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive';
    triggerSize?: 'default' | 'sm' | 'lg' | 'icon';
    submitText?: string;
    okText?: string;
    cancelText?: string;
    showSaveAndContinue?: boolean;
    saveAndContinueText?: string;
    resetOnOpen?: boolean;
    syncToInitialValues?: boolean;
    autoFocusFirst?: boolean;
    resourceName?: string;
    action?: 'create' | 'edit';
    recordId?: string | number | undefined;
    schemaColumns?: 1 | 2 | 3 | 4;
    onFormSuccess?: (() => void) | undefined;
    side?: 'left' | 'right';
    placement?: 'left' | 'right';
    widthClass?: string;
    width?: number | string;
    maskClosable?: boolean;
    isSubmitting?: boolean;
    confirmLoading?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    layout?: 'vertical' | 'horizontal' | 'inline';
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    destroyOnClose?: boolean;
    footer?: Snippet | false;
    submitter?: ProFormSubmitterConfig | false;
    initialValues?: Record<string, unknown>;
    request?: () => Promise<Record<string, unknown>>;
    omitNil?: boolean;
    confirmDirtyDiff?: ConfirmDirtyDiffProp | undefined;
    grid?: boolean;
    rowProps?: ProFormRowProps;
    colProps?: ProFormColProps;
    validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
    formRef?: ((form: ProFormInstance) => void) | undefined;
    onValuesChange?: ((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void) | undefined;
    onFinishFailed?: ((errorInfo: ProFormFinishFailedInfo) => void) | undefined;
    onFinish?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    onsubmit?:
      | ((values?: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values?: Record<string, unknown>) => void)
      | ((values?: Record<string, unknown>) => Promise<void>)
      | undefined;
    onOk?:
      | ((values?: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values?: Record<string, unknown>) => void)
      | ((values?: Record<string, unknown>) => Promise<void>)
      | undefined;
    onSaveAndContinue?: (() => void | Promise<void>) | undefined;
    onReset?: (() => void) | undefined;
    oncancel?: (() => void) | undefined;
    onCancel?: (() => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    onVisibleChange?: ((visible: boolean) => void) | undefined;
    class?: string;
    fields?: unknown;
    tableActionRef?: TableActionRefLike | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Drawer'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Drawer'>> | undefined;
    triggerSnippet?: Snippet;
    children?: Snippet;
  }

  let {
    defaultOpen,
    defaultVisible,
    open = $bindable(defaultVisible ?? defaultOpen ?? false),
    visible = $bindable(undefined),
    title,
    description,
    triggerText = 'Open Drawer',
    triggerVariant = 'default',
    triggerSize = 'sm',
    submitText,
    okText,
    cancelText,
    showSaveAndContinue = false,
    saveAndContinueText,
    resetOnOpen = false,
    syncToInitialValues = false,
    autoFocusFirst = false,
    resourceName,
    action = 'create',
    recordId,
    schemaColumns = 1,
    onFormSuccess,
    side: sideProp,
    placement,
    widthClass = 'sm:max-w-md w-full',
    width,
    maskClosable: maskClosableProp,
    isSubmitting = false,
    confirmLoading = false,
    disabled = false,
    readonly = false,
    layout = 'vertical',
    labelWidth,
    labelAlign = 'left',
    labelCol,
    wrapperCol,
    size = 'default',
    destroyOnClose: destroyOnCloseProp,
    footer,
    submitter,
    initialValues = {},
    request: proRequest,
    omitNil = false,
    confirmDirtyDiff,
    grid = false,
    rowProps,
    colProps,
    validateTrigger = ['change', 'blur', 'submit'],
    formRef,
    onValuesChange,
    onFinishFailed,
    onFinish,
    onsubmit,
    onOk,
    onSaveAndContinue,
    onReset,
    oncancel,
    onCancel,
    onOpenChange,
    onVisibleChange,
    class: className = '',
    fields,
    tableActionRef,
    classNames,
    styles: slotStyles,
    triggerSnippet,
    children,
  }: Props = $props();

  $effect(() => {
    if (visible !== undefined && visible !== open) {
      open = visible;
    }
  });

  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(configActive ? componentConfig.locale : i18n.locale);
  const drawerDefaults = $derived(componentConfig.componentDefaults['Drawer'] ?? {});
  const side = $derived(sideProp ?? drawerDefaults.side ?? 'right');
  const maskClosable = $derived(maskClosableProp ?? drawerDefaults.maskClosable ?? true);
  const destroyOnClose = $derived(destroyOnCloseProp ?? drawerDefaults.destroyOnClose ?? false);
  const resolvedSide = $derived(placement ?? side);
  const effectiveSubmit = $derived(onFinish ?? onOk ?? onsubmit);
  const effectiveCancel = $derived(onCancel ?? oncancel);
  const effectiveSubmitText = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined)
      ?? okText
      ?? submitText
      ?? componentText(i18n, effectiveLocale, 'common.save', componentConfig.localeMessages),
  );
  const effectiveCancelText = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.resetText : undefined)
      ?? cancelText
      ?? componentText(i18n, effectiveLocale, 'common.cancel', componentConfig.localeMessages),
  );

  let drawerValues = $state<Record<string, unknown>>(untrack(() => ({ ...initialValues })));
  let drawerErrors = $state<Record<string, string | undefined>>({});
  const drawerRules = new Map<string, { path: ProFormFieldName; getRules: () => readonly FormRule[] }>();
  const drawerTransforms = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const drawerConverts = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const drawerConvertedKeys = new Set<string>();
  const triggerList = $derived(Array.isArray(validateTrigger) ? validateTrigger : [validateTrigger]);

  function applyDrawerConverts(raw: Record<string, unknown>): Record<string, unknown> {
    let next = { ...raw };
    for (const [k, entry] of drawerConverts.entries()) {
      if (hasProFormPathValue(next, entry.path)) {
        const cur = getProFormPathValue(next, entry.path);
        const converted = entry.fn(cur, next);
        next = Array.isArray(entry.path) && entry.path.length > 1
          ? setProFormPathValue(next, entry.path, converted)
          : { ...next, [k]: converted };
        drawerConvertedKeys.add(k);
      }
    }
    return next;
  }

  async function validateDrawerField(name: ProFormFieldName): Promise<boolean> {
    const key = normalizeProFormFieldName(name) ?? '';
    const entry = drawerRules.get(key);
    if (!entry) return true;
    const msg = await runFieldValidationRules(key, getProFormPathValue(drawerValues, entry.path), entry.getRules(), drawerValues);
    if (msg) { drawerErrors = { ...drawerErrors, [key]: msg }; return false; }
    if (drawerErrors[key]) { const { [key]: _drop, ...rest } = drawerErrors; drawerErrors = rest; }
    return true;
  }

  async function validateDrawerAll(): Promise<boolean> {
    const next: Record<string, string | undefined> = {};
    let ok = true;
    for (const [k, entry] of drawerRules.entries()) {
      const msg = await runFieldValidationRules(k, getProFormPathValue(drawerValues, entry.path), entry.getRules(), drawerValues);
      if (msg) { next[k] = msg; ok = false; }
    }
    drawerErrors = next;
    return ok;
  }

  function setDrawerFieldValue(name: ProFormFieldName, val: unknown): void {
    const key = normalizeProFormFieldName(name) ?? '';
    if (!key) return;
    drawerValues = setProFormPathValue(drawerValues, name, val);
    if (triggerList.includes('change')) void validateDrawerField(name);
    else if (drawerErrors[key]) {
      const { [key]: _drop, ...rest } = drawerErrors;
      drawerErrors = rest;
    }
    onValuesChange?.({ [key]: val }, drawerValues);
  }

  const drawerFormInstance: ProFormInstance = {
    getFieldValue: (n) => getProFormPathValue(drawerValues, n),
    getFieldsValue: () => ({ ...drawerValues }),
    setFieldValue: setDrawerFieldValue,
    setFieldsValue: (patch) => { for (const [k, v] of Object.entries(patch)) setDrawerFieldValue(k, v); },
    resetFields: (names) => {
      if (!names || names.length === 0) { drawerValues = applyDrawerConverts({ ...initialValues }); drawerErrors = {}; onReset?.(); return; }
      let next = { ...drawerValues };
      const nextErr = { ...drawerErrors };
      for (const n of names) {
        const k = normalizeProFormFieldName(n) ?? '';
        if (hasProFormPathValue(initialValues, n)) {
          const entry = drawerConverts.get(k);
          const initVal = getProFormPathValue(initialValues, n);
          next = setProFormPathValue(next, n, entry ? entry.fn(initVal, next) : initVal);
        } else if (!Array.isArray(n)) Reflect.deleteProperty(next, k);
        Reflect.deleteProperty(nextErr, k);
      }
      drawerValues = next;
      drawerErrors = nextErr;
    },
    validateFields: async (names) => {
      const targets: ProFormFieldName[] = names && names.length > 0 ? names : Array.from(drawerRules.values()).map((e) => e.path);
      const errorFields: Array<{ name: string; errors: string[] }> = [];
      for (const n of targets) {
        const k = normalizeProFormFieldName(n) ?? '';
        const ok = await validateDrawerField(n);
        const msg = drawerErrors[k];
        if (!ok && msg) errorFields.push({ name: k, errors: [msg] });
      }
      if (errorFields.length > 0) throw { values: { ...drawerValues }, errorFields } satisfies ProFormFinishFailedInfo;
      return { ...drawerValues };
    },
    validateAll: validateDrawerAll,
    submit: async () => { await runSubmit(effectiveSubmit, false); },
    reset: () => { drawerConvertedKeys.clear(); drawerValues = applyDrawerConverts({ ...initialValues }); drawerErrors = {}; onReset?.(); },
  };
  $effect(() => { formRef?.(drawerFormInstance); });

  provideFormValuesContext({ get values() { return drawerValues; }, setFieldValue: setDrawerFieldValue });
  provideProFormContext({
    get values() { return drawerValues; },
    get errors() { return drawerErrors; },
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
    get submitting() { return busy; },
    get validateTrigger() { return validateTrigger; },
    get formRef() { return drawerFormInstance; },
    getValue(name) { return getProFormPathValue(drawerValues, name); },
    setValue: setDrawerFieldValue,
    getPathValue(name) { return getProFormPathValue(drawerValues, name); },
    setPathValue: setDrawerFieldValue,
    registerField(name, getRules) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      drawerRules.set(key, { path: name, getRules });
      return () => drawerRules.delete(key);
    },
    registerTransform(name, fn) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      drawerTransforms.set(key, { path: name, fn });
      return () => drawerTransforms.delete(key);
    },
    registerConvertValue(name, fn) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      drawerConverts.set(key, { path: name, fn });
      untrack(() => {
        if (!drawerConvertedKeys.has(key) && hasProFormPathValue(drawerValues, name)) {
          drawerConvertedKeys.add(key);
          const cur = getProFormPathValue(drawerValues, name);
          const converted = fn(cur, drawerValues);
          if (converted !== cur) drawerValues = setProFormPathValue(drawerValues, name, converted);
        }
      });
      return () => drawerConverts.delete(key);
    },
    notifyFieldBlur(name) { if (triggerList.includes('blur')) void validateDrawerField(name); },
    validateField: validateDrawerField,
    validateAll: validateDrawerAll,
    reset: drawerFormInstance.reset,
    submit: drawerFormInstance.submit,
  });
  $effect(() => {
    if (!open || !proRequest) return;
    let cancelled = false;
    void proRequest().then((res) => {
      if (!cancelled && res && typeof res === 'object') {
        drawerConvertedKeys.clear();
        drawerValues = applyDrawerConverts({ ...initialValues, ...res });
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  });
  let loading = $state(false);
  const busy = $derived(loading || isSubmitting || confirmLoading);
  const quickFields = $derived(!children && isSchemaQuickFieldList(fields) ? fields : undefined);
  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'Drawer',
    props: { title, open, side: resolvedSide, loading: busy, placement },
    configClassNames: componentConfig.semanticClassNames,
    configStyles: componentConfig.semanticStyles,
    classNames,
    styles: slotStyles,
  }));

  const widthStyle = $derived(
    typeof width === 'number'
      ? `width: ${width}px; max-width: 100vw;`
      : typeof width === 'string' && (width.includes('px') || width.includes('%') || width.includes('rem'))
        ? `width: ${width}; max-width: 100vw;`
        : undefined
  );
  const effectiveSaveAndContinueText = $derived(
    saveAndContinueText ?? componentText(i18n, effectiveLocale, 'form.saveAndContinue', componentConfig.localeMessages),
  );
  const hasSaveAndContinue = $derived(showSaveAndContinue || onSaveAndContinue !== undefined);
  let submitError = $state('');
  let round = 0;
  let nextRequestId = 0;
  let activeRequest: { id: number; round: number; onsubmit?: Props['onFinish']; keepOpen?: boolean } | undefined;
  let formElement = $state<HTMLFormElement | undefined>(undefined);
  let destroyed = false;

  let lastOpen: boolean | undefined = undefined;
  let lastOnsubmit: Props['onFinish'];
  let hasLastOnsubmit = false;
  function resetRequestState() {
    round += 1;
    activeRequest = undefined;
    loading = false;
    submitError = '';
  }

  function focusFirstField() {
    if (!autoFocusFirst || destroyed || !open) return;
    queueMicrotask(() => {
      if (destroyed || !open || !formElement) return;
      const target = formElement.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );
      target?.focus();
    });
  }

  let lastInitialSignature = untrack(() => JSON.stringify(initialValues));
  $effect(() => {
    if (!syncToInitialValues) return;
    const sig = JSON.stringify(initialValues);
    if (sig === lastInitialSignature) return;
    lastInitialSignature = sig;
    drawerConvertedKeys.clear();
    drawerValues = applyDrawerConverts({ ...initialValues });
    drawerErrors = {};
  });

  $effect(() => {
    if (open === lastOpen) return;
    const opening = open && lastOpen === false;
    lastOpen = open;
    resetRequestState();
    if (opening || open) {
      if (resetOnOpen) {
        untrack(() => {
          drawerConvertedKeys.clear();
          drawerValues = applyDrawerConverts({ ...initialValues });
          drawerErrors = {};
        });
        onReset?.();
        formElement?.reset();
      } else if (opening && syncToInitialValues) {
        untrack(() => {
          lastInitialSignature = JSON.stringify(initialValues);
          drawerConvertedKeys.clear();
          drawerValues = applyDrawerConverts({ ...initialValues });
          drawerErrors = {};
        });
      }
      focusFirstField();
    }
  });

  $effect(() => {
    const handler = effectiveSubmit;
    if (!hasLastOnsubmit) {
      hasLastOnsubmit = true;
      lastOnsubmit = handler;
      return;
    }
    if (handler === lastOnsubmit) return;
    lastOnsubmit = handler;
    resetRequestState();
  });

  onDestroy(() => {
    destroyed = true;
    formElement = undefined;
    resetRequestState();
  });

  function isCurrentRequest(token: { id: number; round: number; onsubmit?: Props['onFinish']; keepOpen?: boolean }) {
    const expected = token.keepOpen ? (onSaveAndContinue ?? effectiveSubmit) : effectiveSubmit;
    return !destroyed && activeRequest === token && token.round === round && token.onsubmit === expected;
  }

  function closeForm() {
    loading = false;
    if (visible !== undefined) {
      visible = false;
    }
    open = false;
    onOpenChange?.(false);
    onVisibleChange?.(false);
  }

  function handleOpenChange(next: boolean) {
    if (next) {
      if (visible !== undefined) visible = true;
      open = true;
      onOpenChange?.(true);
      onVisibleChange?.(true);
      return;
    }
    if (busy) {
      if (visible !== undefined) visible = true;
      open = true;
      return;
    }
    if (visible !== undefined) visible = false;
    open = false;
    onOpenChange?.(false);
    onVisibleChange?.(false);
  }

  let dirtyDiffOpen = $state(false);
  let pendingDirtySubmit: { handler: Props['onFinish']; keepOpen: boolean } | null = null;
  const dirtyDiffCfg = $derived(resolveConfirmDirtyDiffOptions(confirmDirtyDiff));
  const drawerDirtyChanges = $derived(
    dirtyDiffCfg.enabled ? computeFormDirtyDiff(initialValues, drawerValues, dirtyDiffCfg) : [],
  );

  async function runSubmit(handler: Props['onFinish'], keepOpen: boolean, bypassDirtyDiff = false) {
    if (!open || destroyed || disabled || readonly || busy) return;
    const token = { id: ++nextRequestId, round, onsubmit: handler, keepOpen };
    activeRequest = token;
    loading = true;
    submitError = '';
    try {
      const ok = await validateDrawerAll();
      if (!ok) {
        const errorFields = Object.entries(drawerErrors)
          .filter((entry): entry is [string, string] => Boolean(entry[1]))
          .map(([name, msg]) => ({ name, errors: [msg] }));
        onFinishFailed?.({ values: { ...drawerValues }, errorFields });
        return;
      }
      if (!bypassDirtyDiff && dirtyDiffCfg.enabled && drawerDirtyChanges.length > 0) {
        pendingDirtySubmit = { handler, keepOpen };
        dirtyDiffOpen = true;
        return;
      }
      const transformed = applyProFormTransforms(drawerValues, drawerTransforms);
      const payload = omitNil ? omitNilValues(transformed) : transformed;
      const result = await handler?.(payload);
      if (!isCurrentRequest(token)) return;
      if (result === false) return;
      await reloadTableActionRef(tableActionRef);
      if (keepOpen) {
        drawerConvertedKeys.clear();
        drawerValues = applyDrawerConverts({ ...initialValues });
        drawerErrors = {};
        onReset?.();
        formElement?.reset();
        focusFirstField();
      } else {
        closeForm();
      }
    } catch {
      if (!isCurrentRequest(token)) return;
      submitError = i18n.t('common.submitRejected');
    } finally {
      if (activeRequest === token) {
        activeRequest = undefined;
        loading = false;
      }
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (e.currentTarget !== formElement) return;
    await runSubmit(effectiveSubmit, false);
  }

  async function handleSaveAndContinue() {
    await runSubmit(onSaveAndContinue ?? effectiveSubmit, true);
  }

  function handleCancel() {
    if (busy) return;
    effectiveCancel?.();
    closeForm();
  }

  function handleCloseRequest(close: () => void) {
    if (busy) return;
    close();
  }
</script>

{#if triggerSnippet}
  <button
    type="button"
    class="inline-flex cursor-pointer bg-transparent border-0 p-0 text-start"
    onclick={() => { handleOpenChange(true); }}
    {disabled}
  >
    {@render triggerSnippet()}
  </button>
{:else if triggerText}
  <Button variant={triggerVariant} size={triggerSize} {disabled} onclick={() => { handleOpenChange(true); }}>
    {triggerText}
  </Button>
{/if}

<Sheet.Root
  bind:open
  side={resolvedSide}
  closeOnOverlayClick={maskClosable}
  onClose={handleCancel}
  onCloseRequest={handleCloseRequest}
  {classNames}
  styles={slotStyles}
  class={cn(widthClass, 'p-0 overflow-hidden', className)}
  style={widthStyle}
>
  <Sheet.Content class={cn('flex flex-col h-full gap-0 p-0', anatomy.classes.content)} style={anatomy.styles.content}>
    {#if resourceName && !children && !quickFields}
      <div class="flex flex-col h-full">
        <Sheet.Header class={cn('px-6 py-4 border-b border-border/60', anatomy.classes.header)} style={anatomy.styles.header}>
          <Sheet.Title>{title}</Sheet.Title>
          {#if description}
            <Sheet.Description>{description}</Sheet.Description>
          {/if}
        </Sheet.Header>
        <div class="flex-1 px-6 py-4 overflow-y-auto space-y-4">
          {#if !destroyOnClose || open}
            <SchemaDialogFormBody
              {resourceName}
              {action}
              {recordId}
              {schemaColumns}
              {confirmDirtyDiff}
              showSaveAndContinue={hasSaveAndContinue}
              saveAndContinueText={effectiveSaveAndContinueText}
              cancelText={effectiveCancelText}
              submitText={effectiveSubmitText}
              {disabled}
              onCancel={handleCancel}
              onCloseSuccess={closeForm}
              {onReset}
              onFormSuccess={async () => { await reloadTableActionRef(tableActionRef); onFormSuccess?.(); }}
            />
          {/if}
        </div>
      </div>
    {:else}
      <form
        bind:this={formElement}
        onsubmit={handleSubmit}
        aria-busy={busy}
        data-layout={layout}
        data-label-align={labelAlign}
        style={formLayoutStyle(labelWidth, labelCol?.span)}
        class="flex flex-col h-full"
      >
        <Sheet.Header class={cn('px-6 py-4 border-b border-border/60', anatomy.classes.header)} style={anatomy.styles.header}>
          <Sheet.Title>{title}</Sheet.Title>
          {#if description}
            <Sheet.Description>{description}</Sheet.Description>
          {/if}
        </Sheet.Header>

        <div class="flex-1 px-6 py-4 overflow-y-auto space-y-4">
          {#if submitError}
            <FeedbackNotice tone="danger" message={submitError} />
          {/if}
          {#if !destroyOnClose || open}
            {#if children}
              <div class={grid ? 'grid grid-cols-24 gap-4' : 'space-y-4'} style={grid ? gridRowStyle(rowProps) : undefined}>
                {@render children()}
              </div>
            {:else if quickFields}
              <SchemaQuickFields fields={quickFields} values={drawerValues} onchange={(key, value) => setDrawerFieldValue(key, value)} disabled={disabled || readonly} />
            {/if}
          {/if}
        </div>

        {#if footer !== false && submitter !== false}
          <Sheet.Footer class={cn('px-6 py-3 border-t border-border/60 flex flex-row items-center justify-end gap-2 bg-muted/20', anatomy.classes.footer)} style={anatomy.styles.footer}>
            {#if footer}
              {@render footer()}
            {:else if typeof submitter === 'object' && submitter.render}
              {@render submitter.render({
                submit: () => void runSubmit(effectiveSubmit, false),
                reset: handleCancel,
                submitting: busy,
                values: drawerValues,
              })}
            {:else}
              {#if !(typeof submitter === 'object' && submitter.resetButtonProps?.hidden)}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy || (typeof submitter === 'object' && submitter.resetButtonProps?.disabled)}
                  onclick={handleCancel}
                >
                  {effectiveCancelText}
                </Button>
              {/if}
              {#if hasSaveAndContinue}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-svadmin-save-and-continue="true"
                  disabled={busy || disabled}
                  onclick={handleSaveAndContinue}
                >
                  {effectiveSaveAndContinueText}
                </Button>
              {/if}
              <Button
                type="submit"
                size="sm"
                disabled={busy || disabled || (typeof submitter === 'object' && submitter.submitButtonProps?.disabled)}
                class="gap-1.5 min-w-20"
              >
                {#if busy || (typeof submitter === 'object' && submitter.submitButtonProps?.loading)}
                  <Loader2 class="h-4 w-4 animate-spin" />
                {/if}
                {effectiveSubmitText}
              </Button>
            {/if}
          </Sheet.Footer>
        {/if}
      </form>
    {/if}
  </Sheet.Content>
</Sheet.Root>
{#if dirtyDiffCfg.enabled}
  <FormDirtyDiffModal
    bind:open={dirtyDiffOpen}
    title={dirtyDiffCfg.title}
    changes={drawerDirtyChanges}
    locale={effectiveLocale}
    confirmLoading={busy}
    onRevertField={dirtyDiffCfg.allowFieldRevert ? (field: string, prev: unknown) => setDrawerFieldValue(field, prev) : undefined}
    onCancel={() => {
      dirtyDiffOpen = false;
      pendingDirtySubmit = null;
    }}
    onConfirm={async () => {
      const next = pendingDirtySubmit;
      dirtyDiffOpen = false;
      pendingDirtySubmit = null;
      if (next) await runSubmit(next.handler, next.keepOpen, true);
    }}
  />
{/if}
