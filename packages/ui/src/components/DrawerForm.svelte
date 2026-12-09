<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import * as Sheet from './ui/sheet/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import FeedbackNotice from './content/FeedbackNotice.svelte';
  import SchemaDialogFormBody from './SchemaDialogFormBody.svelte';
  import { provideFormValuesContext } from './form-values-context.js';
  import { gridRowStyle, omitNilValues, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';
  import { provideProFormContext, runFieldValidationRules, type ProFormSubmitterConfig } from './pro-form/pro-form-context.svelte.js';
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
    destroyOnClose?: boolean;
    footer?: Snippet | false;
    submitter?: ProFormSubmitterConfig | false;
    initialValues?: Record<string, unknown>;
    request?: () => Promise<Record<string, unknown>>;
    omitNil?: boolean;
    grid?: boolean;
    rowProps?: ProFormRowProps;
    colProps?: ProFormColProps;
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
    submitText = 'Save',
    okText,
    cancelText = 'Cancel',
    showSaveAndContinue = false,
    saveAndContinueText,
    resetOnOpen = false,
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
    destroyOnClose: destroyOnCloseProp,
    footer,
    submitter,
    initialValues = {},
    request: proRequest,
    omitNil = false,
    grid = false,
    rowProps,
    colProps,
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
    triggerSnippet,
    children,
  }: Props = $props();

  $effect(() => {
    if (visible !== undefined && visible !== open) {
      open = visible;
    }
  });

  const componentConfig = useComponentConfig();
  const drawerDefaults = $derived(componentConfig.componentDefaults['Drawer'] ?? {});
  const side = $derived(sideProp ?? drawerDefaults.side ?? 'right');
  const maskClosable = $derived(maskClosableProp ?? drawerDefaults.maskClosable ?? true);
  const destroyOnClose = $derived(destroyOnCloseProp ?? drawerDefaults.destroyOnClose ?? false);
  const resolvedSide = $derived(placement ?? side);
  const effectiveSubmit = $derived(onFinish ?? onOk ?? onsubmit);
  const effectiveCancel = $derived(onCancel ?? oncancel);
  const effectiveSubmitText = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined) ?? okText ?? submitText,
  );
  const effectiveCancelText = $derived(
    (typeof submitter === 'object' ? submitter.searchConfig?.resetText : undefined) ?? cancelText,
  );

  let drawerValues = $state<Record<string, unknown>>(untrack(() => ({ ...initialValues })));
  let drawerErrors = $state<Record<string, string | undefined>>({});
  const drawerRules = new Map<string, () => readonly FormRule[]>();
  function setDrawerFieldValue(key: string, val: unknown): void {
    drawerValues = { ...drawerValues, [key]: val };
    if (drawerErrors[key]) {
      const { [key]: _drop, ...rest } = drawerErrors;
      drawerErrors = rest;
    }
  }
  provideFormValuesContext({ get values() { return drawerValues; }, setFieldValue: setDrawerFieldValue });
  provideProFormContext({
    get values() { return drawerValues; },
    get errors() { return drawerErrors; },
    get readonly() { return false; },
    get disabled() { return disabled; },
    get layout() { return 'vertical' as const; },
    get grid() { return grid; },
    get colProps() { return colProps; },
    get submitting() { return busy; },
    getValue(name) { return drawerValues[name]; },
    setValue: setDrawerFieldValue,
    registerField(name, getRules) {
      drawerRules.set(name, getRules);
      return () => drawerRules.delete(name);
    },
    async validateField(name) {
      const getter = drawerRules.get(name);
      if (!getter) return true;
      const msg = await runFieldValidationRules(name, drawerValues[name], getter(), drawerValues);
      if (msg) { drawerErrors = { ...drawerErrors, [name]: msg }; return false; }
      return true;
    },
    async validateAll() {
      const next: Record<string, string | undefined> = {};
      let ok = true;
      for (const [k, getter] of drawerRules.entries()) {
        const msg = await runFieldValidationRules(k, drawerValues[k], getter(), drawerValues);
        if (msg) { next[k] = msg; ok = false; }
      }
      drawerErrors = next;
      return ok;
    },
    reset() { drawerValues = { ...initialValues }; drawerErrors = {}; onReset?.(); },
    async submit() { await runSubmit(effectiveSubmit, false); },
  });
  $effect(() => {
    if (!open || !proRequest) return;
    let cancelled = false;
    void proRequest().then((res) => {
      if (!cancelled && res && typeof res === 'object') drawerValues = { ...initialValues, ...res };
    }).catch(() => {});
    return () => { cancelled = true; };
  });
  let loading = $state(false);
  const busy = $derived(loading || isSubmitting || confirmLoading);

  const widthStyle = $derived(
    typeof width === 'number'
      ? `width: ${width}px; max-width: 100vw;`
      : typeof width === 'string' && (width.includes('px') || width.includes('%') || width.includes('rem'))
        ? `width: ${width}; max-width: 100vw;`
        : undefined
  );
  const i18n = useTranslation();
  const effectiveSaveAndContinueText = $derived(saveAndContinueText ?? componentText(i18n, i18n.locale, 'form.saveAndContinue'));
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

  $effect(() => {
    if (open === lastOpen) return;
    const opening = open && lastOpen === false;
    lastOpen = open;
    resetRequestState();
    if (opening || open) {
      if (resetOnOpen) {
        onReset?.();
        formElement?.reset();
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

  async function runSubmit(handler: Props['onFinish'], keepOpen: boolean) {
    if (!open || destroyed || disabled || busy) return;
    const token = { id: ++nextRequestId, round, onsubmit: handler, keepOpen };
    activeRequest = token;
    loading = true;
    submitError = '';
    try {
      const nextErr: Record<string, string | undefined> = {};
      let ok = true;
      for (const [k, getter] of drawerRules.entries()) {
        const msg = await runFieldValidationRules(k, drawerValues[k], getter(), drawerValues);
        if (msg) { nextErr[k] = msg; ok = false; }
      }
      drawerErrors = nextErr;
      if (!ok) return;
      const payload = omitNil ? omitNilValues(drawerValues) : { ...drawerValues };
      const result = await handler?.(payload);
      if (!isCurrentRequest(token)) return;
      if (result === false) return;
      if (keepOpen) {
        drawerValues = { ...initialValues };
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
  class={cn(widthClass, 'p-0 overflow-hidden', className)}
  style={widthStyle}
>
  <Sheet.Content class="flex flex-col h-full gap-0 p-0">
    {#if resourceName && !children}
      <div class="flex flex-col h-full">
        <Sheet.Header class="px-6 py-4 border-b border-border/60">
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
              showSaveAndContinue={hasSaveAndContinue}
              saveAndContinueText={effectiveSaveAndContinueText}
              {cancelText}
              submitText={effectiveSubmitText}
              {disabled}
              onCancel={handleCancel}
              onCloseSuccess={closeForm}
              {onReset}
              {onFormSuccess}
            />
          {/if}
        </div>
      </div>
    {:else}
      <form bind:this={formElement} onsubmit={handleSubmit} aria-busy={busy} class="flex flex-col h-full">
        <Sheet.Header class="px-6 py-4 border-b border-border/60">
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
            {/if}
          {/if}
        </div>

        {#if footer !== false && submitter !== false}
          <Sheet.Footer class="px-6 py-3 border-t border-border/60 flex flex-row items-center justify-end gap-2 bg-muted/20">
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
