<script module lang="ts">
  export type TagsInputChangeReason = 'add' | 'remove' | 'clear' | 'sort' | 'edit';

  export interface TagsInputChangeMeta {
    reason: TagsInputChangeReason;
    changed: string[];
  }

  export type TagsInputValidationResult =
    | boolean
    | string
    | { valid: true; value?: string | undefined }
    | { valid: false; message?: string | undefined };
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { X, CircleX } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import {
    computeResponsiveVisibleTagCount,
    observeContainerInlineWidth,
  } from '../responsive-tag-collapse.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig, type ControlVariant } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    value?: string[] | undefined;
    defaultValue?: string[] | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    separator?: string | undefined;
    tokenSeparators?: string[] | undefined;
    splitOnPaste?: boolean | RegExp | string[] | undefined;
    dragToSort?: boolean | undefined;
    draggableTags?: boolean | undefined;
    editableTags?: boolean | undefined;
    onReorder?: ((nextTags: string[]) => void) | undefined;
    saveOnBlur?: boolean | undefined;
    validate?: ((
      input: string,
      values: string[],
    ) => TagsInputValidationResult | Promise<TagsInputValidationResult>) | undefined;
    renderTag?: Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>;
    prefix?: string | Snippet | undefined;
    suffix?: string | Snippet | undefined;
    addBefore?: string | Snippet | undefined;
    addAfter?: string | Snippet | undefined;
    maxItems?: number | undefined;
    maxTagCount?: number | 'responsive' | undefined;
    responsiveContainerWidthPx?: number | undefined;
    allowClear?: boolean | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    ariaInvalid?: boolean | 'true' | 'false' | undefined;
    'aria-invalid'?: boolean | 'true' | 'false' | undefined;
    describedby?: string | undefined;
    ariaLabel?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'TagsInput'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'TagsInput'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: string[], meta: TagsInputChangeMeta) => void) | undefined;
    onChange?: ((value: string[], meta: TagsInputChangeMeta) => void) | undefined;
  }

  let {
    value = $bindable(),
    defaultValue = [],
    name,
    placeholder,
    separator = ',',
    tokenSeparators,
    splitOnPaste = true,
    dragToSort = false,
    draggableTags = false,
    editableTags = false,
    onReorder,
    saveOnBlur = false,
    validate: validateTag,
    renderTag,
    prefix,
    suffix,
    addBefore,
    addAfter,
    maxItems,
    maxTagCount,
    responsiveContainerWidthPx,
    allowClear = false,
    disabled: disabledProp,
    readonly = false,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    required = false,
    invalid = false,
    ariaInvalid,
    'aria-invalid': ariaInvalidAttr,
    describedby,
    ariaLabel,
    classNames,
    styles,
    style,
    class: className = '',
    onchange,
    onChange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function tagsText(key: string, en: string, zh: string): string {
    const override = config.localeMessages?.[key];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) {
      return normalizedTarget.startsWith('zh') && translated === en ? zh : translated;
    }
    return normalizedTarget.startsWith('zh') ? zh : en;
  }
  const resolvedPlaceholder = $derived(placeholder ?? tagsText('tagsInput.placeholder', 'Add a tag', '添加标签'));
  const clearAllTagsLabel = $derived(tagsText('tagsInput.clearAll', 'Clear all tags', '清空全部标签'));
  const removeTagPrefix = $derived(componentText(i18n, activeLocale, 'common.delete', config.localeMessages));
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const size = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const variant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant);
  let internalValue = $state(untrack(() => defaultValue));
  const effectiveValue = $derived(value !== undefined ? value : internalValue);
  const isInteractiveDisabled = $derived(disabled || readonly);

  let draft = $state('');
  let composing = $state(false);
  let validating = $state(false);
  let validationEpoch = 0;
  let validationError = $state<string | null>(null);
  let dragFromIndex = $state<number | null>(null);
  let focusedTagIndex = $state<number | null>(null);
  let editingIndex = $state<number | null>(null);
  let editingDraft = $state('');
  let measuredContainerWidthPx = $state(0);
  const canReorder = $derived(dragToSort || draggableTags);
  const effectiveContainerWidth = $derived(responsiveContainerWidthPx ?? measuredContainerWidthPx);
  const resolvedVisibleLimit = $derived.by((): number | undefined => {
    if (maxTagCount === undefined) return undefined;
    if (maxTagCount === 'responsive') {
      return computeResponsiveVisibleTagCount(effectiveContainerWidth, effectiveValue).visibleCount;
    }
    return maxTagCount >= 0 ? maxTagCount : undefined;
  });
  const displayedTags = $derived(resolvedVisibleLimit !== undefined ? effectiveValue.slice(0, resolvedVisibleLimit) : effectiveValue);
  const overflowTags = $derived(resolvedVisibleLimit !== undefined ? effectiveValue.slice(resolvedVisibleLimit) : []);
  const overflowCount = $derived(overflowTags.length);
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'TagsInput',
      props: { disabled, readonly, size, variant, status, overflowCount },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  const isErrorState = $derived(
    invalid ||
      status === 'error' ||
      ariaInvalid === true ||
      ariaInvalid === 'true' ||
      ariaInvalidAttr === true ||
      ariaInvalidAttr === 'true' ||
      Boolean(validationError),
  );

  function normalized(values: readonly string[]): string[] {
    return [...new Set(values.map((item) => item.trim()).filter(Boolean))];
  }

  function update(next: string[], meta: TagsInputChangeMeta): void {
    const result = normalized(next);
    if (value !== undefined) {
      value = result;
    } else {
      internalValue = result;
    }
    onchange?.(result, meta);
    onChange?.(result, meta);
  }

  function splitByTokens(raw: string): string[] {
    const seps = tokenSeparators && tokenSeparators.length > 0 ? tokenSeparators : [separator];
    let list = [raw];
    for (const sep of seps) {
      if (!sep) continue;
      list = list.flatMap((chunk) => chunk.split(sep));
    }
    return list.map((item) => item.trim()).filter(Boolean);
  }

  function interpretValidationResult(
    candidate: string,
    res: TagsInputValidationResult,
  ): { ok: true; value: string } | { ok: false; error: string } {
    if (res === true) return { ok: true, value: candidate };
    if (res === false) return { ok: false, error: 'Invalid tag' };
    if (typeof res === 'string') return { ok: false, error: res };
    if (res && typeof res === 'object') {
      if (res.valid) {
        const nextVal = typeof res.value === 'string' ? res.value.trim() : candidate;
        return nextVal ? { ok: true, value: nextVal } : { ok: false, error: 'Invalid tag' };
      }
      return { ok: false, error: res.message || 'Invalid tag' };
    }
    return { ok: true, value: candidate };
  }

  function isPromiseLike<T>(val: unknown): val is Promise<T> {
    return Boolean(val) && (typeof val === 'object' || typeof val === 'function') && typeof (val as { then?: unknown }).then === 'function';
  }

  function commitAcceptedCandidates(accepted: string[]): void {
    if (accepted.length === 0) return;
    const existingSet = new Set(effectiveValue);
    const dedupedNew = normalized(accepted).filter((t) => !existingSet.has(t));
    const available =
      maxItems === undefined
        ? dedupedNew
        : dedupedNew.slice(0, Math.max(0, maxItems - effectiveValue.length));
    if (available.length > 0) {
      update([...effectiveValue, ...available], { reason: 'add', changed: available });
    }
    draft = '';
  }

  function add(raw: string): void {
    if (isInteractiveDisabled || validating) return;
    const candidates = splitByTokens(raw);
    if (candidates.length === 0) return;
    if (!validateTag) {
      validationError = null;
      commitAcceptedCandidates(candidates);
      return;
    }

    const accepted: string[] = [];
    let asyncIndex = -1;
    let firstPendingPromise: Promise<TagsInputValidationResult> | null = null;

    for (let i = 0; i < candidates.length; i += 1) {
      const candidate = candidates[i];
      if (candidate === undefined) continue;
      const outcome = validateTag(candidate, [...effectiveValue, ...accepted]);
      if (isPromiseLike<TagsInputValidationResult>(outcome)) {
        asyncIndex = i;
        firstPendingPromise = outcome;
        break;
      }
      const interpreted = interpretValidationResult(candidate, outcome);
      if (!interpreted.ok) {
        validationError = interpreted.error;
        continue;
      }
      validationError = null;
      accepted.push(interpreted.value);
    }

    if (asyncIndex === -1) {
      commitAcceptedCandidates(accepted);
      return;
    }

    const epoch = ++validationEpoch;
    validating = true;
    void (async () => {
      try {
        for (let i = asyncIndex; i < candidates.length; i += 1) {
          const candidate = candidates[i];
          if (candidate === undefined) continue;
          const resolved =
            i === asyncIndex && firstPendingPromise
              ? await firstPendingPromise
              : await validateTag(candidate, [...effectiveValue, ...accepted]);
          if (epoch !== validationEpoch || isInteractiveDisabled) return;
          const interpreted = interpretValidationResult(candidate, resolved);
          if (!interpreted.ok) {
            validationError = interpreted.error;
            continue;
          }
          validationError = null;
          accepted.push(interpreted.value);
        }
        if (epoch === validationEpoch && !isInteractiveDisabled) {
          commitAcceptedCandidates(accepted);
        }
      } catch (err) {
        if (epoch === validationEpoch) {
          validationError = err instanceof Error && err.message ? err.message : 'Invalid tag';
        }
      } finally {
        if (epoch === validationEpoch) {
          validating = false;
        }
      }
    })();
  }

  function commitReorder(next: string[], changed: string[]): void {
    update(next, { reason: 'sort', changed });
    onReorder?.(next);
  }
  function moveTag(fromIndex: number, toIndex: number): void {
    if (isInteractiveDisabled || fromIndex === toIndex) return;
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= effectiveValue.length || toIndex >= effectiveValue.length) return;
    const next = [...effectiveValue];
    const [moved] = next.splice(fromIndex, 1);
    if (moved === undefined) return;
    next.splice(toIndex, 0, moved);
    commitReorder(next, [moved]);
  }
  function handleReorderDrop(targetIndex: number): void {
    if (!canReorder || isInteractiveDisabled || dragFromIndex === null || dragFromIndex === targetIndex) {
      dragFromIndex = null;
      return;
    }
    const fromIndex = dragFromIndex;
    dragFromIndex = null;
    moveTag(fromIndex, targetIndex);
  }
  function handleTagKeydown(event: KeyboardEvent, index: number): void {
    if (!canReorder || isInteractiveDisabled || !event.altKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    const delta = event.key === 'ArrowLeft' ? -1 : 1;
    moveTag(index, Math.min(effectiveValue.length - 1, Math.max(0, index + delta)));
  }
  function startTagEdit(index: number, tag: string): void {
    if (!editableTags || isInteractiveDisabled) return;
    editingIndex = index;
    editingDraft = tag;
  }
  function commitTagEdit(index: number): void {
    if (editingIndex !== index) return;
    const nextValue = editingDraft.trim();
    editingIndex = null;
    if (!nextValue || nextValue === effectiveValue[index]) return;
    const next = effectiveValue.map((item, itemIndex) => (itemIndex === index ? nextValue : item));
    update(next, { reason: 'edit', changed: [nextValue] });
  }
  function cancelTagEdit(index: number): void {
    if (editingIndex !== index) return;
    editingIndex = null;
    editingDraft = '';
  }
  function handleTagEditKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      commitTagEdit(index);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelTagEdit(index);
    }
  }
  function focusAndSelect(node: HTMLInputElement): void {
    queueMicrotask(() => {
      node.focus();
      node.select();
    });
  }

  function clearAll(): void {
    if (isInteractiveDisabled) return;
    const prev = [...effectiveValue];
    validationError = null;
    update([], { reason: 'clear', changed: prev });
  }

  function remove(index: number): void {
    if (isInteractiveDisabled) return;
    const removed = effectiveValue[index];
    update(
      effectiveValue.filter((_, itemIndex) => itemIndex !== index),
      { reason: 'remove', changed: removed !== undefined ? [removed] : [] },
    );
  }

  function handlePaste(event: ClipboardEvent): void {
    if (isInteractiveDisabled || splitOnPaste === false) return;
    const pasted = event.clipboardData?.getData('text') ?? '';
    if (!pasted) return;
    const combined = draft ? `${draft}${pasted}` : pasted;
    if (splitOnPaste instanceof RegExp) {
      const parts = combined.split(splitOnPaste).map((s) => s.trim()).filter(Boolean);
      if (parts.length > 1 || splitOnPaste.test(pasted)) {
        event.preventDefault();
        for (const p of parts) add(p);
      }
      return;
    }
    const activeSeps = Array.isArray(splitOnPaste)
      ? splitOnPaste
      : (tokenSeparators && tokenSeparators.length > 0 ? tokenSeparators : [separator, '\n', '\r', '\t', ';', '；', '，']);
    if (activeSeps.some((sep) => Boolean(sep) && pasted.includes(sep))) {
      event.preventDefault();
      let chunks = [combined];
      for (const sep of activeSeps) {
        if (!sep) continue;
        chunks = chunks.flatMap((c) => c.split(sep));
      }
      const cleanChunks = chunks.map((s) => s.trim()).filter(Boolean);
      if (cleanChunks.length > 0) {
        add(cleanChunks.join(separator || ','));
      }
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (isInteractiveDisabled || composing || event.isComposing || event.keyCode === 229) return;
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && effectiveValue.length > 1) {
      event.preventDefault();
      const fromIndex = focusedTagIndex ?? effectiveValue.length - 1;
      const delta = event.key === 'ArrowLeft' ? -1 : 1;
      const toIndex = Math.min(effectiveValue.length - 1, Math.max(0, fromIndex + delta));
      moveTag(fromIndex, toIndex);
      focusedTagIndex = toIndex;
      return;
    }
    const activeSeps = tokenSeparators && tokenSeparators.length > 0 ? tokenSeparators : [separator];
    if (event.key === 'Enter' || activeSeps.includes(event.key)) {
      event.preventDefault();
      add(draft);
    } else if (event.key === 'Backspace' && draft === '' && effectiveValue.length > 0) {
      event.preventDefault();
      remove(effectiveValue.length - 1);
    }
  }
