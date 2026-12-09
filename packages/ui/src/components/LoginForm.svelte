<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Alert from './ui/alert/index.js';
  import { Button } from './ui/button/index.js';
  import ProForm from './pro-form/ProForm.svelte';
  import ProFormFieldShell from './pro-form/ProFormFieldShell.svelte';
  import ProFormText from './pro-form/ProFormText.svelte';
  import ProFormPassword from './pro-form/ProFormPassword.svelte';
  import ProFormCaptcha from './ProFormCaptcha.svelte';
  import PhoneInput from './PhoneInput.svelte';
  import SliderCaptcha, { type SliderCaptchaProps, type SliderCaptchaResult } from './SliderCaptcha.svelte';
  import QRCode, { type QRCodeStatus } from './QRCode.svelte';
  import { componentText } from './component-messages.js';
  import {
    type ProFormInstance,
    type ProFormSubmitterConfig,
  } from './pro-form/pro-form-context.svelte.js';
  import { cn } from '../utils.js';

  export type LoginFormTabKey = 'account' | 'phone' | 'qr' | string;

  export interface LoginFormTab {
    key: LoginFormTabKey;
    label: string;
  }

  export interface LoginFormOAuthProvider {
    key: string;
    label: string;
    icon?: Snippet | string | undefined;
    disabled?: boolean | undefined;
    onClick?: (() => void | Promise<void>) | undefined;
  }

  export interface LoginFormProps {
    logo?: string | Snippet | undefined;
    title?: string | Snippet | undefined;
    subTitle?: string | undefined;
    message?: string | Snippet | undefined;
    actions?: Snippet | undefined;
    submitText?: string | undefined;
    submitter?: ProFormSubmitterConfig | false | undefined;
    initialValues?: Record<string, unknown> | undefined;
    disabled?: boolean | undefined;
    containerStyle?: string | undefined;
    contentStyle?: string | undefined;
    formRef?: ((form: ProFormInstance) => void) | undefined;
    tabs?: boolean | readonly LoginFormTab[] | undefined;
    activeTab?: LoginFormTabKey | undefined;
    onTabChange?: ((key: LoginFormTabKey) => void) | undefined;
    oauthProviders?: readonly LoginFormOAuthProvider[] | undefined;
    ssoProviders?: readonly LoginFormOAuthProvider[] | undefined;
    onOAuthLogin?: ((providerKey: string) => void | Promise<void>) | undefined;
    onGetCaptcha?: ((phone?: string) => void | Promise<void>) | undefined;
    qrCodeValue?: string | undefined;
    qrCodeStatus?: QRCodeStatus | undefined;
    onRefreshQrCode?: (() => void) | undefined;
    phoneCountry?: string | undefined;
    sliderCaptcha?: boolean | Partial<SliderCaptchaProps> | undefined;
    onSliderCaptchaSuccess?: ((result: SliderCaptchaResult) => void) | undefined;
    onFinish?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    logo,
    title = 'Admin',
    subTitle,
    message,
    actions,
    submitText,
    submitter,
    initialValues = {},
    disabled = false,
    containerStyle,
    contentStyle,
    formRef,
    tabs,
    activeTab = $bindable<LoginFormTabKey | undefined>(undefined),
    onTabChange,
    oauthProviders,
    ssoProviders,
    onOAuthLogin,
    onGetCaptcha,
    qrCodeValue = 'svadmin://login',
    qrCodeStatus = 'active',
    onRefreshQrCode,
    phoneCountry = $bindable('CN'),
    sliderCaptcha = false,
    onSliderCaptchaSuccess,
    onFinish,
    class: className = '',
    children,
  }: LoginFormProps = $props();

  const i18n = useTranslation();

  const defaultTabs = $derived<LoginFormTab[]>([
    { key: 'account', label: componentText(i18n, i18n.locale, 'login.accountTab') },
    { key: 'phone', label: componentText(i18n, i18n.locale, 'login.phoneTab') },
    { key: 'qr', label: componentText(i18n, i18n.locale, 'login.qrTab') },
  ]);

  const resolvedTabs = $derived<LoginFormTab[]>(
    tabs === true
      ? defaultTabs
      : Array.isArray(tabs)
        ? [...tabs]
        : [],
  );

  let internalTab = $state<LoginFormTabKey>(untrack(() => activeTab ?? (tabs === true ? 'account' : Array.isArray(tabs) ? (tabs[0]?.key ?? 'account') : 'account')));
  const currentTab = $derived<LoginFormTabKey>(activeTab ?? internalTab);
  let formApi = $state<ProFormInstance | undefined>(undefined);
  let phoneNational = $state('');
  let captchaVerified = $state(false);
  const sliderCaptchaProps = $derived(typeof sliderCaptcha === 'object' ? sliderCaptcha : undefined);
  const showSliderCaptcha = $derived(Boolean(sliderCaptcha) && currentTab !== 'qr');

  function bindFormRef(inst: ProFormInstance): void {
    formApi = inst;
    formRef?.(inst);
  }

  function selectTab(key: LoginFormTabKey): void {
    internalTab = key;
    if (activeTab !== undefined) activeTab = key;
    onTabChange?.(key);
  }

  const providers = $derived<readonly LoginFormOAuthProvider[]>([
    ...(oauthProviders ?? []),
    ...(ssoProviders ?? []),
  ]);

  const resolvedSubmitter = $derived<ProFormSubmitterConfig | false>(
    submitter === false
      ? false
      : currentTab === 'qr' && resolvedTabs.length > 0 && submitter === undefined
        ? false
        : submitter ?? {
            searchConfig: {
              submitText: submitText ?? i18n.t('auth.login'),
            },
            resetButtonProps: { hidden: true },
          },
  );
