<script lang="ts">
  export interface LiteComboboxOption {
    value: string;
    label?: string;
    disabled?: boolean;
  }

  interface Props {
    label?: string;
    name?: string;
    value?: string;
    options?: Array<LiteComboboxOption | string>;
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Select or type',
    name = 'combobox',
    value = '',
    options = [],
    required = false,
    disabled = false,
    placeholder = '',
    error = [],
    class: className = '',
  }: Props = $props();

  const listId = $derived(`${name}-options`);
  const normalized = $derived(
    options.map((option) => typeof option === 'string' ? { value: option, label: option, disabled: false } : { value: option.value, label: option.label ?? option.value, disabled: option.disabled === true }),
  );
</script>

<div class="lite-form-group {className}" data-kind="combobox-input">
  <label for={name}>{label}{#if required}<span class="required">*</span>{/if}</label>
  <input
    id={name}
    type="text"
    {name}
    {value}
    {required}
    {disabled}
    {placeholder}
    list={listId}
    class="lite-input {error.length > 0 ? 'lite-input-error' : ''}"
  />
  <datalist id={listId}>
    {#each normalized as option (option.value)}
      <option value={option.value} disabled={option.disabled}>{option.label}</option>
    {/each}
  </datalist>
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</div>