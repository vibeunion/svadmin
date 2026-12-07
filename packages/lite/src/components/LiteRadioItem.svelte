<script lang="ts">
  interface Props {
    label?: string;
    name?: string;
    value?: string;
    checked?: boolean;
    description?: string;
    disabled?: boolean;
    required?: boolean;
    class?: string;
  }

  let {
    label = 'Option',
    name = 'radio',
    value = '',
    checked = false,
    description = '',
    disabled = false,
    required = false,
    class: className = '',
  }: Props = $props();
</script>

<label class="lite-radio-item {className}" data-kind="radio-item">
  <input type="radio" {name} {value} {checked} {disabled} {required} />
  <span>
    <strong>{label}</strong>
    {#if description}<span class="lite-muted">{description}</span>{/if}
  </span>
</label>