<script lang="ts">
  import { Input } from './ui/input/index.js';
  import type { ControlVariant } from './component-config.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { civilDateTimeToInstant, parseDateTimeInstant, formatCivilDateTime, type DateTimeValueMode, type DateTimeDisambiguation } from '@svadmin/core/date-time';
  import { untrack } from 'svelte';
  import { dateInputAllowed } from '../date-input-policy.js';
  import { parsePastedDateOrRangeText, stepDateTimeSpinbuttonSegment } from '../micro-ergonomics-guards.js';

  export type DateTimeInputMode = 'date' | 'time' | 'datetime';

  interface Props {
    value?: string | null | undefined;
    mode?: DateTimeInputMode | undefined;
    min?: string | undefined;
    max?: string | undefined;
    minInstant?: string | undefined;
    maxInstant?: string | undefined;
    step?: number | undefined;
    disabledDate?: ((date: string) => boolean) | undefined;
    id?: string | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    ariaLabel?: string | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    variant?: ControlVariant | undefined;
    class?: string | undefined;
    defaultValue?: string | null | undefined;
    onChange?: ((value: string | null) => void) | undefined;
    onchange?: ((value: string | null) => void) | undefined;
    timeZone?: string | undefined;
    valueMode?: DateTimeValueMode | undefined;
    disambiguation?: DateTimeDisambiguation | undefined;
  }

  let {
    value = $bindable(null),
    defaultValue,
    mode = 'date',
    min,
    max,
    minInstant,
    maxInstant,
    step,
    disabledDate,
    id,
    name,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    ariaLabel,
    size = 'default',
    status,
    variant,
    class: className = '',
    onChange,
    onchange,
    timeZone,
    valueMode = 'civil',
    disambiguation = 'reject',
  }: Props = $props();

  const inputType = $derived(mode === 'datetime' ? 'datetime-local' : mode);
  const i18n = useTranslation();
  function toDraft(next: string | null | undefined): string {
    if (!next) return '';
    if (mode !== 'datetime' || valueMode === 'civil') return next;
    const instant = parseDateTimeInstant(next);
    return instant !== undefined && timeZone ? formatCivilDateTime(instant, timeZone) ?? '' : '';
  }
  function toValue(next: string): string | null {
    if (next === '') return null;
    if (mode !== 'datetime' || valueMode === 'civil') return next;
    if (!timeZone) return null;
    // 已带偏移的绑定值已确定重复小时中的具体时间点，不重新猜测。
    if (value && next === toDraft(value) && parseDateTimeInstant(value) !== undefined) return value;
    const instant = civilDateTimeToInstant(next, timeZone, disambiguation);
    return instant === undefined ? null : new Date(instant).toISOString();
  }
  let draft = $state(untrack(() => toDraft(value ?? defaultValue ?? null)));
  let inputRef = $state<HTMLInputElement | null>(null);
  const instantMode = $derived(valueMode === 'instant');
  function instantAllowed(next: string | null): boolean {
    if (!instantMode || next === null) return true;
    const instant = parseDateTimeInstant(next);
    const lower = minInstant === undefined ? undefined : parseDateTimeInstant(minInstant);
    const upper = maxInstant === undefined ? undefined : parseDateTimeInstant(maxInstant);
    return instant !== undefined && (lower === undefined || instant >= lower) && (upper === undefined || instant <= upper);
  }
  const configurationInvalid = $derived(instantMode && (mode !== 'datetime'
    || !timeZone || formatCivilDateTime(0, timeZone) === undefined
    || minInstant !== undefined && parseDateTimeInstant(minInstant) === undefined
    || maxInstant !== undefined && parseDateTimeInstant(maxInstant) === undefined));
  const boundValueInvalid = $derived(instantMode && !!value && toDraft(value) === '');
  const policyInvalid = $derived(configurationInvalid || boundValueInvalid || draft !== '' && (
    !dateInputAllowed(draft, mode, min, max, disabledDate)
    || instantMode && (toValue(draft) === null || !instantAllowed(toValue(draft)))
  ));
  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === null && defaultValue !== undefined) {
        value = defaultValue;
      }
    }
    void mode;
    draft = toDraft(value);
  });
  $effect(() => {
    inputRef?.setCustomValidity(policyInvalid ? i18n.t('dateInput.unavailable') : '');
  });

  function handleInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled || configurationInvalid) return;
    draft = input.value;
    if (draft && !dateInputAllowed(draft, mode, min, max, disabledDate)) return;
    const next = toValue(input.value);
    if (input.value !== '' && next === null) return;
    if (!instantAllowed(next)) return;
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function commitCivilCandidate(candidate: string): void {
    if (disabled || configurationInvalid) return;
    const normalized = mode === 'date' ? candidate.slice(0, 10) : candidate;
    if (normalized && !dateInputAllowed(normalized, mode, min, max, disabledDate)) return;
    const next = toValue(normalized);
    if (normalized !== '' && next === null) return;
    if (!instantAllowed(next)) return;
    draft = normalized;
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function handlePaste(event: ClipboardEvent): void {
    if (disabled || configurationInvalid) return;
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const parsed = parsePastedDateOrRangeText(text);
    if (!parsed) return;
    event.preventDefault();
    commitCivilCandidate(parsed.kind === 'single' ? parsed.value : parsed.start);
  }

  function handleSegmentStepKeydown(event: KeyboardEvent): void {
    if (disabled || configurationInvalid || !event.altKey || !draft) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const seg = mode === 'time' ? 'minute' : event.shiftKey ? 'month' : 'day';
    const stepped = stepDateTimeSpinbuttonSegment(draft, seg, event.key === 'ArrowUp' ? 1 : -1);
    if (stepped) {
      event.preventDefault();
      commitCivilCandidate(stepped);
    }
  }
</script>

<div class={cn('w-full', className)} data-date-time-input={mode}>
  {#if instantMode && name}
    <input type="hidden" {name} value={value ?? ''} {disabled} />
  {/if}
  <Input
    {id}
    name={instantMode ? undefined : name}
    type={inputType}
    bind:ref={inputRef}
    value={draft}
    {min}
    {max}
    {step}
    {disabled}
    {required}
    {size}
    {status}
    variant={variant}
    aria-invalid={invalid || policyInvalid || undefined}
    aria-describedby={describedby}
    aria-label={ariaLabel}
    oninput={handleInput}
    onpaste={handlePaste}
    onkeydown={handleSegmentStepKeydown}
  />
</div>
