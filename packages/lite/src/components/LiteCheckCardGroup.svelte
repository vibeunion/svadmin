<script lang="ts">
  export interface LiteCheckCardOption {
    value: string;
    title: string;
    description?: string;
    disabled?: boolean;
  }

  interface Props {
    title?: string;
    name?: string;
    options?: LiteCheckCardOption[];
    value?: string[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Options',
    name = 'check-card-group',
    options = [],
    value = [],
    emptyText = 'No options',
    class: className = '',
  }: Props = $props();
</script>

<fieldset class="{className}" data-kind="check-card-group" style:border="0" style:margin="0" style:padding="0">
  <legend><strong>{title}</strong></legend>
  {#if options.length === 0}
    <p class="lite-muted">{emptyText}</p>
  {:else}
    {#each options as option (option.value)}
      <label class="lite-card" data-checked={value.includes(option.value) ? 'true' : 'false'}>
        <input
          type="checkbox"
          {name}
          value={option.value}
          checked={value.includes(option.value)}
          disabled={option.disabled === true}
        />
        <span class="lite-card-body">
          <strong>{option.title}</strong>
          {#if option.description}<span class="lite-muted">{option.description}</span>{/if}
        </span>
      </label>
    {/each}
  {/if}
</fieldset>