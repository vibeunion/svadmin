<script lang="ts">
  interface RuleItem {
    field: string;
    operator: string;
    value: string | number;
  }

  let {
    title = 'Rule Expression (SSR)',
    logic = 'AND',
    rules = [],
    class: className = '',
  }: {
    title?: string;
    logic?: 'AND' | 'OR';
    rules?: RuleItem[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-rule-builder {className}" data-svadmin-component="LiteRuleExpressionBuilder" style="padding: 16px;">
  <header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
    <strong>{title}</strong>
    <span class="lite-muted">Operator: {logic}</span>
  </header>
  <ul style="margin:0;padding-inline-start:18px;">
    {#each rules as rule, idx (`${rule.field}-${idx}`)}
      <li><code>{rule.field}</code> {rule.operator} <strong>{rule.value}</strong></li>
    {/each}
  </ul>
</section>
