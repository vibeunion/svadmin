<script lang="ts">
  interface Props {
    label?: string;
    startName?: string;
    endName?: string;
    start?: string;
    end?: string;
    required?: boolean;
    disabled?: boolean;
    min?: string;
    max?: string;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Date and time range',
    startName = 'start',
    endName = 'end',
    start = '',
    end = '',
    required = false,
    disabled = false,
    min = '',
    max = '',
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<fieldset class="lite-form-group {className}" data-kind="datetime-range-picker" style:border="0" style:margin="0" style:padding="0">
  <legend>{label}{#if required}<span class="required">*</span>{/if}</legend>
  <span class="lite-input-group">
    <input id={startName} type="datetime-local" name={startName} value={start} {required} {disabled} min={min || undefined} max={max || undefined} class="lite-input" aria-label={`${label} start`} />
    <span class="lite-muted">–</span>
    <input id={endName} type="datetime-local" name={endName} value={end} {disabled} min={min || undefined} max={max || undefined} class="lite-input" aria-label={`${label} end`} />
  </span>
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</fieldset>