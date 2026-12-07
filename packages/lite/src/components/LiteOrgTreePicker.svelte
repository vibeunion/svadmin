<script lang="ts">
  export interface LiteOrgDepartment {
    id: string;
    name: string;
    children?: LiteOrgDepartment[];
  }

  export interface LiteOrgMember {
    id: string;
    name: string;
    departmentId: string;
    jobTitle?: string;
    email?: string;
  }

  interface Props {
    title?: string;
    departments?: LiteOrgDepartment[];
    members?: LiteOrgMember[];
    selectedUserIds?: string[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Organization',
    departments = [],
    members = [],
    selectedUserIds = [],
    emptyText = 'No members',
    class: className = '',
  }: Props = $props();

  const rows = $derived.by(() => {
    const out: Array<{ id: string; name: string; depth: number }> = [];
    const walk = (nodes: LiteOrgDepartment[], depth: number): void => {
      for (const node of nodes) {
        out.push({ id: node.id, name: node.name, depth });
        if (node.children) walk(node.children, depth + 1);
      }
    };
    walk(departments, 0);
    return out;
  });
</script>

<section class="lite-card {className}" aria-label={title} data-kind="org-tree">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if rows.length > 0}
      <ul class="lite-org-tree">
        {#each rows as row (row.id)}
          <li style:padding-left={`${row.depth * 14}px`}>{row.name}</li>
        {/each}
      </ul>
    {/if}
    {#if members.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Member</th><th scope="col">Department</th><th scope="col">Job title</th><th scope="col">Selected</th></tr></thead>
          <tbody>
            {#each members as member (member.id)}
              <tr>
                <td>{member.name}</td>
                <td>{rows.find((row) => row.id === member.departmentId)?.name ?? member.departmentId}</td>
                <td>{member.jobTitle ?? '—'}</td>
                <td>{selectedUserIds.includes(member.id) ? 'yes' : 'no'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>