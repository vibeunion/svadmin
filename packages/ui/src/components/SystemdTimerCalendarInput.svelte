<script module lang="ts">
  export type SystemdTimerCalendarPosture =
    | 'jittered-persistent-calendar-hardened'
    | 'zero-jitter-or-nonpersistent-watch'
    | 'subminute-storm-or-tight-accuracy-risk'
    | 'invalid';

  export interface SystemdTimerCalendarPresetOption {
    readonly label: string;
    readonly spec: string;
  }

  export interface SystemdTimerCalendarParseResult {
    readonly valid: boolean;
    readonly posture: SystemdTimerCalendarPosture;
    readonly onCalendar: string;
    readonly randomizedDelaySec: number;
    readonly accuracySec: number;
    readonly persistent: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_SYSTEMD_TIMER_CALENDAR_PRESETS: readonly SystemdTimerCalendarPresetOption[] =
    [
      {
        label: 'Jittered Persistent Timer Hardened',
        spec: 'OnCalendar=*-*-* 02:15:00; RandomizedDelaySec=120s; AccuracySec=30s; Persistent=true',
      },
      {
        label: 'Zero Jitter Thundering-Herd Watch',
        spec: 'OnCalendar=hourly; RandomizedDelaySec=0s; AccuracySec=60s; Persistent=false',
      },
      {
        label: 'Sub-Minute Storm + 1ms Accuracy Risk',
        spec: 'OnCalendar=*-*-* *:*:00/5; RandomizedDelaySec=0s; AccuracySec=1ms; Persistent=false',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const SHORTHAND_CALENDARS = new Set([
    'minutely',
    'hourly',
    'daily',
    'monthly',
    'weekly',
    'yearly',
    'quarterly',
    'semiannually',
  ]);

  function parseDurationSec(raw: string): number | null {
    const m = /^([0-9]+(?:\.[0-9]+)?)(ms|s|m|min|h)?$/iu.exec(raw.trim());
    if (!m) return null;
    const val = Number(m[1]);
    const unit = (m[2] ?? 's').toLowerCase();
    if (!Number.isFinite(val) || val < 0) return null;
    if (unit === 'ms') return val / 1000;
    if (unit === 'm' || unit === 'min') return val * 60;
    if (unit === 'h') return val * 3600;
    return val;
  }

  export function parseSystemdTimerCalendarSpec(
    rawInput: string,
  ): SystemdTimerCalendarParseResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        onCalendar: '',
        randomizedDelaySec: 0,
        accuracySec: 0,
        persistent: false,
        error:
          'systemd [Timer] directives are required (OnCalendar, RandomizedDelaySec, AccuracySec, Persistent).',
      };
    }

    if (trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        onCalendar: '',
        randomizedDelaySec: 0,
        accuracySec: 0,
        persistent: false,
        error: 'systemd.timer specification exceeds 2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          onCalendar: '',
          randomizedDelaySec: 0,
          accuracySec: 0,
          persistent: false,
          error: `Unsafe prototype token "${bad}" rejected in systemd.timer spec.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const entry of trimmed
      .split(/[;\n]+/u)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('#'))) {
      const eq = entry.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          onCalendar: '',
          randomizedDelaySec: 0,
          accuracySec: 0,
          persistent: false,
          error: `Malformed systemd.timer directive "${entry}"; expected Key=Value.`,
        };
      }
      const key = entry.slice(0, eq).trim();
      const val = entry.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          onCalendar: '',
          randomizedDelaySec: 0,
          accuracySec: 0,
          persistent: false,
          error: `Invalid systemd.timer key or empty value in "${entry}".`,
        };
      }
      kv.set(key, val);
    }

    const onCalendar = kv.get('OnCalendar') ?? '';
    if (
      !onCalendar ||
      (!SHORTHAND_CALENDARS.has(onCalendar.toLowerCase()) &&
        !/^[A-Za-z0-9*.,:/~ -]{4,96}$/u.test(onCalendar))
    ) {
      return {
        valid: false,
        posture: 'invalid',
        onCalendar,
        randomizedDelaySec: 0,
        accuracySec: 0,
        persistent: false,
        error: 'Valid systemd.timer OnCalendar schedule expression is required.',
      };
    }

    const delaySec = parseDurationSec(kv.get('RandomizedDelaySec') ?? '0s');
    const accSec = parseDurationSec(kv.get('AccuracySec') ?? '60s');
    const persRaw = (kv.get('Persistent') ?? 'false').toLowerCase();
    if (
      delaySec === null ||
      accSec === null ||
      !/^(?:true|false|yes|no)$/u.test(persRaw)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        onCalendar,
        randomizedDelaySec: 0,
        accuracySec: 0,
        persistent: false,
        error:
          'Invalid RandomizedDelaySec / AccuracySec duration or Persistent boolean.',
      };
    }

    const persistent = persRaw === 'true' || persRaw === 'yes';
    const isSubMinute =
      /\*:\*:(?:\*|00\/[0-9]+)/u.test(onCalendar) ||
      onCalendar.toLowerCase() === 'minutely';

    if ((isSubMinute && delaySec < 5) || accSec < 1) {
      return {
        valid: true,
        posture: 'subminute-storm-or-tight-accuracy-risk',
        onCalendar,
        randomizedDelaySec: delaySec,
        accuracySec: accSec,
        persistent,
      };
    }

    if (delaySec < 15 || !persistent) {
      return {
        valid: true,
        posture: 'zero-jitter-or-nonpersistent-watch',
        onCalendar,
        randomizedDelaySec: delaySec,
        accuracySec: accSec,
        persistent,
      };
    }

    return {
      valid: true,
      posture: 'jittered-persistent-calendar-hardened',
      onCalendar,
      randomizedDelaySec: delaySec,
      accuracySec: accSec,
      persistent,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface SystemdTimerCalendarInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly SystemdTimerCalendarPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((spec: string, analysis: SystemdTimerCalendarParseResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'OnCalendar=*-*-* 02:15:00; RandomizedDelaySec=120s; AccuracySec=30s; Persistent=true',
    ),
    presets = DEFAULT_SYSTEMD_TIMER_CALENDAR_PRESETS,
    placeholder = 'OnCalendar=*-*-* 02:15:00; RandomizedDelaySec=120s; AccuracySec=30s; Persistent=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: SystemdTimerCalendarInputProps = $props();

  const analysis = $derived(parseSystemdTimerCalendarSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, parseSystemdTimerCalendarSpec(nextRaw));
  }

  function postureBadgeClass(p: SystemdTimerCalendarPosture): string {
    if (p === 'jittered-persistent-calendar-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'zero-jitter-or-nonpersistent-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: SystemdTimerCalendarPosture): string {
    if (p === 'jittered-persistent-calendar-hardened') {
      return 'TIMER JITTER+PERSIST';
    }
    if (p === 'zero-jitter-or-nonpersistent-watch') {
      return 'ZERO JITTER WATCH';
    }
    if (p === 'subminute-storm-or-tight-accuracy-risk') {
      return 'SUB-MINUTE STORM RISK';
    }
    return 'INVALID SYSTEMD TIMER';
  }
</script>

<div
  class={cn('svadmin-systemd-timer-calendar-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="SystemdTimerCalendarInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-systemdtimer-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-none transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-systemdtimer-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-systemdtimer-meta">
      {#if analysis.valid}
        {analysis.onCalendar} · jitter {analysis.randomizedDelaySec}s · acc {analysis.accuracySec}s · persist {String(analysis.persistent)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-systemdtimer-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.spec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
