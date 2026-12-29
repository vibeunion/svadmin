<script lang="ts">
  import { cn } from '../utils.js';

  export interface CustomizableSelectOption {
    readonly value: string;
    readonly label: string;
    readonly badge?: string | undefined;
    readonly description?: string | undefined;
    readonly dotColor?: string | undefined;
    readonly disabled?: boolean | undefined;
  }

  export interface NativeCustomizableSelectProps {
    options: readonly CustomizableSelectOption[];
    value?: string | undefined;
    name?: string | undefined;
    id?: string | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    options,
    value = $bindable(''),
    name,
    id,
    placeholder,
    disabled = false,
    required = false,
    ariaLabel,
    class: className,
    onchange,
  }: NativeCustomizableSelectProps = $props();

  const selectedOption = $derived(options.find((item) => item.value === value));
  // W3C `<selectedcontent>` clones `<option>` DOM once on selection; re-key when active option fields mutate dynamically.
  const selectedSyncKey = $derived(
    `${selectedOption?.value ?? ''}::${selectedOption?.label ?? ''}::${selectedOption?.badge ?? ''}::${selectedOption?.dotColor ?? ''}::${selectedOption?.description ?? ''}`,
  );
</script>

<select
  {id}
  {name}
  {disabled}
  {required}
  aria-label={ariaLabel}
  bind:value
  class={cn(
    'svadmin-base-select supports-[appearance:base-select]:[appearance:base-select] supports-[appearance:base-select]:[&::picker(select)]:[appearance:base-select] [&::picker(select)]:mt-1 [&::picker(select)]:rounded-[var(--radius,0.5rem)] [&::picker(select)]:border [&::picker(select)]:border-border [&::picker(select)]:bg-popover [&::picker(select)]:p-1 [&::picker(select)]:text-popover-foreground [&::picker(select)]:shadow-[var(--svadmin-shadow-popup,var(--shadow-overlay))] [&::picker(select)]:opacity-100 [&::picker(select)]:translate-y-0 [&::picker(select)]:[transition:opacity_var(--svadmin-motion-fast)_var(--svadmin-motion-easing),transform_var(--svadmin-motion-fast)_var(--svadmin-motion-easing),display_var(--svadmin-motion-fast)_allow-discrete,overlay_var(--svadmin-motion-fast)_allow-discrete] starting:[&::picker(select)]:opacity-0 starting:[&::picker(select)]:-translate-y-1 inline-flex min-h-[var(--svadmin-control-height,2.25rem)] min-w-44 cursor-pointer items-center rounded-[var(--radius,0.375rem)] border border-[var(--input,var(--border))] bg-background px-3 py-1.5 text-sm leading-5 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55',
    className,
  )}
  data-slot="native-customizable-select"
  data-selected-badge={selectedOption?.badge}
  onchange={(ev) => {
    const next = (ev.currentTarget as HTMLSelectElement).value;
    value = next;
    onchange?.(next);
  }}
>
  <button type="button" class="svadmin-base-select__trigger inline-flex w-full items-center gap-2">
    {#key selectedSyncKey}
      <selectedcontent class="svadmin-base-select__selected inline-flex w-full items-center gap-2"></selectedcontent>
    {/key}
  </button>

  {#if placeholder !== undefined}
    <option value="" disabled={required}>
      {placeholder}
    </option>
  {/if}

  {#each options as opt (opt.value)}
    <option
      value={opt.value}
      disabled={opt.disabled}
      class="svadmin-base-select__option flex items-center gap-2 rounded-[calc(var(--radius,0.375rem)-2px)] px-2 py-1.5 hover:bg-muted"
    >
      {#if opt.dotColor}
        <span
          class="svadmin-base-select__dot inline-block size-2 shrink-0 rounded-full"
          style={`background:${opt.dotColor}`}
          aria-hidden="true"
        ></span>
      {/if}
      <span class="svadmin-base-select__label">{opt.label}</span>
      {#if opt.badge}
        <span class="svadmin-base-select__badge ms-auto rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
          {opt.badge}
        </span>
      {/if}
      {#if opt.description}
        <span class="svadmin-base-select__desc block text-xs text-muted-foreground">
          {opt.description}
        </span>
      {/if}
    </option>
  {/each}
</select>
