<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { MailCheck, ExternalLink, RotateCw, ArrowLeft } from '@lucide/svelte';
  import AuthPageShell from './AuthPageShell.svelte';
  import { Button } from './ui/button/index.js';
  import * as Alert from './ui/alert/index.js';

  interface Props {
    title?: string;
    email?: string;
    heading?: string;
    description?: string;
    mailboxUrl?: string;
    resendCooldownSeconds?: number;
    showAside?: boolean;
    onResend?: (email: string) => void | Promise<void>;
    onOpenMailbox?: (email: string) => void;
    onBackToLogin?: () => void;
    actions?: Snippet;
  }

  let {
    title = 'Admin',
    email,
    heading,
    description,
    mailboxUrl,
    resendCooldownSeconds = 60,
    showAside = true,
    onResend,
    onOpenMailbox,
    onBackToLogin,
    actions,
  }: Props = $props();

  const i18n = useTranslation();
  const adminContext = (() => {
    try { return captureAdminContext(); } catch { return undefined; }
  })();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  function readEmailFromLocation(hashValue: string, searchValue: string): string {
    const hashQuery = hashValue.split('?')[1] ?? '';
    const searchQuery = searchValue.replace(/^\?/, '');
    const params = new URLSearchParams(hashQuery || searchQuery);
    return params.get('email') ?? '';
  }

  let locationHash = $state(typeof window !== 'undefined' ? window.location.hash : '');
  let locationSearch = $state(typeof window !== 'undefined' ? window.location.search : '');

  $effect(() => {
    if (typeof window === 'undefined') return;
    const syncLocation = () => {
      locationHash = window.location.hash;
      locationSearch = window.location.search;
    };
    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => {
      window.removeEventListener('hashchange', syncLocation);
      window.removeEventListener('popstate', syncLocation);
    };
  });

  const resolvedEmail = $derived(
    (email ?? readEmailFromLocation(locationHash, locationSearch)).trim() || 'user@example.com',
  );
  const resolvedHeading = $derived(
    heading ?? (isZh ? '注册成功，请查收激活邮件' : 'Registration complete'),
  );
  const resolvedDescription = $derived(
    description
      ?? (isZh
        ? `激活邮件已发送至 ${resolvedEmail}，请在 24 小时内点击邮件中的验证链接完成账号激活。`
        : `We have sent an activation link to ${resolvedEmail}. Open the email within 24 hours to verify your account.`),
  );

  const derivedMailboxHref = $derived.by(() => {
    if (mailboxUrl) return mailboxUrl;
    const domain = resolvedEmail.split('@')[1]?.trim();
    return domain ? `https://mail.${domain}` : `mailto:${resolvedEmail}`;
  });

  let cooldown = $state(0);
  let resending = $state(false);
  let statusNotice = $state('');
  let timer: ReturnType<typeof setInterval> | undefined;

  onDestroy(() => {
    if (timer) clearInterval(timer);
  });

  function startCooldown(): void {
    if (timer) clearInterval(timer);
    cooldown = Math.max(0, resendCooldownSeconds);
    if (cooldown <= 0) return;
    timer = setInterval(() => {
      cooldown -= 1;
      if (cooldown <= 0 && timer) {
        clearInterval(timer);
        timer = undefined;
      }
    }, 1000);
  }

  async function handleResend(): Promise<void> {
    if (resending || cooldown > 0) return;
    resending = true;
    statusNotice = '';
    try {
      await onResend?.(resolvedEmail);
      statusNotice = isZh
        ? `已重新向 ${resolvedEmail} 发送激活邮件。`
        : `Activation email resent to ${resolvedEmail}.`;
      startCooldown();
    } catch (err) {
      statusNotice = err instanceof Error
        ? err.message
        : (isZh ? '重新发送失败，请稍后重试。' : 'Failed to resend activation email.');
    } finally {
      resending = false;
    }
  }

  function handleOpenMailbox(): void {
    if (onOpenMailbox) {
      onOpenMailbox(resolvedEmail);
      return;
    }
    if (typeof window !== 'undefined') {
      window.open(derivedMailboxHref, '_blank', 'noopener,noreferrer');
    }
  }

  function handleBackToLogin(): void {
    if (onBackToLogin) {
      onBackToLogin();
      return;
    }
    if (adminContext) {
      void adminContext.navigate('/login');
    }
  }
</script>

<div data-svadmin-component="RegisterResultPage">
  <AuthPageShell brand={title} title={resolvedHeading} description={resolvedDescription} {showAside}>
    <div class="space-y-5">
      <div class="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-4">
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MailCheck class="h-5 w-5" aria-hidden="true" />
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-muted-foreground">
            {isZh ? '注册邮箱' : 'Registered account'}
          </p>
          <p class="truncate text-sm font-semibold text-foreground" data-svadmin-register-result-email>
            {resolvedEmail}
          </p>
        </div>
      </div>

      {#if statusNotice}
        <Alert.Root>
          <Alert.Description role="status">{statusNotice}</Alert.Description>
        </Alert.Root>
      {/if}

      <div class="flex flex-wrap items-center gap-2.5">
        <Button type="button" class="flex-1 min-w-[9rem]" onclick={handleOpenMailbox}>
          <ExternalLink class="me-1.5 h-4 w-4" aria-hidden="true" />
          {isZh ? '查看邮箱' : 'Open mailbox'}
        </Button>
        <Button
          type="button"
          variant="outline"
          class="flex-1 min-w-[9rem]"
          disabled={resending || cooldown > 0}
          onclick={handleResend}
        >
          <RotateCw class="me-1.5 h-4 w-4" aria-hidden="true" />
          {#if cooldown > 0}
            {isZh ? `重新发送 (${cooldown}s)` : `Resend (${cooldown}s)`}
          {:else}
            {isZh ? '重新发送激活邮件' : 'Resend email'}
          {/if}
        </Button>
      </div>

      {#if actions}
        <div class="flex flex-wrap justify-center gap-2">
          {@render actions()}
        </div>
      {/if}

      <div class="border-t border-border pt-4 text-center">
        <Button type="button" variant="ghost" size="sm" onclick={handleBackToLogin}>
          <ArrowLeft class="me-1.5 h-4 w-4" aria-hidden="true" />
          {isZh ? '返回登录' : 'Back to sign in'}
        </Button>
      </div>
    </div>
  </AuthPageShell>
</div>
