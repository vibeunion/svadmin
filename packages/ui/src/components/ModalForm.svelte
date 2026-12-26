<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import * as Dialog from './ui/dialog/index.js';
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
    deleteProFormPathValue,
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
    widthClass?: string;
    width?: number | string;
    size?: 'sm' | 'md' | 'lg';
    maskClosable?: boolean;
    draggable?: boolean;
    fullscreenable?: boolean;
    fullscreen?: boolean;
    isSubmitting?: boolean;
    confirmLoading?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    layout?: 'vertical' | 'horizontal' | 'inline';
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    formSize?: 'mini' | 'small' | 'default' | 'large' | undefined;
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
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Modal'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Modal'>> | undefined;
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
    triggerText = 'Open Form',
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
    widthClass = '',
    width,
    size: sizeProp,
    maskClosable: maskClosableProp,
    draggable = false,
    fullscreenable = false,
    fullscreen = $bindable(false),
    isSubmitting = false,
    confirmLoading = false,
    disabled = false,
    readonly = false,
    layout = 'vertical',
    labelWidth,
    labelAlign = 'left',
    labelCol,
    wrapperCol,
    formSize,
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

  const config = useComponentConfig();
  const modalDefaults = $derived(config.componentDefaults['Modal'] ?? {});
  const size = $derived(sizeProp ?? modalDefaults.size ?? 'md');
  const maskClosable = $derived(maskClosableProp ?? modalDefaults.maskClosable ?? false);
  const destroyOnClose = $derived(destroyOnCloseProp ?? modalDefaults.destroyOnClose ?? false);
  const configActive = hasComponentConfig();
  const i18n = useTranslation();
  const effectiveLocale = $derived(configActive ? config.locale : i18n.locale);
  const effectiveSubmit = $derived(onFinish ?? onOk ?? onsubmit);
  const effectiveCancel = $derived(onCancel ?? oncancel);
  const effectiveSubmitText = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined)
      ?? okText
      ?? submitText
      ?? componentText(i18n, effectiveLocale, 'common.confirm', config.localeMessages),
  );
  const effectiveCancelText = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.resetText : undefined)
      ?? cancelText
      ?? componentText(i18n, effectiveLocale, 'common.cancel', config.localeMessages),
  );

  let modalValues = $state<Record<string, unknown>>(untrack(() => ({ ...initialValues })));
  let modalErrors = $state<Record<string, string | undefined>>({});
  const modalRules = new Map<string, { path: ProFormFieldName; getRules: () => readonly FormRule[] }>();
  const modalTransforms = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const modalConverts = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const modalConvertedKeys = new Set<string>();
  const triggerList = $derived(Array.isArray(validateTrigger) ? validateTrigger : [validateTrigger]);
  const quickFields = $derived(!children && isSchemaQuickFieldList(fields) ? fields : undefined);

  function applyModalConverts(raw: Record<string, unknown>): Record<string, unknown> {
    let next = { ...raw };
    for (const [k, entry] of modalConverts.entries()) {
      if (hasProFormPathValue(next, entry.path)) {
        const cur = getProFormPathValue(next, entry.path);
        const converted = entry.fn(cur, next);
        next = Array.isArray(entry.path) && entry.path.length > 1
          ? setProFormPathValue(next, entry.path, converted)
          : { ...next, [k]: converted };
        modalConvertedKeys.add(k);
      }
    }
    return next;
  }

  async function validateModalField(name: ProFormFieldName): Promise<boolean> {
    const key = normalizeProFormFieldName(name) ?? '';
    const entry = modalRules.get(key);
    if (!entry) return true;
    const msg = await runFieldValidationRules(key, getProFormPathValue(modalValues, entry.path), entry.getRules(), modalValues);
    if (msg) { modalErrors = { ...modalErrors, [key]: msg }; return false; }
    if (modalErrors[key]) { const { [key]: _drop, ...rest } = modalErrors; modalErrors = rest; }
    return true;
  }

  async function validateModalAll(): Promise<boolean> {
    const next: Record<string, string | undefined> = {};
    let ok = true;
    for (const [k, entry] of modalRules.entries()) {
      const msg = await runFieldValidationRules(k, getProFormPathValue(modalValues, entry.path), entry.getRules(), modalValues);
      if (msg) { next[k] = msg; ok = false; }
    }
    modalErrors = next;
    return ok;
  }

  function setModalFieldValue(name: ProFormFieldName, val: unknown): void {
    const key = normalizeProFormFieldName(name) ?? '';
    if (!key) return;
    modalValues = setProFormPathValue(modalValues, name, val);
    if (triggerList.includes('change')) void validateModalField(name);
    else if (modalErrors[key]) {
      const { [key]: _drop, ...rest } = modalErrors;
      modalErrors = rest;
    }
    onValuesChange?.({ [key]: val }, modalValues);
  }

  const modalFormInstance: ProFormInstance = {
    getFieldValue: (n) => getProFormPathValue(modalValues, n),
    getFieldsValue: () => ({ ...modalValues }),
    setFieldValue: setModalFieldValue,
    setFieldsValue: (patch) => { for (const [k, v] of Object.entries(patch)) setModalFieldValue(k, v); },
    resetFields: (names) => {
      if (!names || names.length === 0) { modalValues = applyModalConverts({ ...initialValues }); modalErrors = {}; onReset?.(); return; }
      let next = { ...modalValues };
      const nextErr = { ...modalErrors };
      for (const n of names) {
        const k = normalizeProFormFieldName(n) ?? '';
        if (hasProFormPathValue(initialValues, n)) {
          const entry = modalConverts.get(k);
          const initVal = getProFormPathValue(initialValues, n);
          next = setProFormPathValue(next, n, entry ? entry.fn(initVal, next) : initVal);
        } else {
          next = deleteProFormPathValue(next, n);
        }
        Reflect.deleteProperty(nextErr, k);
      }
      modalValues = next;
      modalErrors = nextErr;
    },
    validateFields: async (names) => {
      const targets: ProFormFieldName[] = names && names.length > 0 ? names : Array.from(modalRules.values()).map((e) => e.path);
      const errorFields: Array<{ name: string; errors: string[] }> = [];
      for (const n of targets) {
        const k = normalizeProFormFieldName(n) ?? '';
        const ok = await validateModalField(n);
        const msg = modalErrors[k];
        if (!ok && msg) errorFields.push({ name: k, errors: [msg] });
      }
      if (errorFields.length > 0) throw { values: { ...modalValues }, errorFields } satisfies ProFormFinishFailedInfo;
      return { ...modalValues };
    },
    validateAll: validateModalAll,
    submit: async () => { await runSubmit(effectiveSubmit, false); },
    reset: () => { modalConvertedKeys.clear(); modalValues = applyModalConverts({ ...initialValues }); modalErrors = {}; onReset?.(); },
  };
  $effect(() => { formRef?.(modalFormInstance); });

  const effectiveProFormSize = $derived<'mini' | 'small' | 'default' | 'large'>(
    formSize ?? (size === 'sm' ? 'small' : size === 'lg' ? 'large' : 'default'),
  );
  provideFormValuesContext({ get values() { return modalValues; }, setFieldValue: setModalFieldValue });
  provideProFormContext({
    get values() { return modalValues; },
    get errors() { return modalErrors; },
    get readonly() { return readonly; },
    get disabled() { return disabled; },
    get size() { return effectiveProFormSize; },
    get layout() { return layout; },
    get labelWidth() { return labelWidth; },
    get labelAlign() { return labelAlign; },
    get labelCol() { return labelCol; },
    get wrapperCol() { return wrapperCol; },
    get grid() { return grid; },
    get colProps() { return colProps; },
    get submitting() { return busy; },
    get validateTrigger() { return validateTrigger; },
    get formRef() { return modalFormInstance; },
    getValue(name) { return getProFormPathValue(modalValues, name); },
    setValue: setModalFieldValue,
    getPathValue(name) { return getProFormPathValue(modalValues, name); },
    setPathValue: setModalFieldValue,
    registerField(name, getRules) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      modalRules.set(key, { path: name, getRules });
      return () => modalRules.delete(key);
    },
    registerTransform(name, fn) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      modalTransforms.set(key, { path: name, fn });
      return () => modalTransforms.delete(key);
    },
    registerConvertValue(name, fn) {
      const key = normalizeProFormFieldName(name) ?? '';
      if (!key) return () => {};
      modalConverts.set(key, { path: name, fn });
      untrack(() => {
        if (!modalConvertedKeys.has(key) && hasProFormPathValue(modalValues, name)) {
          modalConvertedKeys.add(key);
          const cur = getProFormPathValue(modalValues, name);
          const converted = fn(cur, modalValues);
          if (converted !== cur) modalValues = setProFormPathValue(modalValues, name, converted);
        }
      });
      return () => modalConverts.delete(key);
    },
    notifyFieldBlur(name) { if (triggerList.includes('blur')) void validateModalField(name); },
    validateField: validateModalField,
    validateAll: validateModalAll,
    reset: modalFormInstance.reset,
    submit: modalFormInstance.submit,
  });
  $effect(() => {
    if (!open || !proRequest) return;
    let cancelled = false;
    void proRequest().then((res) => {
      if (!cancelled && res && typeof res === 'object') {
        modalConvertedKeys.clear();
        modalValues = applyModalConverts({ ...initialValues, ...res });
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  });
  const effectiveSaveAndContinueText = $derived(saveAndContinueText ?? componentText(i18n, effectiveLocale, 'form.saveAndContinue', config.localeMessages));
  const hasSaveAndContinue = $derived(showSaveAndContinue || onSaveAndContinue !== undefined);
  let loading = $state(false);
  const busy = $derived(loading || isSubmitting || confirmLoading);
  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'Modal',
    props: { title, open, size, layout, loading: busy, fullscreen },
    configClassNames: config.semanticClassNames,
    configStyles: config.semanticStyles,
    classNames,
    styles: slotStyles,
  }));

  const widthStyle = $derived(
    typeof width === 'number'
      ? `width: ${width}px; max-width: calc(100vw - 2rem);`
      : typeof width === 'string' && (width.includes('px') || width.includes('%') || width.includes('rem'))
        ? `width: ${width}; max-width: calc(100vw - 2rem);`
        : undefined
  );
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
    modalConvertedKeys.clear();
    modalValues = applyModalConverts({ ...initialValues });
    modalErrors = {};
  });

  $effect(() => {
    if (open === lastOpen) return;
    const opening = open && lastOpen === false;
    const closing = !open && lastOpen === true;
    lastOpen = open;
    resetRequestState();
    if (opening || open) {
      if (resetOnOpen) {
        untrack(() => {
          modalConvertedKeys.clear();
          modalValues = applyModalConverts({ ...initialValues });
          modalErrors = {};
        });
        onReset?.();
        formElement?.reset();
      } else if (opening && syncToInitialValues) {
        untrack(() => {
          lastInitialSignature = JSON.stringify(initialValues);
          modalConvertedKeys.clear();
          modalValues = applyModalConverts({ ...initialValues });
          modalErrors = {};
        });
      }
      focusFirstField();
    } else if (closing && destroyOnClose) {
      untrack(() => {
        modalConvertedKeys.clear();
        modalValues = applyModalConverts({ ...initialValues });
        modalErrors = {};
      });
      formElement?.reset();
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
  const modalDirtyChanges = $derived(
    dirtyDiffCfg.enabled ? computeFormDirtyDiff(initialValues, modalValues, dirtyDiffCfg) : [],
  );

  async function runSubmit(handler: Props['onFinish'], keepOpen: boolean, bypassDirtyDiff = false) {
    if (!open || destroyed || disabled || readonly || busy) return;
    const token = { id: ++nextRequestId, round, onsubmit: handler, keepOpen };
    activeRequest = token;
    loading = true;
    submitError = '';
    try {
      const valid = await validateModalAll();
      if (!valid) {
        const errorFields = Object.entries(modalErrors)
          .filter((entry): entry is [string, string] => Boolean(entry[1]))
          .map(([name, msg]) => ({ name, errors: [msg] }));
        onFinishFailed?.({ values: { ...modalValues }, errorFields });
        return;
      }
      if (!bypassDirtyDiff && dirtyDiffCfg.enabled && modalDirtyChanges.length > 0) {
        pendingDirtySubmit = { handler, keepOpen };
        dirtyDiffOpen = true;
        return;
      }
      const transformed = applyProFormTransforms(modalValues, modalTransforms);
      const payload = omitNil ? omitNilValues(transformed) : transformed;
      const result = await handler?.(payload);
      if (!isCurrentRequest(token)) return;
      if (result === false) return;
      await reloadTableActionRef(tableActionRef);
      if (keepOpen) {
        modalConvertedKeys.clear();
        modalValues = applyModalConverts({ ...initialValues });
        modalErrors = {};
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
</script>

<Dialog.Root bind:open onOpenChange={handleOpenChange}>
  {#if triggerSnippet}
    <Dialog.Trigger>
      {#snippet child({ props })}
        <div {...props} class="inline-flex">
          {@render triggerSnippet()}
        </div>
      {/snippet}
    </Dialog.Trigger>
  {:else if triggerText}
    <Dialog.Trigger>
      {#snippet child({ props })}
        <Button {...props} variant={triggerVariant} size={triggerSize} {disabled}>
          {triggerText}
        </Button>
      {/snippet}
    </Dialog.Trigger>
  {/if}

  <Dialog.Content closeOnOverlayClick={maskClosable} {size} loading={busy} {draggable} {fullscreenable} bind:fullscreen {classNames} styles={slotStyles} class={cn('svadmin-dialog-form flex flex-col overflow-hidden', widthClass, className)} style={widthStyle}>
    {#if resourceName && !children && !quickFields}
      <div class="flex min-h-0 max-h-full flex-1 flex-col gap-4 overflow-hidden [&>[data-slot=dialog-header]]:shrink-0 [&>[data-slot=dialog-footer]]:shrink-0 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:min-h-0 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:flex-1 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:overflow-x-hidden [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:overflow-y-auto [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:px-5 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:py-6">
        <Dialog.Header class={anatomy.classes.header} style={anatomy.styles.header}>
          <Dialog.Title>{title}</Dialog.Title>
          {#if description}
            <Dialog.Description>{description}</Dialog.Description>
          {/if}
        </Dialog.Header>
        <div class={cn('svadmin-dialog-body', anatomy.classes.body)} style={anatomy.styles.body}>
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
        class="flex min-h-0 max-h-full flex-1 flex-col gap-4 overflow-hidden [&>[data-slot=dialog-header]]:shrink-0 [&>[data-slot=dialog-footer]]:shrink-0 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:min-h-0 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:flex-1 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:overflow-x-hidden [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:overflow-y-auto [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:px-5 [&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer])]:py-6"
      >
        <Dialog.Header class={anatomy.classes.header} style={anatomy.styles.header}>
          <Dialog.Title>{title}</Dialog.Title>
          {#if description}
            <Dialog.Description>{description}</Dialog.Description>
          {/if}
        </Dialog.Header>

        <div class={cn('svadmin-dialog-body', anatomy.classes.body)} style={anatomy.styles.body}>
          {#if submitError}
            <FeedbackNotice tone="danger" message={submitError} />
          {/if}
          {#if !destroyOnClose || open}
            {#if children}
              <div class={grid ? 'grid grid-cols-24 gap-4' : 'space-y-4'} style={grid ? gridRowStyle(rowProps) : undefined}>
                {@render children()}
              </div>
            {:else if quickFields}
              <SchemaQuickFields fields={quickFields} values={modalValues} onchange={(key, value) => setModalFieldValue(key, value)} disabled={disabled || readonly} />
            {/if}
          {/if}
        </div>

        {#if footer !== false && submitter !== false}
          <Dialog.Footer class={cn('gap-2 pt-2 border-t border-border/50', anatomy.classes.footer)} style={anatomy.styles.footer}>
            {#if footer}
              {@render footer()}
            {:else if typeof submitter === 'object' && submitter.render}
              {@render submitter.render({
                submit: () => void runSubmit(effectiveSubmit, false),
                reset: handleCancel,
                submitting: busy,
                values: modalValues,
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
          </Dialog.Footer>
        {/if}
      </form>
    {/if}
  </Dialog.Content>
</Dialog.Root>
{#if dirtyDiffCfg.enabled}
  <FormDirtyDiffModal
    bind:open={dirtyDiffOpen}
    title={dirtyDiffCfg.title}
    changes={modalDirtyChanges}
    locale={effectiveLocale}
    confirmLoading={busy}
    onRevertField={dirtyDiffCfg.allowFieldRevert ? (field: string, prev: unknown) => setModalFieldValue(field, prev) : undefined}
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
