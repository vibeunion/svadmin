<script lang="ts">
  import { onDestroy } from 'svelte';
  import { autoUpdate, computePosition, flip, offset, shift, type VirtualElement } from '@floating-ui/dom';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { Badge } from './ui/badge/index.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { User, Hash, X } from '@lucide/svelte';
  import { hasComponentConfig, isRtlDirection, resolveSizeToken, useComponentConfig, useRenderEmpty, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText } from './component-messages.js';

  export interface MentionOption {
    id: string;
    label: string;
    type?: 'user' | 'tag' | 'entity';
    avatar?: string;
    subtitle?: string;
    disabled?: boolean;
  }

  interface Props {
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    triggers?: string[];
    prefix?: string | string[];
    prefixOptions?: Record<string, MentionOption[]>;
    users?: MentionOption[];
    tags?: MentionOption[];
    options?: MentionOption[];
    split?: string;
    rows?: number;
    autoSize?: boolean | { minRows?: number; maxRows?: number };
    disabled?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large' | 'sm' | 'md' | 'lg';
    variant?: ControlVariant;
    status?: 'normal' | 'error' | 'warning' | 'success';
    invalid?: boolean;
    'aria-invalid'?: boolean | 'true' | 'false';
    allowClear?: boolean;
    placement?: 'top' | 'bottom';
    validateSearch?: (text: string, prefix: string) => boolean;
    filterOption?: false | ((input: string, option: MentionOption) => boolean);
    loading?: boolean;
    notFoundContent?: string;
    debounceMs?: number;
    onSearch?:
      | ((query: string, prefix: string) => MentionOption[] | Promise<MentionOption[]>)
      | ((query: string, prefix: string) => Promise<void>)
      | ((query: string, prefix: string) => void)
      | undefined;
    onchange?: (value: string) => void;
    onChange?: (value: string) => void;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Mentions'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Mentions'>> | undefined;
    style?: string;
    class?: string;
  }

  let {
    value = $bindable(''),
    defaultValue,
    placeholder,
    triggers = ['@', '#'],
    prefix,
    prefixOptions,
    users = [],
    tags = [],
    options,
    split = ' ',
    rows = 3,
    autoSize = false,
    disabled: disabledProp,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    invalid = false,
    'aria-invalid': ariaInvalid,
    allowClear = false,
    placement,
    validateSearch,
    filterOption,
    loading: loadingProp = false,
    notFoundContent,
    debounceMs = 200,
    onSearch,
    onchange,
    onChange,
    classNames,
    styles,
    style,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const formCtx = useOptionalDeclarativeFormContext();
  const configActive = hasComponentConfig();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const resolvedVariant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant);
  const resolvedStatus = $derived<'normal' | 'error' | 'warning' | 'success'>(
    status !== 'normal' ? status : (invalid || ariaInvalid === true || ariaInvalid === 'true') ? 'error' : 'normal',
  );
  const activeLocale = $derived(configActive ? config.locale : i18n.locale);
  const effectiveZIndex = $derived(config.zIndex ?? 1050);
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'Mentions', props: { disabled, size: resolvedSize, variant: resolvedVariant, status: resolvedStatus }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  function resolveMentionLocaleText(key: string, en: string, zh: string): string {
    const override = config.localeMessages?.[key];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) return translated;
    return normalizedTarget.startsWith('zh') ? zh : en;
  }
  const resolvedPlaceholder = $derived(
    placeholder ?? resolveMentionLocaleText('mentions.placeholder', 'Type @ to mention team members, or # to link tags…', '输入 @ 提及成员，或输入 # 关联标签…'),
  );
  const resolvedNotFound = $derived(
    notFoundContent ?? resolveMentionLocaleText('mentions.notFound', 'No matching items', '无匹配项'),
  );
  const clearText = $derived(componentText(i18n, activeLocale, 'input.clear', config.localeMessages));
  const loadingText = $derived(componentText(i18n, activeLocale, 'common.loading', config.localeMessages));
  const selectTagText = $derived(resolveMentionLocaleText('mentions.selectTag', 'Select Tag', '选择标签'));
  const mentionMemberText = $derived(resolveMentionLocaleText('mentions.mentionMember', 'Mention Member', '提及成员'));
  const suggestionsAriaLabel = $derived(resolveMentionLocaleText('mentions.suggestions', 'Mention suggestions', '提及建议'));

  let initialMentionsSync = false;
  $effect.pre(() => {
    if (!initialMentionsSync) {
      initialMentionsSync = true;
      if (defaultValue && !value) {
        value = defaultValue;
      }
    }
  });

  const effectiveTriggers = $derived.by<string[]>(() => {
    if (prefix !== undefined) {
      return Array.isArray(prefix) ? prefix : [prefix];
    }
    return triggers;
  });
  const effectiveUsers = $derived(options ?? users);

  let rootEl = $state<HTMLElement | null>(null);
  let textareaEl: HTMLTextAreaElement | undefined = $state();
  let dropdownEl = $state<HTMLElement | null>(null);
  let showDropdown = $state(false);
  let activeTrigger = $state<string | null>(null);
  let searchQuery = $state('');
  let selectedIndex = $state(0);
  let triggerIndex = $state(-1);
  let asyncLoading = $state(false);
  let remoteOptions = $state<MentionOption[] | null>(null);
  let caretOffset = $state<{ top: number; left: number } | null>(null);
  let popupCoords = $state<{ top: number; left: number } | null>(null);
  let measuredAutoRows = $state<number | null>(null);
  let searchSeq = 0;
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  const uid = $props.id();
  const listboxId = `svadmin-mentions-listbox-${uid}`;
  const optionId = (idx: number) => `${uid}-mention-option-${idx}`;

  onDestroy(() => {
    if (searchTimer !== undefined) {
      clearTimeout(searchTimer);
      searchTimer = undefined;
    }
  });

  function measureCaretOffset(ta: HTMLTextAreaElement, cursorIndex: number): { top: number; left: number } | null {
    if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return null;
    const style = getComputedStyle(ta);
    const lineH = Number.parseFloat(style.lineHeight) || (Number.parseFloat(style.fontSize) || 12) * 1.4;
    const taWidth = ta.clientWidth || Number.parseFloat(style.width) || 0;
    if (!taWidth) return null;
    const mirror = document.createElement('div');
    mirror.style.position = 'absolute';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';
    mirror.style.boxSizing = style.boxSizing;
    mirror.style.width = `${taWidth}px`;
    mirror.style.font = style.font;
    mirror.style.fontSize = style.fontSize;
    mirror.style.fontFamily = style.fontFamily;
    mirror.style.lineHeight = style.lineHeight;
    mirror.style.padding = style.padding;
    mirror.style.border = style.border;
    const computedDir = style.direction?.trim().toLowerCase();
    const resolvedDir = isRtlDirection(ta, config.direction)
      ? 'rtl'
      : (computedDir === 'rtl' || computedDir === 'ltr' ? computedDir : 'ltr');
    mirror.style.direction = resolvedDir;
    mirror.dir = resolvedDir;
    mirror.textContent = ta.value.slice(0, cursorIndex);
    const marker = document.createElement('span');
    marker.textContent = '|';
    mirror.appendChild(marker);
    document.body.appendChild(mirror);
    const top = Math.max(lineH, marker.offsetTop + lineH - ta.scrollTop);
    const left = Math.max(0, Math.min(taWidth - 40, marker.offsetLeft - ta.scrollLeft));
    mirror.remove();
    return { top, left };
  }

  const isLoading = $derived(loadingProp || asyncLoading);
  const computedRows = $derived.by(() => {
    if (!autoSize) return rows;
    const minRows = typeof autoSize === 'object' && autoSize.minRows ? autoSize.minRows : 2;
    const maxRows = typeof autoSize === 'object' && autoSize.maxRows ? autoSize.maxRows : 8;
    if (measuredAutoRows !== null) return Math.min(maxRows, Math.max(minRows, measuredAutoRows));
    const lines = Math.max(1, value.split('\n').length);
    return Math.min(maxRows, Math.max(minRows, lines));
  });

  $effect(() => {
    void value;
    const ta = textareaEl;
    if (!autoSize || !ta || typeof getComputedStyle === 'undefined') {
      measuredAutoRows = null;
      return;
    }
    const minRows = typeof autoSize === 'object' && autoSize.minRows ? autoSize.minRows : 2;
    const maxRows = typeof autoSize === 'object' && autoSize.maxRows ? autoSize.maxRows : 8;
    const style = getComputedStyle(ta);
    const lineH = Number.parseFloat(style.lineHeight) || (Number.parseFloat(style.fontSize) || 12) * 1.4;
    const padY = (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0);
    const prevHeight = ta.style.height;
    ta.style.height = 'auto';
    const scrollH = ta.scrollHeight;
    ta.style.height = prevHeight;
    if (scrollH > 0) {
      const wrappedLines = Math.max(1, Math.ceil(Math.max(0, scrollH - padY) / lineH));
      measuredAutoRows = Math.min(maxRows, Math.max(minRows, wrappedLines));
    } else {
      measuredAutoRows = null;
    }
  });

  $effect(() => {
    const ta = textareaEl;
    const floating = dropdownEl;
    const off = caretOffset;
    if (!showDropdown || !ta || !floating || typeof window === 'undefined') {
      popupCoords = null;
      return;
    }
    let active = true;
    const virtualAnchor: VirtualElement = {
      getBoundingClientRect: () => {
        const taRect = ta.getBoundingClientRect();
        const top = off ? taRect.top + off.top : taRect.bottom;
        const left = off ? taRect.left + off.left : taRect.left;
        return {
          x: left,
          y: top,
          top,
          bottom: top,
          left,
          right: left,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        };
      },
      contextElement: ta,
    };
    const update = async () => {
      const isRtl = isRtlDirection(ta, config.direction);
      const res = await computePosition(virtualAnchor, floating, {
        placement: placement === 'top' ? (isRtl ? 'top-end' : 'top-start') : (isRtl ? 'bottom-end' : 'bottom-start'),
        strategy: 'fixed',
        middleware: [offset(4), flip({ padding: 8 }), shift({ padding: 8 })],
      });
      if (!active || !showDropdown) return;
      popupCoords = { top: res.y, left: res.x };
    };
    const stop = autoUpdate(virtualAnchor, floating, () => { void update(); });
    return () => { active = false; stop(); };
  });

  $effect(() => {
    if (!showDropdown || typeof document === 'undefined') return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootEl?.contains(target) || dropdownEl?.contains(target)) return;
      showDropdown = false;
      activeTrigger = null;
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  });

  function handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && (rootEl?.contains(next) || dropdownEl?.contains(next))) return;
    showDropdown = false;
    activeTrigger = null;
  }

  const activeOptions = $derived<MentionOption[]>(
    (() => {
      if (remoteOptions !== null) return remoteOptions;
      const list = (activeTrigger && prefixOptions?.[activeTrigger]
        ? prefixOptions[activeTrigger]
        : (activeTrigger === '#' ? tags : effectiveUsers)) ?? [];
      if (filterOption === false) return list;
      if (typeof filterOption === 'function') {
        return list.filter((item) => filterOption(searchQuery, item));
      }
      if (!searchQuery.trim()) return list;
      return list.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.toLowerCase().trim())
      );
    })()
  );

  function triggerRemoteSearch(query: string, trig: string) {
    if (!onSearch) return;
    if (searchTimer !== undefined) clearTimeout(searchTimer);
    const seq = ++searchSeq;
    asyncLoading = true;
    const run = async () => {
      try {
        const result = await onSearch(query, trig);
        if (seq === searchSeq && Array.isArray(result)) {
          remoteOptions = result;
        }
      } finally {
        if (seq === searchSeq) asyncLoading = false;
      }
    };
    if (debounceMs <= 0) {
      void run();
    } else {
      searchTimer = setTimeout(() => { void run(); }, debounceMs);
    }
  }

  function handleInput(e: Event) {
    const target = e.currentTarget as HTMLTextAreaElement;
    value = target.value;
    onchange?.(value);
    onChange?.(value);

    const cursorPos = target.selectionStart ?? 0;
    const textBeforeCursor = value.slice(0, cursorPos);

    let matchTrigger: string | null = null;
    let matchIdx = -1;
    let nextQuery = '';

    for (const trig of effectiveTriggers) {
      const idx = textBeforeCursor.lastIndexOf(trig);
      if (idx !== -1 && (idx === 0 || /\s/.test(textBeforeCursor.charAt(idx - 1)))) {
        const query = textBeforeCursor.slice(idx + trig.length);
        const searchAllowed = validateSearch ? validateSearch(query, trig) : !/\s/.test(query);
        if (searchAllowed) {
          matchTrigger = trig;
          matchIdx = idx;
          nextQuery = query;
          searchQuery = query;
          break;
        }
      }
    }

    if (matchTrigger !== null) {
      activeTrigger = matchTrigger;
      triggerIndex = matchIdx;
      showDropdown = true;
      remoteOptions = null;
      const firstEnabled = activeOptions.findIndex((item) => !item.disabled);
      selectedIndex = firstEnabled >= 0 ? firstEnabled : 0;
      caretOffset = measureCaretOffset(target, cursorPos);
      triggerRemoteSearch(nextQuery, matchTrigger);
    } else {
      showDropdown = false;
      activeTrigger = null;
      remoteOptions = null;
      caretOffset = null;
    }
  }

  function insertMention(opt: MentionOption) {
    if (opt.disabled || !textareaEl || triggerIndex === -1 || !activeTrigger) return;
    const before = value.slice(0, triggerIndex);
    const after = value.slice(textareaEl.selectionStart ?? triggerIndex);
    const mentionToken = `${activeTrigger}${opt.label}${split}`;
    value = `${before}${mentionToken}${after}`;
    onchange?.(value);
    onChange?.(value);
    showDropdown = false;
    activeTrigger = null;

    setTimeout(() => {
      if (textareaEl) {
        const newPos = before.length + mentionToken.length;
        textareaEl.focus();
        textareaEl.setSelectionRange(newPos, newPos);
      }
    }, 0);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!showDropdown || activeOptions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      for (let step = 1; step <= activeOptions.length; step++) {
        const candidate = (selectedIndex + step) % activeOptions.length;
        if (!activeOptions[candidate]?.disabled) {
          selectedIndex = candidate;
          break;
        }
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      for (let step = 1; step <= activeOptions.length; step++) {
        const candidate = (selectedIndex - step + activeOptions.length) % activeOptions.length;
        if (!activeOptions[candidate]?.disabled) {
          selectedIndex = candidate;
          break;
        }
      }
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const selectedOption = activeOptions[selectedIndex];
      if (selectedOption && !selectedOption.disabled) {
        insertMention(selectedOption);
      }
    } else if (e.key === 'Escape') {
      showDropdown = false;
      activeTrigger = null;
    }
  }
