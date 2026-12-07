<script lang="ts">
  export interface LiteTreeTransferNode {
    key: string;
    title: string;
    children?: LiteTreeTransferNode[];
    disabled?: boolean;
  }

  interface Props {
    title?: string;
    nodes?: LiteTreeTransferNode[];
    selectedKeys?: string[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Tree transfer',
    nodes = [],
    selectedKeys = [],
    emptyText = 'No tree nodes',
    class: className = '',
  }: Props = $props();

  interface Row {
    key: string;
    title: string;
    depth: number;
    disabled: boolean;
  }

  const rows = $derived.by(() => {
    const out: Row[] = [];
    const walk = (list: LiteTreeTransferNode[], depth: number): void => {
      for (const node of list) {
        out.push({ key: node.key, title: node.title, depth, disabled: node.disabled === true });
        if (node.children) walk(node.children, depth + 1);
      }
    };
    walk(nodes, 0);
    return out;
  });
</script>

<section class="lite-card {className}" aria-label={title} data-kind="tree-transfer">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{selectedKeys.length} selected</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if rows.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Node</th><th scope="col">Selected</th><th scope="col">Disabled</th></tr></thead>
          <tbody>
            {#each rows as row (row.key)}
              <tr>
                <td style:padding-left={`${row.depth * 14}px`}>{row.title}</td>
                <td>{selectedKeys.includes(row.key) ? 'yes' : 'no'}</td>
                <td>{row.disabled ? 'yes' : 'no'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>