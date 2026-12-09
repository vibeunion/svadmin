<script module lang="ts">
  export interface UserSettingsProfileSummary {
    name: string;
    role?: string;
    email?: string;
    avatar?: string;
    location?: string;
    accountId?: string;
    verified?: boolean;
  }

  export interface UserSettingsCertificationPayload {
    entityType: 'personal' | 'enterprise';
    entityName: string;
    credentialNo: string;
    idFrontFile?: string;
    licenseFile?: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Mail, MapPin, ShieldCheck, Upload } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import { componentText } from '../component-messages.js';
  import { Avatar } from '../ui/avatar/index.js';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import * as Card from '../ui/card/index.js';
  import ProForm from '../pro-form/ProForm.svelte';
  import ProFormText from '../pro-form/ProFormText.svelte';
  import ProFormSelect from '../pro-form/ProFormSelect.svelte';
  import type { ProFormInstance } from '../pro-form/pro-form-context.svelte.js';
  import { validateTemplateFieldSync } from './template-form-helpers.js';
  import { cn } from '../../utils.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    header?: Snippet;
    profile?: UserSettingsProfileSummary;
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
    onCertificationSubmit?: (payload: UserSettingsCertificationPayload) => void | Promise<void>;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    header,
    profile,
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
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  let certValues = $state<Record<string, unknown>>({
    entityType: 'enterprise',
    entityName: '',
    credentialNo: '',
  });
  let certFrontFile = $state('');
  let certLicenseFile = $state('');
  let certStatus = $state('');
  let certError = $state('');
  let certFormRef = $state<ProFormInstance | undefined>(undefined);

  const tabs = $derived([
    { value: 'basic' as const, label: tabLabels?.basic ?? componentText(i18n, i18n.locale, 'userSettings.tabBasic') },
    { value: 'security' as const, label: tabLabels?.security ?? componentText(i18n, i18n.locale, 'userSettings.tabSecurity') },
    { value: 'verification' as const, label: tabLabels?.verification ?? componentText(i18n, i18n.locale, 'userSettings.tabVerification') },
  ]);

  const certEntityType = $derived((certValues['entityType'] === 'personal' ? 'personal' : 'enterprise') as 'personal' | 'enterprise');

  async function submitCertification(vals: Record<string, unknown>): Promise<void> {
    const entityType = (vals['entityType'] === 'personal' ? 'personal' : 'enterprise') as 'personal' | 'enterprise';
    const entityName = String(vals['entityName'] ?? '').trim();
    const credentialNo = String(vals['credentialNo'] ?? '').trim();
    certError = '';
    await onCertificationSubmit?.({
      entityType,
      entityName,
      credentialNo,
      ...(certFrontFile ? { idFrontFile: certFrontFile } : {}),
      ...(certLicenseFile ? { licenseFile: certLicenseFile } : {}),
    });
    certStatus = componentText(i18n, i18n.locale, 'userSettings.certSubmitted');
  }
</script>

