<script lang="ts">
  export interface LiteDirectoryNode {
    key: string;
    title: string;
    children?: LiteDirectoryNode[];
    href?: string;
    disabled?: boolean;
  }

  interface Props {
    title?: string;
    nodes?: LiteDirectoryNode[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Directory',
    nodes = [],
    emptyText = 'Empty directory',
    class: className = '',
  }: Props = $props();

  interface Row {
    key: string;
    title: string;
    depth: number;
    href?: string;
    disabled: boolean;
  }

  const rows = $derived.by(() => {
    const out: Row[] = [];
    const walk = (list: LiteDirectoryNode[], depth: number): void => {
      for (const node of list) {
        out.push({ key: node.key, title: node.title, depth, href: node.href, disabled: node.disabled === true });
        if (node.children) walk(node.children, depth + 1);
      }
    };
    walk(nodes, 0);
    return out;
  });
</script>

<section class="lite-card {className}" aria-label={title} data-kind="directory-tree">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if rows.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <ul class="lite-org-tree">
        {#each rows as row (row.key)}
          <li style:padding-left={`${row.depth * 14}px`} data-disabled={row.disabled ? 'true' : 'false'}>
            {#if row.href && !row.disabled}<a href={row.href}>{row.title}</a>{:else}{row.title}{/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>