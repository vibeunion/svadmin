<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string | number;
    currency?: string;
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
    label = 'Amount',
    name = 'amount',
    value = '',
    currency = 'CNY',
    min = 0,
    max,
    step = 0.01,
    required = false,
    disabled = false,
    placeholder = '',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="money-input" data-currency={currency}>
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <div class="lite-input-group">
    <span class="lite-muted">{currency}</span>
    <input
      id={name}
      type="number"
      {name}
      {value}
      {min}
      max={max ?? undefined}
      {step}
      {required}
      {disabled}
      {placeholder}
      class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
    />
  </div>
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>