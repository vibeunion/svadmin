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
    label = 'Percent',
    name = 'percent',
    value = '',
    min = 0,
    max = 100,
    step = 0.1,
    required = false,
    disabled = false,
    placeholder = '',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="percent-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <div class="lite-input-group">
    <input
      id={name}
      type="number"
      {name}
      {value}
      {min}
      {max}
      {step}
      {required}
      {disabled}
      {placeholder}
      class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
    />
    <span class="lite-muted">%</span>
  </div>
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>