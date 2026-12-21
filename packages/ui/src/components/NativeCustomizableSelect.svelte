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
  class={cn('svadmin-base-select', className)}
  data-slot="native-customizable-select"
  data-selected-badge={selectedOption?.badge}
  onchange={(ev) => {
    const next = (ev.currentTarget as HTMLSelectElement).value;
    value = next;
    onchange?.(next);
  }}
>
  <button type="button" class="svadmin-base-select__trigger">
    {#key selectedSyncKey}
      <selectedcontent class="svadmin-base-select__selected"></selectedcontent>
    {/key}
  </button>

  {#if placeholder !== undefined}
    <option value="" disabled={required}>
      {placeholder}
    </option>
  {/if}

  {#each options as opt (opt.value)}
    <option value={opt.value} disabled={opt.disabled} class="svadmin-base-select__option">
      {#if opt.dotColor}
        <span
          class="svadmin-base-select__dot"
          style={`background:${opt.dotColor}`}
          aria-hidden="true"
        ></span>
      {/if}
      <span class="svadmin-base-select__label">{opt.label}</span>
      {#if opt.badge}
        <span class="svadmin-base-select__badge">{opt.badge}</span>
      {/if}
      {#if opt.description}
        <span class="svadmin-base-select__desc">{opt.description}</span>
      {/if}
    </option>
  {/each}
</select>

<style>
  .svadmin-base-select {
    display: inline-flex;
    align-items: center;
    min-height: var(--svadmin-control-height, 2.25rem);
    min-width: 11rem;
    border-radius: var(--radius, 0.375rem);
    border: 1px solid var(--input, var(--border));
    background: var(--background);
    color: var(--foreground);
    padding: 0.375rem 0.75rem;
    font-size: 0.875rem;
    line-height: 1.25rem;
    cursor: pointer;
  }

  .svadmin-base-select:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }

  .svadmin-base-select:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  @supports (appearance: base-select) {
    .svadmin-base-select,
    .svadmin-base-select::picker(select) {
      appearance: base-select;
    }

    .svadmin-base-select::picker(select) {
      margin-block-start: 0.25rem;
      border: 1px solid var(--border);
      border-radius: var(--radius, 0.5rem);
      background: var(--popover, var(--card));
      color: var(--popover-foreground, var(--foreground));
      padding: 0.25rem;
      box-shadow: 0 10px 25px -5px rgb(0 0 0 / 0.14);
      opacity: 1;
      transform: translateY(0);
      transition:
        opacity 140ms ease-out,
        transform 140ms ease-out,
        display 140ms allow-discrete,
        overlay 140ms allow-discrete;
    }

    @starting-style {
      .svadmin-base-select::picker(select) {
        opacity: 0;
        transform: translateY(-4px);
      }
    }

    .svadmin-base-select__option {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      border-radius: calc(var(--radius, 0.375rem) - 2px);
      padding: 0.375rem 0.5rem;
    }

    .svadmin-base-select__option:hover {
      background: var(--muted);
    }

    .svadmin-base-select__dot {
      display: inline-block;
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 9999px;
      flex-shrink: 0;
    }

    .svadmin-base-select__badge {
      margin-inline-start: auto;
      border-radius: 9999px;
      background: var(--muted);
      padding: 0.0625rem 0.45rem;
      font-size: 0.6875rem;
      color: var(--muted-foreground);
    }

    .svadmin-base-select__desc {
      display: block;
      font-size: 0.75rem;
      color: var(--muted-foreground);
    }
  }
</style>
