<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { captureAdminContext, useLogin } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { Label } from './ui/label/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import * as Alert from './ui/alert/index.js';
  import AuthPageShell from './AuthPageShell.svelte';
  import PasswordInput from './PasswordInput.svelte';
  import Carousel from './Carousel.svelte';
  import { Separator } from './ui/separator/index.js';
  import SliderCaptcha from './SliderCaptcha.svelte';
  import MediaThumbnail from './content/MediaThumbnail.svelte';
  import { Select } from './ui/select/index.js';
  import { componentText } from './component-messages.js';
  import { User, Loader2, AlertCircle, Smartphone, QrCode, Building2 } from '@lucide/svelte';

  const i18n = useTranslation();

  export interface SocialProvider {
    name: string;
    icon?: string;
    onClick: () => void | Promise<void>;
  }

  export type LoginMode = 'account' | 'phone' | 'qrcode';

  let {
    title = 'Admin',
    onSuccess,
    socialProviders = [],
    defaultIdentifier = '',
    defaultPassword = '',
    loginHint,
    identifierLabel,
    identifierPlaceholder,
    passwordLabel,
    loginButtonLabel,
    modes = ['account'],
    activeMode = $bindable<LoginMode | undefined>(undefined),
    layout = 'centered',
    brandTitle,
    brandDescription,
    showRememberMe = false,
    rememberMe = $bindable(false),
    forgotPasswordHref,
    registerHref,
    onSendCode,
    codeCooldownSeconds = 60,
    onPhoneLogin,
    captcha,
    qrContent,
    enableSliderCaptcha = false,
    tenants = [],
    selectedTenant = $bindable<string | undefined>(undefined),
    banners = [],
    hero,
  }: {
    title?: string;
    onSuccess?: () => void;
    socialProviders?: SocialProvider[];
    defaultIdentifier?: string;
    defaultPassword?: string;
    loginHint?: string;
    identifierLabel?: string;
    identifierPlaceholder?: string;
    passwordLabel?: string;
    loginButtonLabel?: string;
    modes?: readonly LoginMode[];
    activeMode?: LoginMode;
    layout?: 'centered' | 'split';
    brandTitle?: string;
    brandDescription?: string;
    showRememberMe?: boolean;
    rememberMe?: boolean;
    forgotPasswordHref?: string;
    registerHref?: string;
    onSendCode?: (phone: string) => Promise<void> | void;
    codeCooldownSeconds?: number;
    onPhoneLogin?: (payload: { phone: string; code: string; rememberMe: boolean }) => Promise<void> | void;
    captcha?: Snippet;
    qrContent?: Snippet;
    enableSliderCaptcha?: boolean;
    tenants?: ReadonlyArray<{ id: string; name: string; label?: string }>;
    selectedTenant?: string | undefined;
    banners?: ReadonlyArray<{ title: string; subtitle?: string; badge?: string; image?: string }>;
    hero?: Snippet;
  } = $props();

  const adminContext = captureAdminContext();
  const login = useLogin({ successNotification: false, errorMessage: false });
  const authProvider = $derived(adminContext.authProvider);

  function getInitialIdentifier() {
    return defaultIdentifier;
  }

  function getInitialPassword() {
    return defaultPassword;
  }

  let identifier = $state(getInitialIdentifier());
  let password = $state(getInitialPassword());
  let phone = $state('');
  let otpCode = $state('');
  let cooldown = $state(0);
  let sendingCode = $state(false);
  let phoneSubmitting = $state(false);
  let error = $state('');
  let sliderCaptchaVerified = $state(false);
  let internalMode = $state<LoginMode>(untrack(() => modes[0] ?? 'account'));
  const resolvedTenant = $derived(selectedTenant ?? tenants[0]?.id);
  const currentMode = $derived(activeMode ?? internalMode);

  let cooldownTimer: ReturnType<typeof setInterval> | null = null;
  onDestroy(() => {
    if (cooldownTimer !== null) clearInterval(cooldownTimer);
  });

  function selectMode(mode: LoginMode) {
    error = '';
    internalMode = mode;
    if (activeMode !== undefined) activeMode = mode;
  }

  async function handleSendCode() {
    if (cooldown > 0 || sendingCode) return;
    if (!phone.trim()) {
      error = componentText(i18n, i18n.locale, 'login.phonePlaceholder');
      return;
    }
    error = '';
    sendingCode = true;
    try {
      await onSendCode?.(phone.trim());
      cooldown = Math.max(1, codeCooldownSeconds);
      if (cooldownTimer !== null) clearInterval(cooldownTimer);
      cooldownTimer = setInterval(() => {
        cooldown = Math.max(0, cooldown - 1);
        if (cooldown === 0 && cooldownTimer !== null) {
          clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
      }, 1000);
    } catch (err) {
      error = err instanceof Error ? err.message : i18n.t('common.operationFailed');
    } finally {
      sendingCode = false;
    }
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();
    error = '';

    if (enableSliderCaptcha && !sliderCaptchaVerified) {
      error = 'Please complete the slider verification first.';
      return;
    }

    if (currentMode === 'phone') {
      if (!phone.trim()) { error = componentText(i18n, i18n.locale, 'login.phonePlaceholder'); return; }
      if (!otpCode.trim()) { error = componentText(i18n, i18n.locale, 'login.codePlaceholder'); return; }
      phoneSubmitting = true;
      try {
        if (onPhoneLogin) {
          await onPhoneLogin({ phone: phone.trim(), code: otpCode.trim(), rememberMe });
          onSuccess?.();
        } else {
          const result = await login.mutate({ username: phone.trim(), password: otpCode.trim() });
          if (result.success) onSuccess?.();
          else error = i18n.t('common.loginFailed');
        }
      } finally {
        phoneSubmitting = false;
      }
      return;
    }

    if (!identifier) { error = i18n.t('auth.usernameOrEmailRequired'); return; }
    if (!password) { error = i18n.t('auth.passwordRequired'); return; }

    const result = await login.mutate({
      email: identifier,
      username: identifier,
      password,
      ...(resolvedTenant ? { tenantId: resolvedTenant } : {}),
    });
    if (result.success) {
      onSuccess?.();
    } else {
      error = i18n.t('common.loginFailed');
    }
  }
</script>

{#snippet footer()}
  {#if registerHref}
    <div class="flex items-center justify-center gap-1.5">
      <span class="text-sm text-muted-foreground">{i18n.t('auth.noAccount')}</span>
      <a href={registerHref} class="text-sm font-semibold text-primary hover:underline">
        {componentText(i18n, i18n.locale, 'login.register')}
      </a>
    </div>
  {:else if authProvider?.register}
    <div class="flex items-center justify-center gap-1.5"><span class="text-sm text-muted-foreground">{i18n.t('auth.noAccount')}</span><Button variant="link" class="h-auto p-0 text-sm font-semibold" onclick={() => adminContext.navigate('/register')}>{i18n.t('auth.register')}</Button></div>
  {/if}
{/snippet}

{#snippet authBody()}
  <AuthPageShell brand={title} title={i18n.t('auth.welcomeBack')} description={i18n.t('auth.welcomeMessage')} showAside={false} {footer}>
    {#if modes.length > 1}
      <div role="tablist" aria-label={i18n.t('auth.login')} class="mb-5 grid gap-1 rounded-md bg-muted p-1" style={`grid-template-columns: repeat(${modes.length}, minmax(0, 1fr));`}>
        {#each modes as mode (mode)}
          <button
            type="button"
            role="tab"
            data-login-tab={mode}
            aria-selected={currentMode === mode}
            class="rounded-sm px-2 py-1.5 text-xs font-medium transition-colors {currentMode === mode ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}"
            onclick={() => selectMode(mode)}
          >
            {mode === 'phone'
              ? componentText(i18n, i18n.locale, 'login.phoneTab')
              : mode === 'qrcode'
                ? componentText(i18n, i18n.locale, 'login.qrTab')
                : componentText(i18n, i18n.locale, 'login.accountTab')}
          </button>
        {/each}
      </div>
    {/if}

    {#if loginHint || defaultIdentifier || defaultPassword}
      <aside data-svadmin-demo-credentials class="mb-5 rounded-md border border-border bg-muted/35 p-3 [.layout-clean-flat_&]:mb-6 [.layout-clean-flat_&]:grid [.layout-clean-flat_&]:gap-2 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:px-0 [.layout-clean-flat_&]:pt-0 [.layout-clean-flat_&]:pb-4 [.layout-clean-flat_&]:shadow-none">
        {#if loginHint}
          <p class="text-sm font-medium text-foreground">{loginHint}</p>
        {/if}
        <dl class="mt-3 grid gap-2 sm:grid-cols-2 [.layout-clean-flat_&]:gap-x-4 [.layout-clean-flat_&]:gap-y-3 max-sm:[.layout-clean-flat_&]:grid-cols-1">
          {#if defaultIdentifier}
            <div class="rounded-md border border-border bg-background px-3 py-2 [.layout-clean-flat_&]:min-w-0 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:p-0 [.layout-clean-flat_&]:shadow-none">
              <dt class="text-xs font-medium text-muted-foreground [.layout-clean-flat_&]:leading-[1.35] [.layout-clean-flat_&]:tracking-normal [.layout-clean-flat_&]:normal-case">{i18n.t('auth.usernameOrEmail')}</dt>
              <dd class="mt-1 truncate font-mono text-sm text-foreground [.layout-clean-flat_&]:mt-1.5 [.layout-clean-flat_&]:font-semibold [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{defaultIdentifier}</dd>
            </div>
          {/if}
          {#if defaultPassword}
            <div class="rounded-md border border-border bg-background px-3 py-2 [.layout-clean-flat_&]:min-w-0 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:p-0 [.layout-clean-flat_&]:shadow-none">
              <dt class="text-xs font-medium text-muted-foreground [.layout-clean-flat_&]:leading-[1.35] [.layout-clean-flat_&]:tracking-normal [.layout-clean-flat_&]:normal-case">{i18n.t('auth.password')}</dt>
              <dd class="mt-1 font-mono text-sm text-foreground [.layout-clean-flat_&]:mt-1.5 [.layout-clean-flat_&]:font-semibold [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{defaultPassword}</dd>
            </div>
          {/if}
        </dl>
      </aside>
    {/if}

    {#if currentMode === 'qrcode'}
      <div class="flex flex-col items-center justify-center gap-4 py-6 text-center" data-svadmin-login-qr>
        {#if qrContent}
          {@render qrContent()}
        {:else}
          <div class="flex h-36 w-36 items-center justify-center rounded-lg border border-border bg-muted/40">
            <QrCode class="h-20 w-20 text-foreground" />
          </div>
        {/if}
        <p class="text-xs text-muted-foreground">{componentText(i18n, i18n.locale, 'login.qrHint')}</p>
      </div>
    {:else}
      <form onsubmit={handleSubmit} class="space-y-5 [&_button]:scroll-my-2 [&_input]:scroll-my-2" data-svadmin-login-form>
        {#if error}
          <Alert.Root variant="destructive" id="login-error" data-svadmin-login-error aria-live="assertive">
            <AlertCircle class="h-4 w-4" />
            <Alert.Description class="text-sm font-medium">{error}</Alert.Description>
          </Alert.Root>
        {/if}

        {#if tenants.length > 0}
          <div class="space-y-1.5" data-svadmin-login-tenants>
            <Label for="login-tenant" class="inline-flex items-center gap-1.5 text-xs">
              <Building2 class="h-3.5 w-3.5 text-muted-foreground" />
              <span>Tenant / Workspace</span>
            </Label>
            <Select
              id="login-tenant"
              data-svadmin-login-tenant-select
              value={resolvedTenant ?? ''}
              onchange={(e) => { selectedTenant = (e.target as HTMLSelectElement).value; }}
            >
              {#each tenants as t (t.id)}
                <option value={t.id}>{t.label ?? t.name}</option>
              {/each}
            </Select>
          </div>
        {/if}

        {#if currentMode === 'phone'}
          <div class="space-y-2">
            <Label for="login-phone">{componentText(i18n, i18n.locale, 'login.phoneLabel')}</Label>
            <div class="relative block min-w-0">
              <Smartphone class="pointer-events-none absolute top-1/2 inset-inline-start-3 z-[1] size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="login-phone"
                data-svadmin-login-phone
                type="tel"
                placeholder={componentText(i18n, i18n.locale, 'login.phonePlaceholder')}
                bind:value={phone}
                class="ps-9"
              />
            </div>
          </div>
          <div class="space-y-2">
            <Label for="login-otp">{componentText(i18n, i18n.locale, 'login.codeLabel')}</Label>
            <div class="flex items-center gap-2">
              <Input
                id="login-otp"
                data-svadmin-login-otp
                type="text"
                placeholder={componentText(i18n, i18n.locale, 'login.codePlaceholder')}
                bind:value={otpCode}
                class="flex-1"
              />
              <Button type="button" variant="outline" size="sm" data-svadmin-send-otp disabled={cooldown > 0 || sendingCode} onclick={handleSendCode}>
                {cooldown > 0
                  ? componentText(i18n, i18n.locale, 'login.resendAfter').replace('{seconds}', String(cooldown))
                  : componentText(i18n, i18n.locale, 'login.sendCode')}
              </Button>
            </div>
          </div>
        {:else}
          <div class="space-y-2">
            <Label for="login-identifier">
              {identifierLabel ?? i18n.t('auth.usernameOrEmail')}
            </Label>
            <div class="relative block min-w-0" data-svadmin-login-identifier-field>
              <User class="pointer-events-none absolute top-1/2 inset-inline-start-3 z-[1] size-4 -translate-y-1/2 text-muted-foreground" data-svadmin-auth-input-icon aria-hidden="true" />
              <Input
                id="login-identifier"
                data-svadmin-login-identifier
                type="text"
                placeholder={identifierPlaceholder ?? i18n.t('auth.identifierPlaceholder')}
                bind:value={identifier}
                class="ps-9"
                autocomplete="username"
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? 'login-error' : undefined}
              />
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <Label for="login-password">
                {passwordLabel ?? i18n.t('auth.password')}
              </Label>
              {#if forgotPasswordHref}
                <a href={forgotPasswordHref} class="text-xs font-medium text-primary hover:underline">
                  {componentText(i18n, i18n.locale, 'login.forgotPassword')}
                </a>
              {:else if authProvider?.forgotPassword}
                <Button variant="link" class="h-auto p-0 text-xs font-medium" onclick={() => adminContext.navigate('/forgot-password')}>
                  {i18n.t('auth.forgotPasswordLink')}
                </Button>
              {/if}
            </div>
            <PasswordInput
              id="login-password"
              label={passwordLabel ?? i18n.t('auth.password')}
              showLabel={false}
              bind:value={password}
              autocomplete="current-password"
              ariaInvalid={error ? 'true' : undefined}
              ariaDescribedby={error ? 'login-error' : undefined}
            />
          </div>
        {/if}

        {#if captcha}
          <div class="pt-1" data-svadmin-login-captcha>
            {@render captcha()}
          </div>
        {:else if enableSliderCaptcha}
          <div class="pt-1" data-svadmin-login-captcha>
            <SliderCaptcha bind:verified={sliderCaptchaVerified} />
          </div>
        {/if}

        {#if showRememberMe}
          <label class="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <Checkbox bind:checked={rememberMe} aria-label={componentText(i18n, i18n.locale, 'login.rememberMe')} />
            <span>{componentText(i18n, i18n.locale, 'login.rememberMe')}</span>
          </label>
        {/if}

        <Button type="submit" data-svadmin-login-submit class="h-10 w-full" disabled={login.isLoading || phoneSubmitting} aria-busy={login.isLoading || phoneSubmitting}>
          {#if login.isLoading || phoneSubmitting}
            <Loader2 class="h-5 w-5 animate-spin me-2" />
          {/if}
          {loginButtonLabel ?? i18n.t('auth.loginButton')}
        </Button>
      </form>
    {/if}

    {#if socialProviders.length > 0}
      <div class="relative my-6">
        <Separator />
        <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-4 text-xs font-medium text-muted-foreground">
          {i18n.t('auth.orContinueWith')}
        </span>
      </div>

      <div class="grid gap-3" class:grid-cols-2={socialProviders.length >= 2}>
        {#each socialProviders as provider (provider.name)}
          <Button
            variant="outline"
            class="h-10 w-full"
            onclick={provider.onClick}
          >
            {#if provider.icon}
              <span class="me-2 text-lg">{provider.icon}</span>
            {/if}
            {provider.name}
          </Button>
        {/each}
      </div>
    {/if}
  </AuthPageShell>
{/snippet}

<div
  data-svadmin-login-page
  data-login-layout={layout}
  class={layout === 'split' ? 'svadmin-login-shell--split grid min-h-screen lg:grid-cols-[minmax(20rem,0.88fr)_minmax(0,1.12fr)]' : undefined}
>
  {#if layout === 'split'}
    <aside data-svadmin-login-brand class="svadmin-login-brand max-lg:[display:none] flex-col justify-between border-e border-border bg-muted/50 p-10 text-foreground lg:flex">
      {#if hero}
        {@render hero()}
      {:else}
        <div class="text-lg font-semibold">{brandTitle ?? title}</div>
        {#if banners.length > 0}
          <div class="my-6" data-svadmin-login-banners>
            <Carousel count={banners.length} autoPlay={true} interval={4500} indicatorType="dot">
              {#snippet children(idx)}
                {@const banner = banners[idx]}
                {#if banner}
                  <div class="rounded-lg border border-border bg-card p-6 text-card-foreground space-y-2">
                    {#if banner.image}
                      <MediaThumbnail src={banner.image} alt={banner.title} title={banner.title} fit="cover" size="full" showOverlay={false} class="h-40 w-full rounded-md" />
                    {/if}
                    <h3 class="text-base font-semibold">{banner.title}</h3>
                    {#if banner.subtitle}
                      <p class="text-sm text-muted-foreground">{banner.subtitle}</p>
                    {/if}
                  </div>
                {/if}
              {/snippet}
            </Carousel>
          </div>
        {:else}
          <div class="space-y-3">
            <h2 class="text-2xl font-bold tracking-tight">{brandTitle ?? title}</h2>
            {#if brandDescription}
              <p class="text-sm text-muted-foreground max-w-md">{brandDescription}</p>
            {/if}
          </div>
        {/if}
        <div class="text-xs text-muted-foreground">© {new Date().getFullYear()} {brandTitle ?? title}</div>
      {/if}
    </aside>
  {/if}
  <div>
    {@render authBody()}
  </div>
</div>
