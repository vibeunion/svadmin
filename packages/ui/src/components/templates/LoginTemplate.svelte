<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, Smartphone, User } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import { Checkbox } from '../ui/checkbox/index.js';
  import { Input } from '../ui/input/index.js';
  import { Label } from '../ui/label/index.js';
  import { Separator } from '../ui/separator/index.js';
  import * as Alert from '../ui/alert/index.js';
  import PasswordInput from '../PasswordInput.svelte';
  import QRCode, { type QRCodeStatus } from '../QRCode.svelte';
  import SliderCaptcha from '../SliderCaptcha.svelte';
  import SvadminLogo from '../SvadminLogo.svelte';
  import { componentText } from '../component-messages.js';
  import { cn } from '../../utils.js';

  export type LoginTemplateMode = 'account' | 'phone' | 'qr';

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

  export interface LoginHeroSlide {
    title: string;
    description: string;
  }

  export interface LoginTemplateProps {
    layout?: 'split' | 'centered';
    heroTheme?: 'light' | 'dark-carousel';
    heroSlides?: readonly LoginHeroSlide[];
    brandTitle?: string;
    brandDescription?: string;
    brandTagline?: string;
    highlights?: readonly string[];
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
    qrCodeValue?: string;
    qrCodeStatus?: QRCodeStatus;
    onRefreshQrCode?: () => void;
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
    heroTheme = 'light',
    heroSlides,
    brandTitle = 'SVAdmin',
    brandDescription,
    brandTagline,
    highlights,
    title,
    subtitle,
    modes = ['account', 'phone', 'qr'],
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
    qrCodeValue = 'svadmin://login-session',
    qrCodeStatus = 'active',
    onRefreshQrCode,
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
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  let identifier = $state(untrack(() => demoCredentials?.identifier ?? defaultIdentifier));
  let password = $state(untrack(() => demoCredentials?.password ?? defaultPassword));
  let phone = $state('');
  let otpCode = $state('');
  let cooldown = $state(0);
  let sendingCode = $state(false);
  let internalSubmitting = $state(false);
  let internalError = $state('');
  let captchaVerified = $state(false);
  let activeHeroSlide = $state(0);
  let cooldownTimer: ReturnType<typeof setInterval> | null = null;

  $effect(() => {
    if (heroTheme !== 'dark-carousel' || typeof window === 'undefined') return;
    const slideCount = heroSlides && heroSlides.length > 0 ? heroSlides.length : 3;
    if (slideCount <= 1) return;
    const timer = window.setInterval(() => {
      activeHeroSlide = (activeHeroSlide + 1) % slideCount;
    }, 4500);
    return () => window.clearInterval(timer);
  });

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
  const resolvedHighlights = $derived(
    highlights ?? (isZh
      ? ['Schema 驱动页面模板与开箱即用工作流', '多租户权限隔离、审计流与多语种支持', '零配置响应式主题与可访问性保障']
      : ['Schema-first enterprise templates & guided workflows', 'Multi-tenant RBAC, audit trails & full i18n', 'Token-governed light/dark themes & accessibility']),
  );
  const resolvedTagline = $derived(
    brandTagline ?? (isZh ? '安全可观测的企业级管理工作台 · SLA 99.95%' : 'Observable Enterprise Control Plane · SLA 99.95%'),
  );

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

    if (resolvedMode === 'qr') {
      internalSubmitting = true;
      try {
        await onsubmit?.({ mode: 'qr', rememberMe });
      } catch (err) {
        internalError = err instanceof Error ? err.message : componentText(i18n, i18n.locale, 'common.error');
      } finally {
        internalSubmitting = false;
      }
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
  data-login-hero-theme={heroTheme}
  class={cn(
    'bg-muted/20 text-foreground',
    layout === 'split'
      ? 'svadmin-login-shell--split grid min-h-screen lg:grid-cols-[minmax(20rem,0.88fr)_minmax(0,1.12fr)]'
      : 'flex min-h-screen flex-col items-center justify-center p-4 sm:p-6',
    className,
  )}
>
  {#if layout === 'split'}
    {@const slides = heroSlides && heroSlides.length > 0
      ? heroSlides
      : [
          {
            title: isZh ? '开箱即用的企业级工作台' : 'Out-of-the-box Enterprise Workspace',
            description: isZh ? '内置多标签保活、语义令牌、动态权限与可组合 Pro 组件。' : 'Multi-tab keep-alive, semantic tokens, dynamic access, and composable Pro widgets.',
          },
          {
            title: isZh ? '统一设计令牌与暗色自适应' : 'Unified Tokens & Adaptive Dark Mode',
            description: isZh ? '12 类组件级变量实时响应，零运行时样式编译开销。' : '12 component token groups updated live via pure CSS variables.',
          },
          {
            title: isZh ? '多数据源与 SSR 渐进增强' : 'Backend-Agnostic & SSR Ready',
            description: isZh ? '一套资源契约覆盖 REST、Supabase、GraphQL 与服务端降级。' : 'One resource contract across REST, Supabase, and zero-JS SSR fallback.',
          },
        ]}
    <aside
      data-svadmin-login-brand
      data-hero-theme={heroTheme}
      class={cn(
        'svadmin-login-brand max-lg:[display:none] flex-col justify-between border-e border-border p-10 lg:flex xl:p-12',
        heroTheme === 'dark-carousel'
          ? 'svadmin-login-brand--dark border-e-[var(--svadmin-menu-dark-border)] bg-[linear-gradient(160deg,var(--svadmin-menu-dark-bg)_0%,color-mix(in_srgb,var(--primary)_26%,var(--svadmin-menu-dark-bg))_100%)] text-[var(--svadmin-menu-dark-fg)]'
          : 'bg-card',
      )}
    >
      {#if hero}
        {@render hero()}
      {:else}
        <div class="flex items-center gap-3">
          {#if brandMark}
            {@render brandMark()}
          {:else}
            <SvadminLogo size={36} />
          {/if}
          <span class={cn('text-lg font-semibold', heroTheme === 'dark-carousel' ? 'svadmin-login-brand__title text-[var(--svadmin-menu-dark-fg)]' : 'text-foreground')}>{brandTitle}</span>
        </div>
        {#if heroTheme === 'dark-carousel'}
          <div class="svadmin-login-carousel max-w-sm space-y-5" data-svadmin-login-carousel>
            <div
              class="svadmin-login-carousel__visual grid gap-3 rounded-md border border-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_12%,transparent)] bg-[color-mix(in_srgb,var(--svadmin-menu-dark-surface)_78%,transparent)] p-5"
              aria-hidden="true"
            >
              <div class="svadmin-login-carousel__bar svadmin-login-carousel__bar--lg h-2 w-[72%] rounded-full bg-[var(--primary-5,var(--primary))]"></div>
              <div class="svadmin-login-carousel__bar svadmin-login-carousel__bar--md h-2 w-[48%] rounded-full bg-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_24%,transparent)]"></div>
              <div class="svadmin-login-carousel__grid grid grid-cols-3 gap-2 pt-1">
                <span class="h-11 rounded-[var(--border-radius-small,2px)] border border-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_10%,transparent)] bg-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_10%,transparent)]"></span>
                <span class="h-11 rounded-[var(--border-radius-small,2px)] border border-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_10%,transparent)] bg-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_10%,transparent)]"></span>
                <span class="h-11 rounded-[var(--border-radius-small,2px)] border border-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_10%,transparent)] bg-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_10%,transparent)]"></span>
              </div>
            </div>
            {#each slides as slide, idx (slide.title)}
              {#if idx === activeHeroSlide % slides.length}
                <div class="space-y-2" data-login-slide-index={idx}>
                  <h2 class="svadmin-login-brand__title text-xl font-semibold text-[var(--svadmin-menu-dark-fg)]">{slide.title}</h2>
                  <p class="svadmin-login-brand__muted text-sm leading-6 text-[var(--svadmin-menu-dark-muted)]">{slide.description}</p>
                </div>
              {/if}
            {/each}
            <div class="flex items-center gap-2 pt-1" role="tablist" aria-label={isZh ? '特性轮播' : 'Feature slides'}>
              {#each slides as slide, idx (slide.title)}
                {@const isActiveDot = idx === activeHeroSlide % slides.length}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActiveDot}
                  aria-label={slide.title}
                  class={cn(
                    'svadmin-login-carousel__dot h-1 cursor-pointer rounded-full border-0 p-0 transition-[width,background-color] duration-200 motion-reduce:transition-none',
                    isActiveDot
                      ? 'is-active w-6 bg-[var(--primary-5,var(--primary))]'
                      : 'w-2 bg-[color-mix(in_srgb,var(--svadmin-menu-dark-fg)_30%,transparent)]',
                  )}
                  onclick={() => { activeHeroSlide = idx; }}
                ></button>
              {/each}
            </div>
          </div>
        {:else}
          <div class="max-w-sm space-y-4">
            <div class="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-primary">
              <ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isZh ? '企业控制台' : 'Enterprise Workspace'}</span>
            </div>
            <h2 class="text-2xl font-semibold tracking-tight text-foreground">
              {isZh ? '一体化智能管理平台' : 'Unified Operations Control Plane'}
            </h2>
            {#if brandDescription}
              <p class="text-sm leading-6 text-muted-foreground">{brandDescription}</p>
            {/if}
            <ul class="space-y-2 pt-1 text-xs text-muted-foreground">
              {#each resolvedHighlights as item (item)}
                <li class="flex items-center gap-2">
                  <CheckCircle2 class="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
        <p class={cn('text-xs', heroTheme === 'dark-carousel' ? 'svadmin-login-brand__muted text-[var(--svadmin-menu-dark-muted)]' : 'text-muted-foreground')}>{resolvedTagline}</p>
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
                  : mode === 'qr'
                    ? componentText(i18n, i18n.locale, 'login.qrTab')
                    : componentText(i18n, i18n.locale, 'login.accountTab')}
              </button>
            {/each}
          </div>
        {/if}

        {#if hasDemoBox}
          <aside class="mb-5 rounded-md border border-border bg-muted/35 p-3 [.layout-clean-flat_&]:mb-6 [.layout-clean-flat_&]:grid [.layout-clean-flat_&]:gap-2 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:border-b [.layout-clean-flat_&]:border-border [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:px-0 [.layout-clean-flat_&]:pt-0 [.layout-clean-flat_&]:pb-4 [.layout-clean-flat_&]:shadow-none" data-svadmin-demo-credentials>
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
              <dl class="mt-2 grid gap-2 sm:grid-cols-2 [.layout-clean-flat_&]:gap-x-4 [.layout-clean-flat_&]:gap-y-3 max-sm:[.layout-clean-flat_&]:grid-cols-1">
                {#if demoId}
                  <div class="rounded border border-border bg-background px-2.5 py-1.5 [.layout-clean-flat_&]:min-w-0 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:p-0 [.layout-clean-flat_&]:shadow-none">
                    <dt class="text-xs text-muted-foreground [.layout-clean-flat_&]:font-medium [.layout-clean-flat_&]:leading-[1.35] [.layout-clean-flat_&]:tracking-normal [.layout-clean-flat_&]:normal-case">{componentText(i18n, i18n.locale, 'login.identifierLabel')}</dt>
                    <dd class="truncate font-mono text-xs text-foreground [.layout-clean-flat_&]:mt-1.5 [.layout-clean-flat_&]:text-sm [.layout-clean-flat_&]:font-semibold [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{demoId}</dd>
                  </div>
                {/if}
                {#if demoPass}
                  <div class="rounded border border-border bg-background px-2.5 py-1.5 [.layout-clean-flat_&]:min-w-0 [.layout-clean-flat_&]:rounded-none [.layout-clean-flat_&]:border-0 [.layout-clean-flat_&]:bg-transparent [.layout-clean-flat_&]:p-0 [.layout-clean-flat_&]:shadow-none">
                    <dt class="text-xs text-muted-foreground [.layout-clean-flat_&]:font-medium [.layout-clean-flat_&]:leading-[1.35] [.layout-clean-flat_&]:tracking-normal [.layout-clean-flat_&]:normal-case">{componentText(i18n, i18n.locale, 'login.passwordLabel')}</dt>
                    <dd class="truncate font-mono text-xs text-foreground [.layout-clean-flat_&]:mt-1.5 [.layout-clean-flat_&]:text-sm [.layout-clean-flat_&]:font-semibold [.layout-clean-flat_&]:[overflow-wrap:anywhere]">{demoPass}</dd>
                  </div>
                {/if}
              </dl>
            {/if}
          </aside>
        {/if}

        <form onsubmit={handleSubmit} class="space-y-4 [&_button]:scroll-my-2 [&_input]:scroll-my-2" data-svadmin-login-form>
          {#if resolvedError}
            <Alert.Root variant="destructive" data-svadmin-login-error aria-live="assertive">
              <AlertCircle class="h-4 w-4" />
              <Alert.Description class="text-xs font-medium">{resolvedError}</Alert.Description>
            </Alert.Root>
          {/if}

          {#if resolvedMode === 'qr'}
            <div class="flex flex-col items-center justify-center gap-3 rounded-lg border border-border/70 bg-muted/20 py-6" data-svadmin-login-qr>
              <QRCode value={qrCodeValue} status={qrCodeStatus} {...definedOptions({ onRefresh: onRefreshQrCode })} size={160} />
              <p class="text-center text-xs text-muted-foreground">{componentText(i18n, i18n.locale, 'login.qrHint')}</p>
            </div>
          {:else if resolvedMode === 'phone'}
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

          {#if resolvedMode !== 'qr'}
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
          {/if}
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
