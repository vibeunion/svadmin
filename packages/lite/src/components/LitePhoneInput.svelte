<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string;
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Phone',
    name = 'phone',
    value = '',
    required = false,
    disabled = false,
    placeholder = '',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="phone-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <input
    id={name}
    type="tel"
    {name}
    {value}
    {required}
    {disabled}
    {placeholder}
    autocomplete="tel"
    class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
  />
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>