</script>

<div
  bind:this={rootEl}
  role="combobox"
  aria-expanded={showDropdown}
  aria-haspopup="listbox"
  aria-controls={showDropdown ? listboxId : undefined}
  aria-label={suggestionsAriaLabel}
  class={cn('relative w-full text-xs', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-svadmin-component="MentionsInput"
  data-size={resolvedSize}
  data-variant={resolvedVariant}
  data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
  data-disabled={disabled ? 'true' : undefined}
  onfocusout={handleFocusOut}
>
  <textarea
    bind:this={textareaEl}
    {value}
    placeholder={resolvedPlaceholder}
    rows={computedRows}
    {disabled}
    aria-autocomplete="list"
    aria-controls={showDropdown ? listboxId : undefined}
    aria-activedescendant={showDropdown && activeOptions[selectedIndex] ? optionId(selectedIndex) : undefined}
    aria-invalid={resolvedStatus === 'error' ? 'true' : undefined}
    data-size={resolvedSize}
    data-variant={resolvedVariant}
    data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
    class={cn(
      'w-full rounded-[2px] border text-foreground placeholder:text-muted-foreground focus-visible:outline-none resize-y transition-colors disabled:cursor-not-allowed disabled:opacity-100 disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)] disabled:border-transparent',
      resolvedSize === 'mini'
        ? 'px-2 py-1 text-xs'
        : resolvedSize === 'small'
          ? 'px-2.5 py-1.5 text-xs'
          : resolvedSize === 'large'
            ? 'px-3.5 py-2.5 text-sm'
            : 'p-2.5 text-sm',
      resolvedVariant === 'outlined'
        ? cn(
            'bg-card focus-visible:border-[var(--ring)]',
            resolvedStatus === 'error' ? 'border-destructive focus-visible:border-destructive' : resolvedStatus === 'warning' ? 'border-warning focus-visible:border-warning' : resolvedStatus === 'success' ? 'border-success focus-visible:border-success' : 'border-input',
          )
        : resolvedVariant === 'borderless'
          ? 'border-transparent bg-transparent'
          : resolvedVariant === 'underlined'
            ? cn(
                'rounded-none border-0 border-b bg-transparent px-0 focus-visible:border-b-[var(--ring)]',
                resolvedStatus === 'error' ? 'border-b-destructive' : resolvedStatus === 'warning' ? 'border-b-warning' : 'border-b-input',
              )
            : resolvedStatus === 'error'
              ? cn(showDropdown ? 'border-destructive bg-card' : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)]', 'focus-visible:border-destructive focus-visible:bg-card')
              : resolvedStatus === 'warning'
                ? cn(showDropdown ? 'border-warning bg-card' : 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)]', 'focus-visible:border-warning focus-visible:bg-card')
                : cn(showDropdown ? 'border-[var(--ring)] bg-card' : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)]', 'focus-visible:border-[var(--ring)] focus-visible:bg-card'),
      allowClear && 'pe-7',
      slotMap.classes.textarea,
    )}
    style={slotMap.styles.textarea}
    oninput={handleInput}
    onkeydown={handleKeyDown}
    onblur={() => {
      if (!dropdownEl?.contains(document.activeElement)) {
        // defer check in case option button received focus via mousedown/click
        queueMicrotask(() => {
          if (!rootEl?.contains(document.activeElement) && !dropdownEl?.contains(document.activeElement)) {
            showDropdown = false;
            activeTrigger = null;
          }
        });
      }
    }}
  ></textarea>

  {#if allowClear && !disabled && value.length > 0}
    <button
      type="button"
      data-svadmin-mentions-clear
      aria-label={clearText}
      class="absolute end-2 top-2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      onmousedown={(event) => event.preventDefault()}
      onclick={() => {
        value = '';
        onchange?.('');
        onChange?.('');
        showDropdown = false;
        activeTrigger = null;
        remoteOptions = null;
        caretOffset = null;
        textareaEl?.focus();
      }}
    >
      <X class="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  {/if}

  {#if showDropdown && (activeOptions.length > 0 || isLoading || resolvedNotFound)}
    <PopupPortal kind="popover" anchor={rootEl} {...(!configActive && rootEl ? { to: rootEl } : {})}>
      <div
        bind:this={dropdownEl}
        id={listboxId}
        role="listbox"
        dir={isRtlDirection(rootEl, config.direction) ? 'rtl' : undefined}
        aria-label={suggestionsAriaLabel}
        data-svadmin-mentions-dropdown
        style={popupCoords
          ? `position:fixed;left:${popupCoords.left}px;top:${popupCoords.top}px;z-index:${effectiveZIndex};`
          : caretOffset
            ? `left:${caretOffset.left}px;top:${caretOffset.top}px;z-index:${effectiveZIndex};`
            : `z-index:${effectiveZIndex};`}
        class={cn(
          'fixed z-50 min-w-48 max-h-60 overflow-y-auto rounded-[4px] border border-border bg-popover text-popover-foreground shadow-md py-1 px-0 animate-in fade-in-0 zoom-in-95',
          !popupCoords && !caretOffset && (placement === 'top' ? 'absolute start-0 bottom-full mb-1' : 'absolute start-0 top-full mt-1'),
          slotMap.classes.dropdown,
        )}
      >
        <div class="px-3 py-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {activeTrigger === '#' ? selectTagText : mentionMemberText}
        </div>
        {#if isLoading}
          <div class="px-3 py-2 text-xs text-muted-foreground" data-svadmin-mentions-loading role="status">
            {loadingText}
          </div>
        {:else if activeOptions.length === 0}
          {#if renderEmpty && notFoundContent === undefined}
            <div class="px-3 py-2 text-xs text-muted-foreground" data-svadmin-mentions-empty>{@render renderEmpty()}</div>
          {:else}
            <div class="px-3 py-2 text-xs text-muted-foreground" data-svadmin-mentions-empty>
              {resolvedNotFound}
            </div>
          {/if}
        {:else}
          {#each activeOptions as opt, idx (opt.id)}
            <button
              type="button"
              id={optionId(idx)}
              role="option"
              disabled={Boolean(opt.disabled)}
              aria-selected={idx === selectedIndex}
              aria-disabled={opt.disabled ? 'true' : undefined}
              class={cn(
                'flex h-9 w-full items-center justify-between gap-2 rounded-none border-0 px-3 text-start text-sm transition-colors',
                opt.disabled
                  ? 'cursor-not-allowed bg-transparent text-[var(--svadmin-text-4)] opacity-100'
                  : idx === selectedIndex
                    ? 'cursor-pointer bg-[var(--svadmin-fill-2)] font-medium text-foreground'
                    : 'cursor-pointer bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2)]',
                slotMap.classes.option,
              )}
              style={slotMap.styles.option}
              onmousedown={(event) => event.preventDefault()}
              onclick={() => insertMention(opt)}
            >
              <div class="flex items-center gap-2 truncate">
                {#if activeTrigger === '#'}
                  <Hash class="h-3.5 w-3.5 text-primary shrink-0" />
                {:else}
                  <User class="h-3.5 w-3.5 text-primary shrink-0" />
                {/if}
                <span class="truncate">{opt.label}</span>
              </div>

              {#if opt.subtitle}
                <Badge variant="secondary" class="text-xs px-1 py-0">{opt.subtitle}</Badge>
              {/if}
            </button>
          {/each}
        {/if}
      </div>
    </PopupPortal>
  {/if}
</div>
