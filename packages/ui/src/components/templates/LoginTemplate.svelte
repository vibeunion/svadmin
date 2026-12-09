<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { AlertCircle, Loader2, ShieldCheck, Smartphone, User } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import { Checkbox } from '../ui/checkbox/index.js';
  import { Input } from '../ui/input/index.js';
  import { Label } from '../ui/label/index.js';
  import { Separator } from '../ui/separator/index.js';
  import * as Alert from '../ui/alert/index.js';
  import PasswordInput from '../PasswordInput.svelte';
  import SliderCaptcha from '../SliderCaptcha.svelte';
  import SvadminLogo from '../SvadminLogo.svelte';
  import { componentText } from '../component-messages.js';
  import { cn } from '../../utils.js';

  export type LoginTemplateMode = 'account' | 'phone';

  export interface LoginTemplateSocialProvider {
    name: string;
    icon?: string;
    onClick: () => void | Promise<void>;
  }

  export interface LoginTemplateSubmitPayload {
    mode: LoginTemplateMode;
    identifier?: string;
    password?: string;
    phone?: string;
    code?: string;
    rememberMe: boolean;
  }

  export interface LoginTemplateProps {
    layout?: 'split' | 'centered';
    brandTitle?: string;
    brandDescription?: string;
    title?: string;
    subtitle?: string;
    modes?: readonly LoginTemplateMode[];
    activeMode?: LoginTemplateMode;
    defaultIdentifier?: string;
    defaultPassword?: string;
    loginHint?: string;
    demoCredentials?: {
      identifier?: string;
      password?: string;
      hint?: string;
    };
    showRememberMe?: boolean;
    rememberMe?: boolean;
    forgotPasswordHref?: string;
    registerHref?: string;
    onForgotPassword?: () => void;
    onRegister?: () => void;
    enableSliderCaptcha?: boolean;
    captcha?: Snippet;
    codeCooldownSeconds?: number;
    onSendCode?: (phone: string) => void | Promise<void>;
    onsubmit?: (payload: LoginTemplateSubmitPayload) => void | Promise<void>;
    socialProviders?: readonly LoginTemplateSocialProvider[];
    submitting?: boolean;
    error?: string;
    hero?: Snippet;
    footer?: Snippet;
    brandMark?: Snippet;
    class?: string;
  }

  let {
    layout = 'split',
    brandTitle = 'SVAdmin',
    brandDescription,
    title,
    subtitle,
    modes = ['account', 'phone'],
    activeMode = $bindable<LoginTemplateMode>('account'),
    defaultIdentifier = '',
    defaultPassword = '',
    loginHint,
    demoCredentials,
    showRememberMe = true,
    rememberMe = $bindable(false),
    forgotPasswordHref,
    registerHref,
    onForgotPassword,
    onRegister,
    enableSliderCaptcha = false,
    captcha,
    codeCooldownSeconds = 60,
    onSendCode,
    onsubmit,
    socialProviders = [],
    submitting = false,
    error: externalError = '',
    hero,
    footer,
    brandMark,
    class: className = '',
  }: LoginTemplateProps = $props();

  const i18n = useTranslation();

  let identifier = $state(untrack(() => demoCredentials?.identifier ?? defaultIdentifier));
  let password = $state(untrack(() => demoCredentials?.password ?? defaultPassword));
  let phone = $state('');
  let otpCode = $state('');
  let cooldown = $state(0);
  let sendingCode = $state(false);
  let internalSubmitting = $state(false);
  let internalError = $state('');
  let captchaVerified = $state(false);
  let cooldownTimer: ReturnType<typeof setInterval> | null = null;

  onDestroy(() => {
    if (cooldownTimer !== null) clearInterval(cooldownTimer);
  });

  const resolvedMode = $derived<LoginTemplateMode>(modes.includes(activeMode) ? activeMode : (modes[0] ?? 'account'));
  const resolvedError = $derived(externalError || internalError);
  const isBusy = $derived(submitting || internalSubmitting);
  const demoId = $derived(demoCredentials?.identifier ?? defaultIdentifier);
  const demoPass = $derived(demoCredentials?.password ?? defaultPassword);
  const demoHintText = $derived(demoCredentials?.hint ?? loginHint);
  const hasDemoBox = $derived(Boolean(demoHintText || demoId || demoPass));

  const headingText = $derived(title ?? componentText(i18n, i18n.locale, 'login.title'));
  const subtitleText = $derived(subtitle ?? componentText(i18n, i18n.locale, 'login.subtitle'));

  function fillDemoCredentials(): void {
    activeMode = 'account';
    if (demoId) identifier = demoId;
    if (demoPass) password = demoPass;
    internalError = '';
  }

  async function handleSendCode(): Promise<void> {
    if (cooldown > 0 || sendingCode) return;
    if (!phone.trim()) {
      internalError = componentText(i18n, i18n.locale, 'login.phoneRequired');
      return;
    }
    internalError = '';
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
      internalError = err instanceof Error ? err.message : componentText(i18n, i18n.locale, 'common.error');
    } finally {
      sendingCode = false;
    }
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    internalError = '';

    if (enableSliderCaptcha && !captchaVerified) {
      internalError = componentText(i18n, i18n.locale, 'login.captchaRequired');
      return;
    }

    if (resolvedMode === 'phone') {
      if (!phone.trim()) {
        internalError = componentText(i18n, i18n.locale, 'login.phoneRequired');
        return;
      }
      if (!otpCode.trim()) {
        internalError = componentText(i18n, i18n.locale, 'login.codeRequired');
        return;
      }
      internalSubmitting = true;
      try {
        await onsubmit?.({ mode: 'phone', phone: phone.trim(), code: otpCode.trim(), rememberMe });
      } catch (err) {
        internalError = err instanceof Error ? err.message : componentText(i18n, i18n.locale, 'common.error');
      } finally {
        internalSubmitting = false;
      }
      return;
    }

    if (!identifier.trim()) {
      internalError = componentText(i18n, i18n.locale, 'login.identifierRequired');
      return;
    }
    if (!password) {
      internalError = componentText(i18n, i18n.locale, 'login.passwordRequired');
      return;
    }

    internalSubmitting = true;
    try {
      await onsubmit?.({ mode: 'account', identifier: identifier.trim(), password, rememberMe });
    } catch (err) {
      internalError = err instanceof Error ? err.message : componentText(i18n, i18n.locale, 'common.error');
    } finally {
      internalSubmitting = false;
    }
  }
