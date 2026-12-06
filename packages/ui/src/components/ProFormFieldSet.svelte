<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useOptionalFormValuesContext } from './form-values-context.js';
  import { cn } from '../utils.js';

  interface Props {
    label?: string;
    type?: 'group' | 'space';
    direction?: 'horizontal' | 'vertical';
    size?: number | 'small' | 'middle' | 'large';
    wrap?: boolean;
    name?: string;
    value?: unknown;
    transform?: (value: unknown) => unknown;
    onchange?: (value: unknown) => void;
    class?: string;
    children?: Snippet<[unknown]>;
  }

  let {
    label,
    type = 'space',
    direction = 'horizontal',
    size = 'middle',
    wrap = true,
    name,
    value = $bindable(),
    transform,
    onchange,
    class: className = '',
    children,
  }: Props = $props();

  const formContext = useOptionalFormValuesContext();
  let lastTransformedKey = '';

  const resolvedValue = $derived(
    value !== undefined
      ? value
      : name && formContext
        ? formContext.values[name]
        : undefined,
  );

  function serializeKey(input: unknown): string {
    try {
      return JSON.stringify(input) ?? '';
    } catch {
      return String(input);
    }
  }

  $effect(() => {
    if (!name || !transform || !formContext) return;
    const current = formContext.values[name];
    if (current === undefined) return;
    const serialized = serializeKey(current);
    if (serialized === lastTransformedKey) return;
    const next = transform(current);
    const nextSerialized = serializeKey(next);
    lastTransformedKey = nextSerialized;
    if (next !== current && nextSerialized !== serialized) {
      formContext.setFieldValue?.(name, next);
      onchange?.(next);
    }
  });

  const gapClass = $derived(
    size === 'small' ? 'gap-2' : size === 'large' ? 'gap-5' : typeof size === 'number' ? '' : 'gap-3',
  );
</script>

<fieldset
  data-svadmin-component="ProFormFieldSet"
  data-fieldset-type={type}
  data-name={name}
  data-has-transform={transform ? 'true' : undefined}
  class={cn(
    'min-w-0 border-0 p-0 m-0',
    type === 'group' && 'rounded-md border border-border/70 p-4',
    className,
  )}
>
  {#if label}
    <legend class="mb-2 text-xs font-semibold text-foreground px-1">{label}</legend>
  {/if}
  <div
    class={cn(
      'flex',
      direction === 'vertical' ? 'flex-col' : 'flex-row items-start',
      wrap && 'flex-wrap',
      gapClass,
    )}
    style={typeof size === 'number' ? `gap:${size}px;` : undefined}
  >
    {#if children}
      {@render children(resolvedValue)}
    {/if}
  </div>
</fieldset>
