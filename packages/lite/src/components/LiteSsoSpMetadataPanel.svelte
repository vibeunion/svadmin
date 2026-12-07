<script lang="ts">
  interface Props {
    title?: string;
    spEntityId?: string;
    spAcsUrl?: string;
    class?: string;
  }

  let {
    title = 'SP metadata',
    spEntityId = '',
    spAcsUrl = '',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="sso-sp-metadata">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>Entity ID</dt><dd><code>{spEntityId || '—'}</code></dd></div>
      <div><dt>ACS URL</dt><dd><code>{spAcsUrl || '—'}</code></dd></div>
    </dl>
  </div>
</section>