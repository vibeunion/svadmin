<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string;
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    autocomplete?: 'current-password' | 'new-password' | 'off';
    error?: string[];
    class?: string;
  }

  let {
    label = 'Password',
    name = 'password',
    value = '',
    required = false,
    disabled = false,
    placeholder = '',
    autocomplete = 'current-password',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="password-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <input
    id={name}
    type="password"
    {name}
    {value}
    {required}
    {disabled}
    {placeholder}
    {autocomplete}
    class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
  />
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>