</script>

<div class={cn('inline-flex w-full items-stretch', className)}>
{#if addBefore}
  <span class="inline-flex items-center rounded-s-[2px] border border-e-0 border-border bg-muted px-2 text-xs text-muted-foreground">
    {#if typeof addBefore === 'string'}{addBefore}{:else}{@render addBefore()}{/if}
  </span>
{/if}
<div
  use:observeContainerInlineWidth={(w) => { measuredContainerWidthPx = w; }}
  class={cn(
    'svadmin-tags-input group/tags flex flex-1 flex-wrap items-center gap-1 box-border rounded-[2px] border px-1.5 py-0.5 text-sm text-foreground transition-colors',
    size === 'mini' ? 'min-h-6 text-xs' : size === 'small' ? 'min-h-7 text-xs' : size === 'large' ? 'min-h-9 text-sm' : 'min-h-8 text-sm',
    variant === 'outlined'
      ? 'border-border bg-card focus-within:border-[var(--ring)]'
      : variant === 'borderless'
        ? 'border-transparent bg-transparent'
        : variant === 'underlined'
          ? 'rounded-none border-0 border-b border-border bg-transparent px-0 focus-within:border-b-[var(--ring)]'
          : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)] focus-within:border-[var(--ring)] focus-within:bg-card',
    isErrorState && (variant === 'outlined'
      ? 'border-destructive focus-within:border-destructive'
      : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card'),
    !isErrorState && status === 'warning' && (variant === 'outlined'
      ? 'border-warning focus-within:border-warning'
      : 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card'),
    disabled && 'cursor-not-allowed bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-transparent',
    slotMap.classes.root,
  )}
  style={slotMap.styles.root}
  data-slot="tags-input-root"
  data-responsive-tags={maxTagCount === 'responsive' ? 'true' : undefined}
  data-validating={validating ? 'true' : undefined}
  data-validation-error={validationError ?? undefined}
  data-invalid={isErrorState ? 'true' : undefined}
  data-status={status !== 'normal' ? status : isErrorState ? 'error' : undefined}
  data-size={size !== 'default' ? size : undefined}
  data-variant={variant}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readonly ? 'true' : undefined}
>
  {#if prefix}
    <span class="inline-flex items-center px-1 text-xs text-muted-foreground">
      {#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}
    </span>
  {/if}
  {#if name}
    {#each effectiveValue as tag (tag)}
      <input type="hidden" {name} value={tag} {disabled} />
    {/each}
  {/if}
  {#each displayedTags as tag, index (tag)}
    {#if renderTag}
      {@render renderTag({ value: tag, index, closable: !isInteractiveDisabled, onClose: () => remove(index) })}
    {:else}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <span
        class={cn(
          'svadmin-tags-input__tag inline-flex max-w-full items-center gap-1 rounded-[2px] border border-border bg-card ps-2 pe-1 text-xs font-normal text-foreground transition-colors group-focus-within/tags:bg-[var(--svadmin-fill-2)]',
          size === 'mini' ? 'h-[18px]' : size === 'small' ? 'h-5' : size === 'large' ? 'h-[26px]' : 'h-6',
          slotMap.classes.tag,
        )}
        style={slotMap.styles.tag}
        data-slot="tags-input-tag"
        data-editing={editingIndex === index ? 'true' : undefined}
        role={canReorder && !isInteractiveDisabled ? 'button' : undefined}
        tabindex={canReorder && !isInteractiveDisabled ? 0 : undefined}
        draggable={canReorder && !isInteractiveDisabled ? 'true' : undefined}
        ondragstart={() => { if (canReorder && !isInteractiveDisabled) dragFromIndex = index; }}
        ondragover={(e) => { if (canReorder && !isInteractiveDisabled) e.preventDefault(); }}
        ondrop={(e) => { if (canReorder && !isInteractiveDisabled) { e.preventDefault(); handleReorderDrop(index); } }}
        ondblclick={(e) => { e.stopPropagation(); startTagEdit(index, tag); }}
        onfocus={() => { focusedTagIndex = index; }}
        onkeydown={(e) => handleTagKeydown(e, index)}
      >
        {#if editableTags && editingIndex === index}
          <input
            class="svadmin-tags-input__tag-edit w-22 min-h-5 border-0 bg-transparent text-foreground outline-none font-inherit"
            data-slot="tags-input-tag-edit"
            aria-label={tag}
            value={editingDraft}
            oninput={(event) => { editingDraft = (event.currentTarget as HTMLInputElement).value; }}
            onkeydown={(event) => handleTagEditKeydown(event, index)}
            onblur={() => commitTagEdit(index)}
            use:focusAndSelect
          />
        {:else}
          <span class="wrap-anywhere" ondblclick={(e) => { e.stopPropagation(); startTagEdit(index, tag); }}>{tag}</span>
        {/if}
        <button
          type="button"
          class={cn(
            'inline-grid size-4 place-items-center rounded-[2px] border-0 bg-transparent p-0 text-muted-foreground hover:bg-[var(--svadmin-fill-3)] hover:text-foreground cursor-pointer disabled:cursor-not-allowed',
            slotMap.classes.tagRemove,
          )}
          style={slotMap.styles.tagRemove}
          data-slot="tags-input-tag-remove"
          aria-label={`${removeTagPrefix} ${tag}`}
          disabled={isInteractiveDisabled}
          onclick={() => remove(index)}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </span>
    {/if}
  {/each}
  {#if overflowCount > 0}
    <span
      class={cn(
        'svadmin-tags-input__tag svadmin-tags-input__tag--overflow inline-flex h-6 items-center rounded-[2px] border border-border bg-card px-1.5 text-xs font-normal text-muted-foreground group-focus-within/tags:bg-[var(--svadmin-fill-2)]',
        slotMap.classes.overflow,
      )}
      style={slotMap.styles.overflow}
      data-slot="tags-input-overflow"
      data-overflow-tags={overflowTags.join(',')}
      title={overflowTags.join(', ')}
    >
      <span>+{overflowCount}</span>
    </span>
  {/if}
  <input
    class={cn('min-w-24 flex-1 min-h-6 border-0 bg-transparent px-1 text-foreground outline-none placeholder:text-muted-foreground', slotMap.classes.input)}
    style={slotMap.styles.input}
    value={draft}
    placeholder={resolvedPlaceholder}
    disabled={disabled || (maxItems !== undefined && effectiveValue.length >= maxItems)}
    readonly={readonly}
    required={required && effectiveValue.length === 0}
    aria-label={ariaLabel}
    aria-invalid={isErrorState || undefined}
    aria-describedby={describedby}
    oninput={(event) => { draft = (event.currentTarget as HTMLInputElement).value; validationError = null; }}
    onpaste={handlePaste}
    onblur={() => { if (saveOnBlur && draft.trim()) add(draft); }}
    onkeydown={handleKeydown}
    oncompositionstart={() => { composing = true; }}
    oncompositionend={(event) => { composing = false; draft = (event.currentTarget as HTMLInputElement).value; }}
  />
  {#if allowClear && effectiveValue.length > 0 && !isInteractiveDisabled}
    <button
      type="button"
      class="svadmin-tags-input__clear hidden place-items-center border-0 bg-transparent p-0.5 text-muted-foreground hover:text-foreground group-hover/tags:inline-grid group-focus-within/tags:inline-grid cursor-pointer"
      aria-label={clearAllTagsLabel}
      onclick={clearAll}
    >
      <CircleX size={13} aria-hidden="true" />
    </button>
  {/if}
  {#if suffix}
    <span class="inline-flex items-center px-1 text-xs text-muted-foreground">
      {#if typeof suffix === 'string'}{suffix}{:else}{@render suffix()}{/if}
    </span>
  {/if}
</div>
{#if addAfter}
  <span class="inline-flex items-center rounded-e-[2px] border border-s-0 border-border bg-muted px-2 text-xs text-muted-foreground">
    {#if typeof addAfter === 'string'}{addAfter}{:else}{@render addAfter()}{/if}
  </span>
{/if}
</div>