{#snippet userPanel()}
  {#if header}
    {@render header()}
  {:else if profile}
    <Card.Card data-svadmin-component="UserSettingsPanel">
      <Card.CardContent class="flex flex-wrap items-center justify-between gap-4 p-4">
        <div class="flex items-center gap-3 min-w-0">
          <Avatar src={profile.avatar} alt={profile.name} fallback={profile.name.slice(0, 2).toUpperCase()} size="lg" />
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-semibold text-foreground truncate">{profile.name}</h2>
              {#if profile.role}<Badge variant="secondary">{profile.role}</Badge>{/if}
              {#if profile.verified}
                <Badge variant="outline" class="inline-flex items-center gap-1">
                  <ShieldCheck class="h-3 w-3 text-primary" aria-hidden="true" />
                  {isZh ? '已实名认证' : 'Verified'}
                </Badge>
              {/if}
            </div>
            <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {#if profile.email}
                <span class="inline-flex items-center gap-1"><Mail class="h-3 w-3" aria-hidden="true" />{profile.email}</span>
              {/if}
              {#if profile.location}
                <span class="inline-flex items-center gap-1"><MapPin class="h-3 w-3" aria-hidden="true" />{profile.location}</span>
              {/if}
              {#if profile.accountId}
                <span class="font-mono">ID: {profile.accountId}</span>
              {/if}
            </div>
          </div>
        </div>
      </Card.CardContent>
    </Card.Card>
  {/if}
{/snippet}

{#snippet toolbar()}
  <div class="svadmin-user-settings-template__tabs" role="tablist" aria-label={isZh ? '设置分组' : 'Settings sections'}>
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
  <div class="space-y-4">
    {#if header || profile}
      {@render userPanel()}
    {/if}
    <div role="tabpanel" aria-label={tabs.find((item) => item.value === active)?.label}>
      {#if active === 'basic'}
        {@render basic()}
      {:else if active === 'security'}
        {@render security()}
      {:else if verification}
        {@render verification()}
      {:else}
        <div class="rounded-lg border border-border bg-card p-5 text-xs" data-svadmin-component="CertificationForm">
          <h3 class="mb-4 text-sm font-semibold text-foreground">{componentText(i18n, i18n.locale, 'userSettings.certTitle')}</h3>
          <ProForm
            bind:values={certValues}
            grid
            rowProps={{ gutter: 12 }}
            submitter={false}
            formRef={(api) => { certFormRef = api; }}
            onFinish={submitCertification}
            onFinishFailed={(info) => {
              certError = info.errorFields[0]?.errors[0] ?? componentText(i18n, i18n.locale, 'common.error');
              certStatus = '';
            }}
          >
            <ProFormSelect
              name="entityType"
              label={componentText(i18n, i18n.locale, 'userSettings.certType')}
              colProps={{ span: 24, md: 12 }}
              options={[
                { value: 'personal', label: componentText(i18n, i18n.locale, 'userSettings.certTypePersonal') },
                { value: 'enterprise', label: componentText(i18n, i18n.locale, 'userSettings.certTypeEnterprise') },
              ]}
            />
            <ProFormText
              name="entityName"
              label={componentText(i18n, i18n.locale, 'userSettings.certName')}
              colProps={{ span: 24, md: 12 }}
              required
              rules={[{
                required: true,
                message: isZh ? '请输入姓名或企业法定名称' : 'Legal name or organization is required',
              }]}
            />
            <ProFormText
              name="credentialNo"
              label={componentText(i18n, i18n.locale, 'userSettings.certId')}
              colProps={{ span: 24 }}
              required
              rules={[
                {
                  required: true,
                  message: isZh ? '请输入统一社会信用代码或证件号码' : 'Registration or credential ID is required',
                },
                {
                  min: 6,
                  message: isZh ? '证件号码长度不能少于 6 位' : 'Credential ID must be at least 6 characters',
                },
              ]}
            />
            <div class="col-span-24 grid gap-3 md:grid-cols-2">
              <label class="grid gap-1 text-muted-foreground">
                <span>{isZh ? '证件人像面照片' : 'ID Front Document'}</span>
                <div class="flex items-center gap-2 rounded-md border border-dashed border-border bg-muted/20 px-3 py-2">
                  <Upload class="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    class="w-full text-xs text-foreground file:me-2 file:rounded file:border-0 file:bg-primary/10 file:px-2 file:py-1 file:text-xs file:font-medium file:text-primary"
                    onchange={(e) => { certFrontFile = (e.currentTarget as HTMLInputElement).files?.[0]?.name ?? ''; }}
                  />
                </div>
                {#if certFrontFile}<span class="text-primary">{certFrontFile}</span>{/if}
              </label>
              <label class="grid gap-1 text-muted-foreground">
                <span>{certEntityType === 'enterprise' ? (isZh ? '营业执照扫描件' : 'Business License') : (isZh ? '证件国徽面照片' : 'ID Back Document')}</span>
                <div class="flex items-center gap-2 rounded-md border border-dashed border-border bg-muted/20 px-3 py-2">
                  <Upload class="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    class="w-full text-xs text-foreground file:me-2 file:rounded file:border-0 file:bg-primary/10 file:px-2 file:py-1 file:text-xs file:font-medium file:text-primary"
                    onchange={(e) => { certLicenseFile = (e.currentTarget as HTMLInputElement).files?.[0]?.name ?? ''; }}
                  />
                </div>
                {#if certLicenseFile}<span class="text-primary">{certLicenseFile}</span>{/if}
              </label>
            </div>
            {#if certError}
              <p class="col-span-24 text-destructive" role="alert">{certError}</p>
            {/if}
            {#if certStatus}
              <p class="col-span-24 text-primary" role="status">{certStatus}</p>
            {/if}
            <div class="col-span-24 pt-1">
              <Button
                type="submit"
                size="sm"
                onclick={() => {
                  const sync = validateTemplateFieldSync([
                    { key: 'entityName', label: componentText(i18n, i18n.locale, 'userSettings.certName'), type: 'text', required: true, rules: [{ required: true, message: isZh ? '请输入姓名或企业法定名称' : 'Legal name or organization is required' }] },
                    { key: 'credentialNo', label: componentText(i18n, i18n.locale, 'userSettings.certId'), type: 'text', required: true, rules: [{ required: true, message: isZh ? '请输入统一社会信用代码或证件号码' : 'Registration or credential ID is required' }, { minLength: 6, message: isZh ? '证件号码长度不能少于 6 位' : 'Credential ID must be at least 6 characters' }] },
                  ], certValues, isZh, i18n.t);
                  const first = Object.values(sync.errors)[0];
                  if (first) {
                    certError = first;
                    certStatus = '';
                  } else {
                    certError = '';
                  }
                  void certFormRef?.validateAll();
                }}
              >
                {componentText(i18n, i18n.locale, 'userSettings.certSubmit')}
              </Button>
            </div>
          </ProForm>
        </div>
      {/if}
    </div>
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
  primaryLabel={tabs.find((item) => item.value === active)?.label ?? (isZh ? '个人设置' : 'Settings')}
/>

<style>
  .svadmin-user-settings-template__tabs { display: flex; flex-wrap: wrap; gap: var(--svadmin-space-2); }
  .svadmin-user-settings-template__tab { padding: 0.45rem 0.85rem; border: 1px solid var(--border); border-radius: var(--radius-md); background: transparent; color: var(--muted-foreground); font: inherit; font-size: var(--svadmin-text-label); cursor: pointer; }
  .svadmin-user-settings-template__tab.is-active { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
</style>
