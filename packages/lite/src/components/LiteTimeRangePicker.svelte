<script lang="ts">
  interface Props {
    label?: string;
    startName?: string;
    endName?: string;
    start?: string;
    end?: string;
    required?: boolean;
    disabled?: boolean;
    error?: string[];
    class?: string;
  }

  let {
    label = 'Time range',
    startName = 'startTime',
    endName = 'endTime',
    start = '',
    end = '',
    required = false,
    disabled = false,
    error = [],
    class: className = '',
  }: Props = $props();
</script>

<fieldset class="lite-form-group {className}" data-kind="time-range-picker" style:border="0" style:margin="0" style:padding="0">
  <legend>{label}{#if required}<span class="required">*</span>{/if}</legend>
  <span class="lite-input-group">
    <input id={startName} type="time" name={startName} value={start} {required} {disabled} class="lite-input" aria-label={`${label} start`} />
    <span class="lite-muted">–</span>
    <input id={endName} type="time" name={endName} value={end} {disabled} class="lite-input" aria-label={`${label} end`} />
  </span>
  {#each error as message, index (index)}<div class="lite-error-text">{message}</div>{/each}
</fieldset>