<script lang="ts">
  import { onDestroy } from 'svelte';
  import { captureAdminContext, useRegister } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Input } from './ui/input/index.js';
  import { Label } from './ui/label/index.js';
  import * as Alert from './ui/alert/index.js';
  import AuthPageShell from './AuthPageShell.svelte';
  import PasswordInput from './PasswordInput.svelte';
  import PhoneInput from './PhoneInput.svelte';
  import { User, Loader2, AlertCircle, ShieldCheck } from '@lucide/svelte';

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  let {
    title = 'Admin',
    onSuccess,
    resultPath = '/register-result',
    showPhone = true,
    showVerificationCode = true,
    showAgreement = true,
    requirePhone = false,
    requireVerificationCode = false,
    requireAgreement = false,
    codeCooldownSeconds = 60,
    onSendCode,
    privacyHref,
    termsHref,
    onLogin,
  }: {
    title?: string;
    onSuccess?: (identifier?: string) => void;
    resultPath?: string;
    showPhone?: boolean;
    showVerificationCode?: boolean;
    showAgreement?: boolean;
    requirePhone?: boolean;
    requireVerificationCode?: boolean;
    requireAgreement?: boolean;
    codeCooldownSeconds?: number;
    onSendCode?: (target: string) => void | Promise<void>;
    privacyHref?: string;
    termsHref?: string;
    onLogin?: () => void;
  } = $props();

  const adminContext = (() => {
    try { return captureAdminContext(); } catch { return undefined; }
  })();
  const register = adminContext ? useRegister() : undefined;

  let identifier = $state('');
  let country = $state('CN');
  let nationalNumber = $state('');
  let phoneE164 = $state('');
  let verificationCode = $state('');
  let password = $state('');
  let confirmPassword = $state('');
  let agreementAccepted = $state(false);
  let cooldown = $state(0);
  let sendingCode = $state(false);
  let codeNotice = $state('');
  let error = $state('');
  let cooldownTimer: ReturnType<typeof setInterval> | null = null;

  onDestroy(() => {
    if (cooldownTimer !== null) clearInterval(cooldownTimer);
  });

  async function handleSendCode(): Promise<void> {
    if (cooldown > 0 || sendingCode) return;
    const target = (phoneE164 || nationalNumber || identifier).trim();
    if (!target) {
      error = isZh ? '请先输入邮箱或手机号以接收验证码' : 'Enter your email or phone number before requesting a code';
      return;
    }
    error = '';
    codeNotice = '';
    sendingCode = true;
    try {
      await onSendCode?.(target);
      codeNotice = isZh ? `验证码已发送至 ${target}` : `Verification code sent to ${target}`;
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

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    error = '';

    if (!identifier) { error = i18n.t('auth.usernameOrEmailRequired'); return; }
    if (requirePhone && !nationalNumber.trim()) {
      error = isZh ? '请输入手机号' : 'Phone number is required';
      return;
    }
    if (requireVerificationCode && !verificationCode.trim()) {
      error = isZh ? '请输入验证码' : 'Verification code is required';
      return;
    }
    if (!password) { error = i18n.t('auth.passwordRequired'); return; }
    if (password !== confirmPassword) { error = i18n.t('auth.passwordMismatch'); return; }
    if (requireAgreement && !agreementAccepted) {
      error = isZh ? '请先阅读并同意服务协议与隐私政策' : 'Please accept the Terms of Service and Privacy Policy';
      return;
    }

    if (register) {
      const result = await register.mutate({
        email: identifier,
        username: identifier,
        password,
        ...(phoneE164 ? { phone: phoneE164 } : {}),
      });
      if (result.success) {
        if (onSuccess) {
          onSuccess(identifier);
        } else if (adminContext) {
          void adminContext.navigate(`${resultPath}?email=${encodeURIComponent(identifier)}`);
        }
      } else {
        error = i18n.t('common.operationFailed');
      }
      return;
    }

    onSuccess?.(identifier);
  }
</script>

{#snippet footer()}
  <div class="flex items-center justify-center gap-1">
    <span class="text-sm text-muted-foreground">{i18n.t('auth.hasAccount')}</span>
    <Button
      variant="link"
      class="h-auto p-0 text-sm font-medium"
      onclick={() => (onLogin ? onLogin() : adminContext?.navigate('/login'))}
    >
      {i18n.t('auth.login')}
    </Button>
  </div>
{/snippet}

<AuthPageShell brand={title} title={i18n.t('auth.createAccount')} description={i18n.t('auth.createAccountMessage')} {footer}>
  <form onsubmit={handleSubmit} class="space-y-4" data-svadmin-component="RegisterPage">
    {#if error}
      <Alert.Root variant="destructive">
        <AlertCircle class="h-4 w-4" />
        <Alert.Description>{error}</Alert.Description>
      </Alert.Root>
    {/if}

    {#if codeNotice}
      <div class="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-foreground" role="status">
        <ShieldCheck class="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
        <span>{codeNotice}</span>
      </div>
    {/if}

    <div class="space-y-2">
      <Label for="register-identifier">{i18n.t('auth.usernameOrEmail')}</Label>
      <div class="relative">
        <User class="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-[1]" />
        <Input
          id="register-identifier"
          type="text"
          placeholder={i18n.t('auth.identifierPlaceholder')}
          bind:value={identifier}
          class="ps-9"
          autocomplete="username"
        />
      </div>
    </div>

    {#if showPhone}
      <div class="space-y-2">
        <Label for="register-phone">{isZh ? '手机号码' : 'Phone number'}</Label>
        <PhoneInput
          id="register-phone"
          bind:country
          bind:nationalNumber
          placeholder={isZh ? '请输入手机号' : 'Enter phone number'}
          ariaLabel={isZh ? '手机号' : 'Phone number'}
          onchange={(payload) => { phoneE164 = payload.e164; }}
        />
      </div>
    {/if}

    {#if showVerificationCode}
      <div class="space-y-2">
        <Label for="register-code">{isZh ? '短信 / 邮箱验证码' : 'Verification code'}</Label>
        <div class="flex items-center gap-2">
          <Input
            id="register-code"
            type="text"
            placeholder={isZh ? '输入 6 位验证码' : 'Enter 6-digit code'}
            bind:value={verificationCode}
            class="flex-1"
            autocomplete="one-time-code"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            class="shrink-0"
            disabled={cooldown > 0 || sendingCode}
            onclick={handleSendCode}
            data-svadmin-register-send-code
          >
            {cooldown > 0
              ? (isZh ? `${cooldown}s 后重发` : `Resend (${cooldown}s)`)
              : (isZh ? '获取验证码' : 'Send code')}
          </Button>
        </div>
      </div>
    {/if}

    <PasswordInput
      id="register-password"
      label={i18n.t('auth.password')}
      bind:value={password}
      autocomplete="new-password"
      showStrength
    />

    <PasswordInput
      id="register-confirm"
      label={i18n.t('auth.confirmPassword')}
      bind:value={confirmPassword}
      autocomplete="new-password"
    />

    {#if showAgreement}
      <label class="flex cursor-pointer items-start gap-2 text-xs text-muted-foreground" data-svadmin-register-agreement>
        <Checkbox bind:checked={agreementAccepted} aria-label={isZh ? '同意服务协议与隐私政策' : 'Accept terms and privacy policy'} />
        <span class="leading-relaxed">
          {isZh ? '我已阅读并同意' : 'I have read and agree to the'}
          {#if termsHref}
            <a href={termsHref} class="text-primary hover:underline">{isZh ? '《服务协议》' : 'Terms of Service'}</a>
          {:else}
            <span class="text-foreground font-medium">{isZh ? '《服务协议》' : 'Terms of Service'}</span>
          {/if}
          {isZh ? '与' : 'and'}
          {#if privacyHref}
            <a href={privacyHref} class="text-primary hover:underline">{isZh ? '《隐私政策》' : 'Privacy Policy'}</a>
          {:else}
            <span class="text-foreground font-medium">{isZh ? '《隐私政策》' : 'Privacy Policy'}</span>
          {/if}
        </span>
      </label>
    {/if}

    <Button type="submit" class="h-10 w-full" disabled={register?.isLoading ?? false}>
      {#if register?.isLoading}
        <Loader2 class="h-4 w-4 animate-spin me-2" />
      {/if}
      {i18n.t('auth.registerButton')}
    </Button>
  </form>
</AuthPageShell>
