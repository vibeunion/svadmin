<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import { componentText } from '../component-messages.js';
  import { cn } from '../../utils.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    basic: Snippet;
    security: Snippet;
    verification?: Snippet;
    footer?: Snippet;
    active?: 'basic' | 'security' | 'verification';
    tabLabels?: {
      basic?: string;
      security?: string;
      verification?: string;
    };
    onCertificationSubmit?: (payload: { entityType: 'personal' | 'enterprise'; entityName: string; credentialNo: string }) => void | Promise<void>;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    basic,
    security,
    verification,
    footer,
    active = $bindable<'basic' | 'security' | 'verification'>('basic'),
    tabLabels,
    onCertificationSubmit,
    pageId = 'user-settings',
    width = 'default',
  }: Props = $props();

  const i18n = useTranslation();

  let certEntityType = $state<'personal' | 'enterprise'>('enterprise');
  let certEntityName = $state('');
  let certCredentialNo = $state('');
  let certStatus = $state('');
  let certError = $state('');

  const tabs = $derived([
    { value: 'basic' as const, label: tabLabels?.basic ?? componentText(i18n, i18n.locale, 'userSettings.tabBasic') },
    { value: 'security' as const, label: tabLabels?.security ?? componentText(i18n, i18n.locale, 'userSettings.tabSecurity') },
    { value: 'verification' as const, label: tabLabels?.verification ?? componentText(i18n, i18n.locale, 'userSettings.tabVerification') },
  ]);

  async function submitCertification(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const entityName = certEntityName.trim();
    const credentialNo = certCredentialNo.trim();
    if (!entityName || !credentialNo) {
      certError = componentText(i18n, i18n.locale, 'common.error');
      return;
    }
    certError = '';
    await onCertificationSubmit?.({ entityType: certEntityType, entityName, credentialNo });
    certStatus = componentText(i18n, i18n.locale, 'userSettings.certSubmitted');
  }
</script>

{#snippet toolbar()}
  <div class="svadmin-user-settings-template__tabs" role="tablist" aria-label="Settings sections">
    {#each tabs as tab (tab.value)}
      <button
        type="button"
        role="tab"
        aria-selected={active === tab.value}
        class={cn('svadmin-user-settings-template__tab', active === tab.value && 'is-active')}
        onclick={() => { active = tab.value; }}
      >
        {tab.label}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet primary()}
  <div role="tabpanel" aria-label={tabs.find((item) => item.value === active)?.label}>
    {#if active === 'basic'}
      {@render basic()}
    {:else if active === 'security'}
      {@render security()}
    {:else if verification}
      {@render verification()}
    {:else}
      <form class="space-y-4 rounded-lg border border-border bg-card p-5 text-xs" onsubmit={submitCertification} data-svadmin-component="CertificationForm">
        <h3 class="text-sm font-semibold text-foreground">{componentText(i18n, i18n.locale, 'userSettings.certTitle')}</h3>
        <div class="grid gap-3 md:grid-cols-2">
          <label class="grid gap-1 text-muted-foreground">
            <span>{componentText(i18n, i18n.locale, 'userSettings.certType')}</span>
            <select class="svadmin-select h-8 rounded border border-border bg-background px-2 text-foreground" bind:value={certEntityType}>
              <option value="personal">{componentText(i18n, i18n.locale, 'userSettings.certTypePersonal')}</option>
              <option value="enterprise">{componentText(i18n, i18n.locale, 'userSettings.certTypeEnterprise')}</option>
            </select>
          </label>
          <label class="grid gap-1 text-muted-foreground">
            <span>{componentText(i18n, i18n.locale, 'userSettings.certName')}</span>
            <input type="text" class="svadmin-input h-8 rounded border border-border bg-background px-2 text-foreground" bind:value={certEntityName} />
          </label>
          <label class="grid gap-1 text-muted-foreground md:col-span-2">
            <span>{componentText(i18n, i18n.locale, 'userSettings.certId')}</span>
            <input type="text" class="svadmin-input h-8 rounded border border-border bg-background px-2 text-foreground" bind:value={certCredentialNo} />
          </label>
        </div>
        {#if certError}
          <p class="text-destructive" role="alert">{certError}</p>
        {/if}
        {#if certStatus}
          <p class="text-primary" role="status">{certStatus}</p>
        {/if}
        <button type="submit" class="inline-flex h-8 items-center rounded bg-primary px-3 text-xs font-medium text-primary-foreground">
          {componentText(i18n, i18n.locale, 'userSettings.certSubmit')}
        </button>
      </form>
    {/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {toolbar}
  {primary}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={tabs.find((item) => item.value === active)?.label ?? 'Settings'}
/>

<style>
  .svadmin-user-settings-template__tabs { display: flex; flex-wrap: wrap; gap: var(--svadmin-space-2); }
  .svadmin-user-settings-template__tab { padding: 0.45rem 0.85rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: transparent; color: var(--muted-foreground); font: inherit; font-size: var(--svadmin-text-label); cursor: pointer; }
  .svadmin-user-settings-template__tab.is-active { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
</style>
