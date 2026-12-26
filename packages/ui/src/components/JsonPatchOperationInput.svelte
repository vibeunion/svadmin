<script module lang="ts">
  export type JsonPatchOperationPosture =
    | 'tested-atomic-pointer-hardened'
    | 'unguarded-mutation-without-test-watch'
    | 'root-wipe-or-wildcard-pointer-risk'
    | 'invalid';

  export interface JsonPatchOperationPresetOption {
    readonly label: string;
    readonly patch: string;
  }

  export interface JsonPatchOperationInspectResult {
    readonly valid: boolean;
    readonly posture: JsonPatchOperationPosture;
    readonly opCount: number;
    readonly hasTestPrecondition: boolean;
    readonly hasRootMutation: boolean;
    readonly operations: readonly string[];
    readonly error?: string | undefined;
  }

  export const DEFAULT_JSON_PATCH_OPERATION_PRESETS: readonly JsonPatchOperationPresetOption[] =
    [
      {
        label: 'Guarded Test + Replace Atomic Patch',
        patch:
          '[{"op":"test","path":"/metadata/resourceVersion","value":"42"},{"op":"replace","path":"/spec/replicas","value":4}]',
      },
      {
        label: 'Unguarded Replace Without Test Watch',
        patch: '[{"op":"replace","path":"/spec/replicas","value":6}]',
      },
      {
        label: 'Root Document Wipe Risk',
        patch: '[{"op":"remove","path":""}]',
      },
    ];

  const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);
  const VALID_OPS = new Set(['add', 'remove', 'replace', 'move', 'copy', 'test']);

  function isValidJsonPointer(ptr: string): { ok: boolean; unsafeProto: boolean } {
    if (ptr === '') return { ok: true, unsafeProto: false };
    if (!ptr.startsWith('/')) return { ok: false, unsafeProto: false };
    if (/~(?![01])/u.test(ptr)) return { ok: false, unsafeProto: false };
    const segments = ptr.slice(1).split('/');
    for (const seg of segments) {
      const unescaped = seg.replaceAll('~1', '/').replaceAll('~0', '~');
      if (FORBIDDEN_SEGMENTS.has(unescaped)) {
        return { ok: false, unsafeProto: true };
      }
    }
    return { ok: true, unsafeProto: false };
  }

  export function inspectJsonPatchOperationSpec(
    rawInput: string,
  ): JsonPatchOperationInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        opCount: 0,
        hasTestPrecondition: false,
        hasRootMutation: false,
        operations: [],
        error:
          'RFC 6902 JSON Patch array is required (e.g. [{"op":"test","path":"/rev","value":1},{"op":"replace","path":"/count","value":2}]).',
      };
    }

    if (trimmed.length > 4096) {
      return {
        valid: false,
        posture: 'invalid',
        opCount: 0,
        hasTestPrecondition: false,
        hasRootMutation: false,
        operations: [],
        error: 'JSON Patch payload exceeds 4,096-character limit.',
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        valid: false,
        posture: 'invalid',
        opCount: 0,
        hasTestPrecondition: false,
        hasRootMutation: false,
        operations: [],
        error: 'Malformed JSON syntax in RFC 6902 patch document.',
      };
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        opCount: 0,
        hasTestPrecondition: false,
        hasRootMutation: false,
        operations: [],
        error: 'RFC 6902 JSON Patch must be a non-empty JSON array of operations.',
      };
    }

    let hasTestPrecondition = false;
    let hasRootMutation = false;
    let hasWildcardSegment = false;
    const operations: string[] = [];

    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return {
          valid: false,
          posture: 'invalid',
          opCount: 0,
          hasTestPrecondition: false,
          hasRootMutation: false,
          operations: [],
          error: 'Each JSON Patch entry must be a plain operation object.',
        };
      }
      const rec = item as Record<string, unknown>;
      for (const bad of FORBIDDEN_SEGMENTS) {
        if (Object.prototype.hasOwnProperty.call(rec, bad)) {
          return {
            valid: false,
            posture: 'invalid',
            opCount: 0,
            hasTestPrecondition: false,
            hasRootMutation: false,
            operations: [],
            error: `Unsafe prototype key "${bad}" rejected in JSON Patch entry.`,
          };
        }
      }
      const op = typeof rec['op'] === 'string' ? rec['op'] : '';
      const path = typeof rec['path'] === 'string' ? rec['path'] : null;
      if (!VALID_OPS.has(op) || path === null) {
        return {
          valid: false,
          posture: 'invalid',
          opCount: 0,
          hasTestPrecondition: false,
          hasRootMutation: false,
          operations: [],
          error: `Invalid RFC 6902 operation "${op}" or missing "path" string.`,
        };
      }
      const ptrCheck = isValidJsonPointer(path);
      if (!ptrCheck.ok) {
        return {
          valid: false,
          posture: 'invalid',
          opCount: 0,
          hasTestPrecondition: false,
          hasRootMutation: false,
          operations: [],
          error: ptrCheck.unsafeProto
            ? `Unsafe prototype pointer segment in "${path}" rejected.`
            : `Malformed RFC 6901 JSON Pointer "${path}".`,
        };
      }
      if (
        (op === 'add' || op === 'replace' || op === 'test') &&
        !Object.prototype.hasOwnProperty.call(rec, 'value')
      ) {
        return {
          valid: false,
          posture: 'invalid',
          opCount: 0,
          hasTestPrecondition: false,
          hasRootMutation: false,
          operations: [],
          error: `RFC 6902 "${op}" operation requires an explicit "value" member.`,
        };
      }
      if (op === 'move' || op === 'copy') {
        const fromPath = typeof rec['from'] === 'string' ? rec['from'] : null;
        if (fromPath === null || !isValidJsonPointer(fromPath).ok) {
          return {
            valid: false,
            posture: 'invalid',
            opCount: 0,
            hasTestPrecondition: false,
            hasRootMutation: false,
            operations: [],
            error: `RFC 6902 "${op}" operation requires a valid RFC 6901 "from" pointer.`,
          };
        }
      }
      if (op === 'test') hasTestPrecondition = true;
      if (op !== 'test' && path === '') hasRootMutation = true;
      if (path.split('/').includes('*')) hasWildcardSegment = true;
      operations.push(op);
    }

    if (hasRootMutation || hasWildcardSegment) {
      return {
        valid: true,
        posture: 'root-wipe-or-wildcard-pointer-risk',
        opCount: operations.length,
        hasTestPrecondition,
        hasRootMutation,
        operations,
      };
    }

    if (!hasTestPrecondition) {
      return {
        valid: true,
        posture: 'unguarded-mutation-without-test-watch',
        opCount: operations.length,
        hasTestPrecondition,
        hasRootMutation,
        operations,
      };
    }

    return {
      valid: true,
      posture: 'tested-atomic-pointer-hardened',
      opCount: operations.length,
      hasTestPrecondition,
      hasRootMutation,
      operations,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface JsonPatchOperationInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly JsonPatchOperationPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((patch: string, analysis: JsonPatchOperationInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      '[{"op":"test","path":"/metadata/resourceVersion","value":"42"},{"op":"replace","path":"/spec/replicas","value":4}]',
    ),
    presets = DEFAULT_JSON_PATCH_OPERATION_PRESETS,
    placeholder = '[{"op":"test","path":"/rev","value":"1"},{"op":"replace","path":"/status","value":"ready"}]',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: JsonPatchOperationInputProps = $props();

  const analysis = $derived(inspectJsonPatchOperationSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectJsonPatchOperationSpec(nextRaw));
  }

  function postureBadgeClass(p: JsonPatchOperationPosture): string {
    if (p === 'tested-atomic-pointer-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'unguarded-mutation-without-test-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: JsonPatchOperationPosture): string {
    if (p === 'tested-atomic-pointer-hardened') return 'RFC 6902 TEST+ATOMIC';
    if (p === 'unguarded-mutation-without-test-watch') {
      return 'NO TEST PRECONDITION';
    }
    if (p === 'root-wipe-or-wildcard-pointer-risk') return 'ROOT WIPE RISK';
    return 'INVALID JSON PATCH';
  }
</script>

<div
  class={cn('svadmin-json-patch-operation-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="JsonPatchOperationInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-jsonpatch-input-field"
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
      data-testid="svadmin-jsonpatch-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-jsonpatch-meta">
      {#if analysis.valid}
        ops {analysis.opCount} [{analysis.operations.join(', ')}] · testGuard {String(analysis.hasTestPrecondition)} · rootWipe {String(analysis.hasRootMutation)}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-jsonpatch-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.patch)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