</script>

<div
  data-svadmin-component="LoginTemplate"
  data-svadmin-page="login"
  data-login-layout={layout}
  class={cn(
    'bg-muted/20 text-foreground',
    layout === 'split'
      ? 'grid min-h-screen lg:grid-cols-[minmax(19rem,0.85fr)_minmax(0,1.15fr)]'
      : 'flex min-h-screen flex-col items-center justify-center p-4 sm:p-6',
    className,
  )}
>
  {#if layout === 'split'}
    <aside
      data-svadmin-login-brand
      class="hidden border-e border-border bg-card p-10 lg:flex lg:flex-col lg:justify-between xl:p-12"
    >
      {#if hero}
        {@render hero()}
      {:else}
        <div class="flex items-center gap-3">
          {#if brandMark}
            {@render brandMark()}
          {:else}
            <SvadminLogo size={38} />
          {/if}
          <span class="text-lg font-semibold text-foreground">{brandTitle}</span>
        </div>
        <div class="max-w-sm space-y-3">
          <h2 class="text-2xl font-semibold tracking-tight text-foreground">{brandTitle}</h2>
          {#if brandDescription}
            <p class="text-sm leading-6 text-muted-foreground">{brandDescription}</p>
          {/if}
        </div>
        <p class="text-xs text-muted-foreground">{brandTitle}</p>
      {/if}
    </aside>
  {/if}

  <div class={cn('flex items-center justify-center p-5 sm:p-8', layout === 'centered' && 'w-full max-w-md p-0')}>
    <div class="w-full max-w-md space-y-5">
      <div class={cn('flex items-center gap-2.5', layout === 'split' ? 'lg:hidden' : 'justify-center')}>
        {#if brandMark}
          {@render brandMark()}
        {:else}
          <SvadminLogo size={32} />
        {/if}
        <span class="text-base font-semibold text-foreground">{brandTitle}</span>
      </div>

      <section class="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-7" data-svadmin-login-card>
        <header class="mb-5 space-y-1.5">
          <h1 class="text-xl font-semibold tracking-tight text-foreground">{headingText}</h1>
          {#if subtitleText}
            <p class="text-sm text-muted-foreground">{subtitleText}</p>
          {/if}
        </header>

        {#if modes.length > 1}
          <div
            role="tablist"
            aria-label={headingText}
            class="mb-5 grid gap-1 rounded-md bg-muted p-1"
            style={`grid-template-columns: repeat(${modes.length}, minmax(0, 1fr));`}
          >
            {#each modes as mode (mode)}
              <button
                type="button"
                role="tab"
                data-login-tab={mode}
                aria-selected={resolvedMode === mode}
                class={cn(
                  'rounded-sm px-2 py-1.5 text-xs font-medium transition-colors',
                  resolvedMode === mode
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                onclick={() => {
                  activeMode = mode;
                  internalError = '';
                }}
              >
                {mode === 'phone'
                  ? componentText(i18n, i18n.locale, 'login.phoneTab')
                  : componentText(i18n, i18n.locale, 'login.accountTab')}
              </button>
            {/each}
          </div>
        {/if}

        {#if hasDemoBox}
          <aside class="mb-5 rounded-md border border-border bg-muted/35 p-3" data-svadmin-demo-credentials>
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                <ShieldCheck class="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {componentText(i18n, i18n.locale, 'login.demoHintTitle')}
              </span>
              {#if demoId || demoPass}
                <Button type="button" variant="ghost" size="sm" class="h-6 px-2 text-xs text-primary" onclick={fillDemoCredentials}>
                  {componentText(i18n, i18n.locale, 'login.fillDemo')}
                </Button>
              {/if}
            </div>
            {#if demoHintText}
              <p class="mt-1 text-xs text-muted-foreground">{demoHintText}</p>
            {/if}
            {#if demoId || demoPass}
              <dl class="mt-2 grid gap-2 sm:grid-cols-2">
                {#if demoId}
                  <div class="rounded border border-border bg-background px-2.5 py-1.5">
                    <dt class="text-xs text-muted-foreground">{componentText(i18n, i18n.locale, 'login.identifierLabel')}</dt>
                    <dd class="truncate font-mono text-xs text-foreground">{demoId}</dd>
                  </div>
                {/if}
                {#if demoPass}
                  <div class="rounded border border-border bg-background px-2.5 py-1.5">
                    <dt class="text-xs text-muted-foreground">{componentText(i18n, i18n.locale, 'login.passwordLabel')}</dt>
                    <dd class="truncate font-mono text-xs text-foreground">{demoPass}</dd>
                  </div>
                {/if}
              </dl>
            {/if}
          </aside>
        {/if}

        <form onsubmit={handleSubmit} class="space-y-4" data-svadmin-login-form>
          {#if resolvedError}
            <Alert.Root variant="destructive" data-svadmin-login-error aria-live="assertive">
              <AlertCircle class="h-4 w-4" />
              <Alert.Description class="text-xs font-medium">{resolvedError}</Alert.Description>
            </Alert.Root>
          {/if}

          {#if resolvedMode === 'phone'}
            <div class="space-y-1.5">
              <Label for="tpl-login-phone">{componentText(i18n, i18n.locale, 'login.phoneLabel')}</Label>
              <div class="relative flex items-center">
                <Smartphone class="pointer-events-none absolute start-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="tpl-login-phone"
                  type="tel"
                  bind:value={phone}
                  placeholder={componentText(i18n, i18n.locale, 'login.phonePlaceholder')}
                  class="ps-9"
                />
              </div>
            </div>
            <div class="space-y-1.5">
              <Label for="tpl-login-code">{componentText(i18n, i18n.locale, 'login.codeLabel')}</Label>
              <div class="flex items-center gap-2">
                <Input
                  id="tpl-login-code"
                  type="text"
                  bind:value={otpCode}
                  placeholder={componentText(i18n, i18n.locale, 'login.codePlaceholder')}
                  class="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={cooldown > 0 || sendingCode}
                  onclick={handleSendCode}
                >
                  {cooldown > 0
                    ? componentText(i18n, i18n.locale, 'login.resendAfter').replace('{seconds}', String(cooldown))
                    : componentText(i18n, i18n.locale, 'login.sendCode')}
                </Button>
              </div>
            </div>
          {:else}
            <div class="space-y-1.5">
              <Label for="tpl-login-identifier">{componentText(i18n, i18n.locale, 'login.identifierLabel')}</Label>
              <div class="relative flex items-center">
                <User class="pointer-events-none absolute start-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="tpl-login-identifier"
                  type="text"
                  bind:value={identifier}
                  placeholder={componentText(i18n, i18n.locale, 'login.identifierPlaceholder')}
                  autocomplete="username"
                  class="ps-9"
                />
              </div>
            </div>
            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <Label for="tpl-login-password">{componentText(i18n, i18n.locale, 'login.passwordLabel')}</Label>
                {#if forgotPasswordHref}
                  <a href={forgotPasswordHref} class="text-xs font-medium text-primary hover:underline">
                    {componentText(i18n, i18n.locale, 'login.forgotPassword')}
                  </a>
                {:else if onForgotPassword}
                  <button type="button" class="text-xs font-medium text-primary hover:underline" onclick={onForgotPassword}>
                    {componentText(i18n, i18n.locale, 'login.forgotPassword')}
                  </button>
                {/if}
              </div>
              <PasswordInput
                id="tpl-login-password"
                label={componentText(i18n, i18n.locale, 'login.passwordLabel')}
                showLabel={false}
                placeholder={componentText(i18n, i18n.locale, 'login.passwordPlaceholder')}
                bind:value={password}
                autocomplete="current-password"
              />
            </div>
          {/if}

          {#if captcha}
            <div data-svadmin-login-captcha>{@render captcha()}</div>
          {:else if enableSliderCaptcha}
            <div data-svadmin-login-captcha>
              <SliderCaptcha bind:verified={captchaVerified} />
            </div>
          {/if}

          {#if showRememberMe}
            <label class="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox bind:checked={rememberMe} aria-label={componentText(i18n, i18n.locale, 'login.rememberMe')} />
              <span>{componentText(i18n, i18n.locale, 'login.rememberMe')}</span>
            </label>
          {/if}

          <Button type="submit" class="h-10 w-full" disabled={isBusy} aria-busy={isBusy}>
            {#if isBusy}
              <Loader2 class="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
              {componentText(i18n, i18n.locale, 'login.submitting')}
            {:else}
              {componentText(i18n, i18n.locale, 'login.submit')}
            {/if}
          </Button>
        </form>

        {#if socialProviders.length > 0}
          <div class="relative my-5">
            <Separator />
            <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs text-muted-foreground">
              {componentText(i18n, i18n.locale, 'login.orContinueWith')}
            </span>
          </div>
          <div class="grid gap-2 sm:grid-cols-2">
            {#each socialProviders as provider (provider.name)}
              <Button type="button" variant="outline" class="w-full" onclick={provider.onClick}>
                {#if provider.icon}<span class="me-2">{provider.icon}</span>{/if}
                {provider.name}
              </Button>
            {/each}
          </div>
        {/if}
      </section>

      {#if footer}
        <div class="text-center text-xs text-muted-foreground" data-svadmin-login-footer>{@render footer()}</div>
      {:else if registerHref || onRegister}
        <div class="flex items-center justify-center gap-1.5 text-xs text-muted-foreground" data-svadmin-login-footer>
          <span>{componentText(i18n, i18n.locale, 'login.noAccount')}</span>
          {#if registerHref}
            <a href={registerHref} class="font-medium text-primary hover:underline">
              {componentText(i18n, i18n.locale, 'login.register')}
            </a>
          {:else if onRegister}
            <button type="button" class="font-medium text-primary hover:underline" onclick={onRegister}>
              {componentText(i18n, i18n.locale, 'login.register')}
            </button>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
