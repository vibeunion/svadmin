<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string;
    required?: boolean;
    disabled?: boolean;
    step?: number;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Time',
    name = 'time',
    value = '',
    required = false,
    disabled = false,
    step = 60,
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="time-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <input
    id={name}
    type="time"
    {name}
    {value}
    {required}
    {disabled}
    {step}
    class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
  />
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>