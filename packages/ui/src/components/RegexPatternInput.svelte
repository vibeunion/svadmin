<script module lang="ts">
  export type RegexSafetyPosture =
    | 'safe-linear'
    | 'redos-nested-quantifier'
    | 'invalid-syntax';

  export interface RegexPatternPresetOption {
    readonly label: string;
    readonly pattern: string;
    readonly flags: string;
  }

  export interface RegexSafetyAnalysisResult {
    readonly valid: boolean;
    readonly safety: RegexSafetyPosture;
    readonly normalizedFlags?: string | undefined;
    readonly sampleMatches?: boolean | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_REGEX_PATTERN_PRESETS: readonly RegexPatternPresetOption[] = [
    {
      label: 'API Route',
      pattern: '^/v[1-9]/tenants/[a-z0-9-]+$',
      flags: '',
    },
    {
      label: 'ISO Date',
      pattern: '^\\d{4}-\\d{2}-\\d{2}$',
      flags: '',
    },
    {
      label: 'SemVer Core',
      pattern: '^v?\\d+\\.\\d+\\.\\d+$',
      flags: 'i',
    },
  ];

  const NESTED_QUANTIFIER_RE =
    /\((?:[^()\\]|\\.)*(?:[+*]|\{\d+,\d*\})(?:[^()\\]|\\.)*\)\s*(?:[+*?]|\{\d+,\d*\})/u;

  export function analyzeRegexPatternSafety(
    patternRaw: string,
    flagsRaw = '',
    sampleInput?: string,
  ): RegexSafetyAnalysisResult {
    if (!patternRaw) {
      return {
        valid: false,
        safety: 'invalid-syntax',
        error: 'Regular expression pattern is required.',
      };
    }
    if (patternRaw.length > 512) {
      return {
        valid: false,
        safety: 'invalid-syntax',
        error: 'Pattern exceeds 512-character enterprise gateway limit.',
      };
    }

    const dedupedFlags = [...new Set(flagsRaw.split(''))]
      .filter((ch) => 'gimsu'.includes(ch))
      .join('');
    if (dedupedFlags.length !== flagsRaw.length) {
      return {
        valid: false,
        safety: 'invalid-syntax',
        error: 'Unsupported or duplicate regex flags (allowed: g, i, m, s, u).',
      };
    }

    if (NESTED_QUANTIFIER_RE.test(patternRaw)) {
      return {
        valid: false,
        safety: 'redos-nested-quantifier',
        normalizedFlags: dedupedFlags,
        error: 'Nested quantifier group detected (catastrophic backtracking ReDoS risk).',
      };
    }

    try {
      const nonStatefulFlags = dedupedFlags.replaceAll('g', '');
      const compiled = new RegExp(patternRaw, nonStatefulFlags);
      const sampleMatches =
        sampleInput !== undefined ? compiled.test(sampleInput.slice(0, 256)) : undefined;
      return {
        valid: true,
        safety: 'safe-linear',
        normalizedFlags: dedupedFlags,
        ...(sampleMatches !== undefined ? { sampleMatches } : {}),
      };
    } catch {
      return {
        valid: false,
        safety: 'invalid-syntax',
        normalizedFlags: dedupedFlags,
        error: 'Malformed regular expression syntax.',
      };
    }
  }

  export interface RegexPatternInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    flags?: string | undefined;
    sampleText?: string | undefined;
    presets?: readonly RegexPatternPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((
      pattern: string,
      flags: string,
      analysis: RegexSafetyAnalysisResult,
    ) => void) | undefined;
  }
</script>

<script lang="ts">
  import { ShieldCheck } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('^/v[1-9]/tenants/[a-z0-9-]+$'),
    flags = $bindable(''),
    sampleText = $bindable('/v2/tenants/core-ledger'),
    presets = DEFAULT_REGEX_PATTERN_PRESETS,
    placeholder = '^/v[1-9]/resource/[a-z0-9-]+$',
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'ReDoS-guarded regular expression pattern',
    class: className = '',
    onchange,
  }: RegexPatternInputProps = $props();

  const analysis = $derived(analyzeRegexPatternSafety(value, flags, sampleText));

  function commitRegex(nextPattern: string, nextFlags: string = flags): void {
    if (disabled || readonly) return;
    value = nextPattern;
    flags = nextFlags;
    onchange?.(
      nextPattern,
      nextFlags,
      analyzeRegexPatternSafety(nextPattern, nextFlags, sampleText),
    );
  }

  function toggleFlag(ch: 'i' | 'm' | 'u'): void {
    const nextFlags = flags.includes(ch)
      ? flags.replaceAll(ch, '')
      : `${flags}${ch}`;
    commitRegex(value, nextFlags);
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="RegexPatternInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-safety={analysis.safety}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <ShieldCheck
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-regex-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitRegex((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <div
      class="inline-flex items-center rounded-[2px] border border-border bg-muted/40 p-0.5"
      role="group"
      aria-label="Regex flags"
    >
      {#each ['i', 'm', 'u'] as const as flg (flg)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-regex-flag-{flg}"
          class={cn(
            'h-6 cursor-pointer rounded-[2px] border-0 px-2 font-mono text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            flags.includes(flg)
              ? 'bg-primary text-primary-foreground'
              : 'bg-transparent text-muted-foreground hover:text-foreground',
          )}
          onclick={() => toggleFlag(flg)}
        >
          /{flg}
        </button>
      {/each}
    </div>

    <span
      data-testid="svadmin-regex-safety-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.safety === 'safe-linear'
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.safety === 'safe-linear'
        ? 'REDOS-SAFE'
        : analysis.safety === 'redos-nested-quantifier'
          ? 'REDOS BLOCKED'
          : 'SYNTAX ERROR'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-regex-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.pattern && flags === preset.flags
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitRegex(preset.pattern, preset.flags)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <div class="flex flex-wrap items-center gap-2">
    <input
      type="text"
      bind:value={sampleText}
      {disabled}
      aria-label="Regex test sample input"
      placeholder="Sample input to test pattern..."
      data-testid="svadmin-regex-sample-input"
      class="svadmin-input h-7 min-w-44 flex-1 rounded-[2px] px-2.5 font-mono text-xs text-foreground"
    />
    <p
      data-testid="svadmin-regex-summary"
      class={cn(
        'm-0 font-mono text-xs',
        analysis.valid ? 'text-muted-foreground' : 'text-destructive',
      )}
    >
      {#if analysis.valid}
        /{value}/{analysis.normalizedFlags} · Sample: {analysis.sampleMatches ? 'MATCH' : 'NO MATCH'}
      {:else}
        {analysis.error}
      {/if}
    </p>
  </div>
</div>
