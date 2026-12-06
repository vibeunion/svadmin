<script lang="ts">
  interface SchemaField {
    key: string;
    label?: string;
    type: string;
    required?: boolean;
  }

  let {
    title = 'Schema Structure (SSR)',
    fields = [],
    class: className = '',
  }: {
    title?: string;
    fields?: SchemaField[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-schema-modeler {className}" data-svadmin-component="LiteSchemaVisualModeler" style="padding: 16px;">
  <h3 style="margin:0 0 10px;font-size:14px;">{title}</h3>
  <table class="lite-table" style="width:100%;border-collapse:collapse;">
    <thead>
      <tr>
        <th style="text-align:start;">Field</th>
        <th style="text-align:start;">Type</th>
        <th style="text-align:start;">Required</th>
      </tr>
    </thead>
    <tbody>
      {#each fields as field (field.key)}
        <tr>
          <td>{field.label ?? field.key}</td>
          <td><code>{field.type}</code></td>
          <td>{field.required ? 'Yes' : 'No'}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>