</script>

<div
  data-svadmin-component="LoginForm"
  style={containerStyle}
  class={cn('mx-auto w-full max-w-sm rounded-lg border border-border bg-card p-6 text-card-foreground shadow-sm', className)}
>
  <div class="mb-6 text-center space-y-2">
    {#if logo || title}
      <div class="flex items-center justify-center gap-2.5">
        {#if typeof logo === 'string'}
          <img src={logo} alt={typeof title === 'string' ? title : 'Logo'} class="h-9 w-9 rounded object-contain" />
        {:else if logo}
          {@render logo()}
        {/if}
        {#if typeof title === 'string'}
          <h1 class="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
        {:else if title}
          {@render title()}
        {/if}
      </div>
    {/if}
    {#if subTitle}
      <p class="text-xs text-muted-foreground">{subTitle}</p>
    {/if}
  </div>

  {#if message}
    <div class="mb-4" data-login-form-message>
      {#if typeof message === 'string'}
        <Alert.Root variant="destructive">
          <Alert.Description>{message}</Alert.Description>
        </Alert.Root>
      {:else}
        {@render message()}
      {/if}
    </div>
  {/if}

  {#if resolvedTabs.length > 0}
    <div role="tablist" data-login-tabs class="mb-4 grid grid-flow-col auto-cols-fr gap-1 rounded-md border border-border bg-muted/40 p-1">
      {#each resolvedTabs as tab (tab.key)}
        {@const active = currentTab === tab.key}
        <button
          type="button"
          role="tab"
          aria-selected={active}
          data-login-tab={tab.key}
          class={cn(
            'rounded px-2.5 py-1.5 text-xs font-medium transition-colors',
            active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
          )}
          onclick={() => selectTab(tab.key)}
        >
          {tab.label}
        </button>
      {/each}
    </div>
  {/if}

  <div style={contentStyle}>
    <ProForm
      {initialValues}
      {disabled}
      formRef={bindFormRef}
      {onFinish}
      submitter={resolvedSubmitter}
      class="space-y-4"
    >
      {#if children}
        {@render children()}
      {:else if resolvedTabs.length > 0 && currentTab === 'phone'}
        <ProFormFieldShell
          name="phone"
          label={i18n.t('auth.phone') || 'Phone'}
          required={true}
          value={phoneNational}
        >
          {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
            <PhoneInput
              id={controlId}
              name="phone"
              bind:country={phoneCountry}
              nationalNumber={phoneNational}
              placeholder={i18n.t('auth.phone') || 'Phone'}
              disabled={fieldDisabled}
              {invalid}
              ariaLabel={i18n.t('auth.phone') || 'Phone'}
              onchange={({ nationalNumber, e164 }) => {
                phoneNational = nationalNumber;
                formApi?.setFieldValue('phone', e164 || nationalNumber);
              }}
            />
          {/snippet}
        </ProFormFieldShell>
        <ProFormCaptcha
          name="captcha"
          phoneName="phone"
          label={i18n.t('auth.verificationCode') || 'Code'}
          required={true}
          {onGetCaptcha}
        />
      {:else if resolvedTabs.length > 0 && currentTab === 'qr'}
        <div class="flex flex-col items-center justify-center gap-3 py-4" data-login-qr-panel>
          <QRCode value={qrCodeValue} status={qrCodeStatus} {...definedOptions({ onRefresh: onRefreshQrCode })} size={160} />
          <p class="text-center text-xs text-muted-foreground">
            {componentText(i18n, i18n.locale, 'login.qrHint')}
          </p>
        </div>
      {:else}
        <ProFormText
          name="username"
          label={i18n.t('auth.usernameOrEmail')}
          placeholder={i18n.t('auth.usernameOrEmail')}
          required={true}
        />
        <ProFormPassword
          name="password"
          label={i18n.t('auth.password')}
          placeholder={i18n.t('auth.password')}
          required={true}
        />
      {/if}
      {#if showSliderCaptcha && !children}
        <ProFormFieldShell
          name="captchaVerified"
          label={i18n.t('captcha.title') || 'Verification'}
          value={captchaVerified}
          rules={[{
            validator: (val) => (val ? undefined : (i18n.t('captcha.required') || 'Please complete slider verification')),
          }]}
        >
          {#snippet children({ disabled: fieldDisabled })}
            <SliderCaptcha
              width={296}
              height={128}
              {...sliderCaptchaProps}
              disabled={fieldDisabled || Boolean(sliderCaptchaProps?.disabled)}
              bind:verified={captchaVerified}
              onsuccess={(result) => {
                captchaVerified = true;
                formApi?.setFieldValue('captchaVerified', true);
                sliderCaptchaProps?.onsuccess?.(result);
                onSliderCaptchaSuccess?.(result);
              }}
              onverify={(ok) => {
                captchaVerified = ok;
                formApi?.setFieldValue('captchaVerified', ok);
                sliderCaptchaProps?.onverify?.(ok);
              }}
            />
          {/snippet}
        </ProFormFieldShell>
      {/if}
    </ProForm>
  </div>

  {#if providers.length > 0}
    <div class="mt-5 space-y-2 border-t border-border/60 pt-4" data-login-oauth-providers>
      <div class="flex flex-wrap items-center justify-center gap-2">
        {#each providers as provider (provider.key)}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || provider.disabled}
            data-oauth-provider={provider.key}
            onclick={() => {
              void provider.onClick?.();
              void onOAuthLogin?.(provider.key);
            }}
          >
            {#if typeof provider.icon === 'function'}
              {@render provider.icon()}
            {:else if typeof provider.icon === 'string'}
              <span>{provider.icon}</span>
            {/if}
            <span>{provider.label}</span>
          </Button>
        {/each}
      </div>
    </div>
  {/if}

  {#if actions}
    <div class="mt-5 border-t border-border/60 pt-4" data-login-form-actions>
      {@render actions()}
    </div>
  {/if}
</div>
