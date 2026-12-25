<script module lang="ts">
  export type SemverReleaseChannel = 'stable' | 'prerelease';
  export type SemverBumpPart = 'major' | 'minor' | 'patch';

  export interface SemverValidationResult {
    readonly valid: boolean;
    readonly major?: number | undefined;
    readonly minor?: number | undefined;
    readonly patch?: number | undefined;
    readonly prerelease?: string | undefined;
    readonly buildMetadata?: string | undefined;
    readonly normalized?: string | undefined;
    readonly channel?: SemverReleaseChannel | undefined;
    readonly error?: string | undefined;
  }

  function isNumericIdentifier(segment: string): boolean {
    if (!segment) return false;
    for (let i = 0; i < segment.length; i += 1) {
      const c = segment.charCodeAt(i);
      if (c < 48 || c > 57) return false;
    }
    return true;
  }

  function isAsciiIdentSegment(segment: string, forbidLeadingZeroNumeric: boolean): boolean {
    if (!segment || segment.length > 64) return false;
    for (let i = 0; i < segment.length; i += 1) {
      const c = segment.charCodeAt(i);
      const ok =
        (c >= 48 && c <= 57) ||
        (c >= 65 && c <= 90) ||
        (c >= 97 && c <= 122) ||
        c === 45;
      if (!ok) return false;
    }
    if (
      forbidLeadingZeroNumeric &&
      segment.length > 1 &&
      segment.startsWith('0') &&
      isNumericIdentifier(segment)
    ) {
      return false;
    }
    return true;
  }

  export function parseSemverTag(raw: string): SemverValidationResult {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { valid: false, error: 'Semantic version is required (e.g. 1.4.0).' };
    }
    const clean = trimmed.startsWith('v') || trimmed.startsWith('V') ? trimmed.slice(1) : trimmed;
    const plusIdx = clean.indexOf('+');
    const buildMetadata = plusIdx >= 0 ? clean.slice(plusIdx + 1) : undefined;
    const withoutBuild = plusIdx >= 0 ? clean.slice(0, plusIdx) : clean;

    const dashIdx = withoutBuild.indexOf('-');
    const prerelease = dashIdx >= 0 ? withoutBuild.slice(dashIdx + 1) : undefined;
    const core = dashIdx >= 0 ? withoutBuild.slice(0, dashIdx) : withoutBuild;

    const coreParts = core.split('.');
    if (coreParts.length !== 3) {
      return { valid: false, error: 'Expected MAJOR.MINOR.PATCH semantic version.' };
    }
    const parsedNums: number[] = [];
    for (const seg of coreParts) {
      if (!isNumericIdentifier(seg) || (seg.length > 1 && seg.startsWith('0'))) {
        return { valid: false, error: 'Version numbers must be non-negative integers without leading zeros.' };
      }
      const val = Number(seg);
      if (!Number.isSafeInteger(val)) {
        return { valid: false, error: 'Version segment exceeds safe integer bounds.' };
      }
      parsedNums.push(val);
    }

    if (prerelease !== undefined) {
      const preSegs = prerelease.split('.');
      if (preSegs.some((s) => !isAsciiIdentSegment(s, true))) {
        return { valid: false, error: 'Invalid SemVer 2.0.0 prerelease identifier.' };
      }
    }

    if (buildMetadata !== undefined) {
      const buildSegs = buildMetadata.split('.');
      if (buildSegs.some((s) => !isAsciiIdentSegment(s, false))) {
        return { valid: false, error: 'Invalid SemVer 2.0.0 build metadata identifier.' };
      }
    }

    const major = parsedNums[0] ?? 0;
    const minor = parsedNums[1] ?? 0;
    const patch = parsedNums[2] ?? 0;
    const normalized = `${major}.${minor}.${patch}${prerelease ? `-${prerelease}` : ''}${buildMetadata ? `+${buildMetadata}` : ''}`;

    return {
      valid: true,
      major,
      minor,
      patch,
      ...(prerelease !== undefined ? { prerelease } : {}),
      ...(buildMetadata !== undefined ? { buildMetadata } : {}),
      normalized,
      channel: prerelease ? 'prerelease' : 'stable',
    };
  }

  export function bumpSemverTag(raw: string, part: SemverBumpPart): string {
    const hasPrefixV = raw.trim().startsWith('v');
    const parsed = parseSemverTag(raw);
    if (!parsed.valid) return hasPrefixV ? 'v1.0.0' : '1.0.0';
    const maj = parsed.major ?? 0;
    const min = parsed.minor ?? 0;
    const pat = parsed.patch ?? 0;
    const nextCore =
      part === 'major'
        ? `${maj + 1}.0.0`
        : part === 'minor'
          ? `${maj}.${min + 1}.0`
          : `${maj}.${min}.${pat + 1}`;
    return hasPrefixV ? `v${nextCore}` : nextCore;
  }

  export interface SemverInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    placeholder?: string | undefined;
    showBumpControls?: boolean | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((version: string, validation: SemverValidationResult) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Tag } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('1.0.0'),
    placeholder = '1.0.0 or v2.1.0-rc.1',
    showBumpControls = true,
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'Semantic version',
    class: className = '',
    onchange,
  }: SemverInputProps = $props();

  const validation = $derived(parseSemverTag(value));

  function updateVersion(next: string): void {
    if (disabled || readonly) return;
    value = next;
    onchange?.(next, parseSemverTag(next));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="SemverInput"
  data-valid={validation.valid ? 'true' : 'false'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-40 flex-1 items-center">
      <Tag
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
        aria-invalid={!validation.valid || undefined}
        data-testid="svadmin-semver-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) => updateVersion((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-semver-validity-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {validation.valid ? 'SEMVER 2.0' : 'INVALID'}
    </span>

    {#if validation.valid && validation.channel}
      <span
        data-testid="svadmin-semver-channel-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
          validation.channel === 'stable'
            ? 'bg-primary/12 text-primary'
            : 'bg-warning/15 text-warning',
        )}
      >
        {validation.channel}
      </span>
    {/if}

    {#if showBumpControls && !readonly}
      <div class="inline-flex items-center gap-1">
        {#each ['patch', 'minor', 'major'] as const as part (part)}
          <button
            type="button"
            {disabled}
            data-testid="svadmin-semver-bump-{part}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            onclick={() => updateVersion(bumpSemverTag(value, part))}
          >
            +{part}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {#if !validation.valid}
    <p class="m-0 font-mono text-xs text-destructive">{validation.error}</p>
  {/if}
</div>
