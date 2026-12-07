<script lang="ts">
  export interface LiteRoleItem {
    key: string;
    label: string;
    description?: string;
    permissions?: string[];
    tenant?: string;
    badge?: string;
    disabled?: boolean;
  }

  interface Props {
    title?: string;
    roles?: LiteRoleItem[];
    activeRole?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Role switcher',
    roles = [],
    activeRole = '',
    emptyText = 'No roles',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="role-switcher">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">Active: {activeRole || '—'}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if roles.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <ul class="lite-role-list">
        {#each roles as role (role.key)}
          <li data-active={role.key === activeRole ? 'true' : 'false'} data-disabled={role.disabled ? 'true' : 'false'}>
            <strong>{role.label}</strong>
            {#if role.badge}<span class="lite-badge">{role.badge}</span>{/if}
            {#if role.description}<p>{role.description}</p>{/if}
            <span class="lite-muted">{role.tenant ?? 'default tenant'} · {(role.permissions ?? []).join(', ') || 'no permissions'}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>