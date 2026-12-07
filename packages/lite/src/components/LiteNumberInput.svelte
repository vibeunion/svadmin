<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string | number;
    min?: number;
    max?: number;
    step?: number;
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Number',
    name = 'number',
    value = '',
    min,
    max,
    step = 1,
    required = false,
    disabled = false,
    placeholder = '',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="number-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <input
    id={name}
    type="number"
    {name}
    {value}
    min={min ?? undefined}
    max={max ?? undefined}
    {step}
    {required}
    {disabled}
    {placeholder}
    class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
  />
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>