<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string;
    required?: boolean;
    disabled?: boolean;
    min?: string;
    max?: string;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Date and time',
    name = 'datetime',
    value = '',
    required = false,
    disabled = false,
    min = '',
    max = '',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="datetime-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <input
    id={name}
    type="datetime-local"
    {name}
    {value}
    {required}
    {disabled}
    min={min || undefined}
    max={max || undefined}
    class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
  />
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>