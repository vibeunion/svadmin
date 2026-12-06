<script lang="ts">
  export interface LiteCheckboxGroupOption {
    value: string | number;
    label: string;
    description?: string;
    disabled?: boolean;
  }

  interface Props {
    options: readonly LiteCheckboxGroupOption[];
    value?: (string | number)[];
    name?: string;
    legend?: string;
    ariaLabel?: string;
    direction?: 'horizontal' | 'vertical';
    disabled?: boolean;
    required?: boolean;
    class?: string;
  }

  let {
    options,
    value = [],
    name = 'choices',
    legend,
    ariaLabel,
    direction = 'horizontal',
    disabled = false,
    required = false,
    class: className = '',
  }: Props = $props();

  const selectedSet = $derived(new Set(value.map((v) => String(v))));
</script>

<fieldset
  class="lite-checkbox-group lite-checkbox-group--{direction} {className}"
  data-svadmin-component="LiteCheckboxGroup"
  data-direction={direction}
  aria-label={legend ? undefined : ariaLabel}
  {disabled}
>
  {#if legend}
    <legend class="lite-checkbox-group__legend">{legend}</legend>
  {/if}
  <div class="lite-checkbox-group__list">
    {#each options as opt, index (opt.value)}
      {@const optDisabled = disabled || opt.disabled === true}
      <label class="lite-checkbox-group__option" data-disabled={optDisabled || undefined}>
        <input
          type="checkbox"
          class="lite-checkbox"
          {name}
          value={String(opt.value)}
          checked={selectedSet.has(String(opt.value))}
          disabled={optDisabled}
          required={required && index === 0 ? true : undefined}
        />
        <span class="lite-checkbox-group__label">
          <span>{opt.label}</span>
          {#if opt.description}
            <small class="lite-checkbox-group__desc">{opt.description}</small>
          {/if}
        </span>
      </label>
    {/each}
  </div>
</fieldset>
