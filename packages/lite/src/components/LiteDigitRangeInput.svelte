<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    minName?: string;
    maxName?: string;
    min?: number | '';
    max?: number | '';
    step?: number;
    required?: boolean;
    disabled?: boolean;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Range',
    name = 'range',
    minName = `${name}Min`,
    maxName = `${name}Max`,
    min = '',
    max = '',
    step = 1,
    required = false,
    disabled = false,
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<fieldset class="lite-form-group {className}" data-kind="digit-range-input" style:border="0" style:margin="0" style:padding="0">
  <legend>{label}{#if required}<span class="required">*</span>{/if}</legend>
  <span class="lite-input-group">
    <input id={minName} type="number" name={minName} value={min} {step} {disabled} {required} class="lite-input" aria-label={`${label} minimum`} />
    <span class="lite-muted">–</span>
    <input id={maxName} type="number" name={maxName} value={max} {step} {disabled} class="lite-input" aria-label={`${label} maximum`} />
  </span>
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</fieldset>