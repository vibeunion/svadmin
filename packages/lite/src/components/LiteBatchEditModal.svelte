<script lang="ts">
  export interface LiteBatchField {
    key: string;
    label: string;
    type: 'text' | 'number' | 'select' | 'boolean';
    options?: Array<{ label: string; value: string | number }>;
  }

  interface Props {
    title?: string;
    selectedCount?: number;
    resourceName?: string;
    action?: string;
    fields?: LiteBatchField[];
    method?: 'get' | 'post';
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Batch edit',
    selectedCount = 0,
    resourceName = 'records',
    action = '',
    fields = [],
    method = 'post',
    emptyText = 'No editable fields',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="batch-edit-modal">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{selectedCount} {resourceName}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if fields.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <form {action} {method}>
        {#each fields as field (field.key)}
          <div class="lite-form-group">
            <label for={`batch-${field.key}`}>{field.label}</label>
            {#if field.type === 'select'}
              <select id={`batch-${field.key}`} name={field.key} class="lite-input">
                {#each field.options ?? [] as option (`${option.value}`)}
                  <option value={option.value}>{option.label}</option>
                {/each}
              </select>
            {:else if field.type === 'boolean'}
              <input id={`batch-${field.key}`} type="checkbox" name={field.key} value="true" />
            {:else}
              <input id={`batch-${field.key}`} type={field.type} name={field.key} class="lite-input" />
            {/if}
          </div>
        {/each}
        <button type="submit" class="lite-btn lite-btn-primary">Apply to {selectedCount}</button>
      </form>
    {/if}
  </div>
</section>