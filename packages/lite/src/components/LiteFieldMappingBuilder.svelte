<script lang="ts">
  export interface LiteSourceField {
    name: string;
    label?: string;
    type?: string;
  }

  export interface LiteTargetField {
    name: string;
    label: string;
    required?: boolean;
    type?: string;
  }

  export interface LiteFieldMappingRule {
    targetField: string;
    sourceField?: string;
    transform?: string;
    fallbackValue?: string;
  }

  interface Props {
    title?: string;
    sourceFields?: LiteSourceField[];
    targetFields?: LiteTargetField[];
    rules?: LiteFieldMappingRule[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Field mapping',
    sourceFields = [],
    targetFields = [],
    rules = [],
    emptyText = 'No mapping rules',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="field-mapping">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{sourceFields.length} source fields · {targetFields.length} target fields</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if rules.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Target</th><th scope="col">Source</th><th scope="col">Transform</th><th scope="col">Fallback</th></tr></thead>
          <tbody>
            {#each rules as rule (rule.targetField)}
              <tr>
                <td>{targetFields.find((field) => field.name === rule.targetField)?.label ?? rule.targetField}</td>
                <td>{rule.sourceField ?? '—'}</td>
                <td>{rule.transform ?? 'direct'}</td>
                <td>{rule.fallbackValue ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>