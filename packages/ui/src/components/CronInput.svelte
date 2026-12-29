<script module lang="ts">
  import { Cron } from 'croner';

  export interface CronPresetOption {
    readonly label: string;
    readonly expression: string;
  }

  export interface CronValidationResult {
    readonly valid: boolean;
    readonly summary: string;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CRON_PRESETS: readonly CronPresetOption[] = [
    { label: 'Every 5m', expression: '*/5 * * * *' },
    { label: 'Hourly', expression: '0 * * * *' },
    { label: 'Daily 02:00', expression: '0 2 * * *' },
    { label: 'Weekdays 09:00', expression: '0 9 * * 1-5' },
    { label: 'Monthly 1st', expression: '0 0 1 * *' },
  ];

  const POSIX_CRON_FIELD_RE = /^[A-Za-z0-9*,/-]+$/u;

  /**
   * 基于 `croner` 校验 5 段式 POSIX Cron 表达式语法（支持 `JAN-DEC` / `MON-SUN` 别名）并执行下一次真实日历触发探测，
   * 拦截 `0 0 31 2 *`（2 月 31 日）等语法看似合法但永远无法触发的无效日期。
   */
  export function validatePosixCron5(expressionRaw: string): CronValidationResult {
    const clean = expressionRaw.trim();
    if (!clean) {
      return { valid: false, summary: 'Empty schedule', error: 'Enter a 5-field POSIX cron expression' };
    }
    const parts = clean.split(/\s+/u);
    if (parts.length !== 5) {
      return {
        valid: false,
        summary: 'Invalid field count',
        error: `Expected 5 cron fields (min hour dom mon dow), received ${parts.length}`,
      };
    }
    for (const part of parts) {
      if (!part || !POSIX_CRON_FIELD_RE.test(part)) {
        return {
          valid: false,
          summary: 'Invalid cron token',
          error: `Unsupported POSIX cron character in token "${part ?? ''}"`,
        };
      }
    }
    try {
      const job = new Cron(clean, { paused: true });
      const next = job.nextRun();
      if (!next) {
        return {
          valid: false,
          summary: 'Impossible calendar date',
          error: `Cron schedule "${clean}" never matches any valid calendar date`,
        };
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid cron expression';
      return {
        valid: false,
        summary: 'Invalid cron expression',
        error: detail,
      };
    }
    return {
      valid: true,
      summary: `min(${parts[0]}) · hr(${parts[1]}) · dom(${parts[2]}) · mon(${parts[3]}) · dow(${parts[4]})`,
    };
  }

  export interface CronInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CronPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((expression: string, validation: CronValidationResult) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Clock } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('0 * * * *'),
    presets = DEFAULT_CRON_PRESETS,
    placeholder = '*/5 * * * *',
    disabled = false,
    readonly = false,
    required,
    ariaLabel = 'Cron schedule expression',
    class: className = '',
    onchange,
  }: CronInputProps = $props();

  const validation = $derived(validatePosixCron5(value ?? ''));

  function commitExpression(next: string): void {
    value = next;
    onchange?.(next, validatePosixCron5(next));
  }
</script>

<div
  data-svadmin-component="CronInput"
  data-slot="cron-input"
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
>
  <div class="flex flex-wrap items-center gap-2">
    <div
      class={cn(
        'svadmin-input-wrapper flex min-h-8 min-w-48 flex-1 items-center gap-2 rounded-sm border px-2.5',
        validation.valid
          ? 'border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] focus-within:border-ring focus-within:bg-card'
          : 'border-destructive bg-[var(--danger-light-1)]',
      )}
    >
      <Clock class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <input
        {...(id !== undefined ? { id } : {})}
        {...(name !== undefined ? { name } : {})}
        type="text"
        value={value ?? ''}
        {placeholder}
        {disabled}
        {readonly}
        {...(required !== undefined ? { required } : {})}
        aria-label={ariaLabel}
        aria-invalid={!validation.valid ? 'true' : undefined}
        data-testid="svadmin-cron-input-field"
        class="svadmin-input min-w-0 flex-1 border-0 bg-transparent px-0 py-1 font-mono text-xs text-foreground outline-none disabled:cursor-not-allowed"
        oninput={(e) => commitExpression(e.currentTarget.value)}
      />
      <span
        data-testid="svadmin-cron-validity-badge"
        class={cn(
          'rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-semibold',
          validation.valid ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive',
        )}
      >
        {validation.valid ? 'VALID' : 'INVALID'}
      </span>
    </div>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Cron schedule presets">
      {#each presets as preset (preset.expression)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-cron-preset-{preset.label}"
          class={cn(
            'cursor-pointer rounded-xs border-0 px-2 py-0.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed',
            value?.trim() === preset.expression
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitExpression(preset.expression)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-cron-summary"
    class={cn('m-0 font-mono text-[11px]', validation.valid ? 'text-muted-foreground' : 'text-destructive')}
  >
    {validation.valid ? validation.summary : validation.error}
  </p>
</div>
