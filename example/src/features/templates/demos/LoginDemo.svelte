<script lang="ts">
  import {
    Badge,
    Button,
    Checkbox,
    LoginTemplate,
    ProCard,
    SegmentedControl,
    toast,
  } from '@svadmin/ui';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  let layout = $state<'split' | 'centered'>('split');
  let heroTheme = $state<'light' | 'dark-carousel'>('dark-carousel');
  let enableCaptcha = $state(false);
  let lastAttempt = $state('');

  const layoutOptions = $derived([
    { value: 'split' as const, label: ti.text('Split', '分栏布局') },
    { value: 'centered' as const, label: ti.text('Centered', '居中布局') },
  ]);
  const heroThemeOptions = $derived([
    { value: 'dark-carousel' as const, label: ti.text('Dark Carousel', '深色轮播') },
    { value: 'light' as const, label: ti.text('Light Card', '浅色卡片') },
  ]);
</script>

<div class="space-y-4">
  <ProCard
    title={ti.text('Login Template Controls', '登录页模板控制器')}
    subTitle={ti.text('Switch layout mode, QR code / phone OTP tabs, and security verification options', '切换分栏/居中布局、扫码/验证码登录页签与滑块验证码开关')}
    headerBordered
  >
    {#snippet extra()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('workplace')}>
        {ti.text('Back to workplace', '返回工作台')}
      </Button>
    {/snippet}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-xs text-muted-foreground">{ti.text('Layout', '布局模式')}</span>
        <SegmentedControl options={layoutOptions} bind:value={layout} ariaLabel={ti.text('Login template layout', '登录页布局')} />
        {#if layout === 'split'}
          <span class="text-xs text-muted-foreground">{ti.text('Hero', '左侧视觉')}</span>
          <SegmentedControl options={heroThemeOptions} bind:value={heroTheme} ariaLabel={ti.text('Login hero theme', '登录页左侧主题')} />
        {/if}
      </div>
      <div class="flex items-center gap-4">
        <Checkbox bind:checked={enableCaptcha}>{ti.text('Enable slider captcha', '开启滑块安全验证')}</Checkbox>
        {#if lastAttempt}
          <Badge variant="secondary">{lastAttempt}</Badge>
        {/if}
      </div>
    </div>
  </ProCard>

  <div class="overflow-hidden rounded-lg border border-border">
    <LoginTemplate
      {layout}
      {heroTheme}
      brandTitle="SVAdmin Cloud"
      brandDescription={ti.text(
        'Unified operations console for multi-tenant governance, analytics, and audit compliance.',
        '面向多租户治理、实时观测与合规审计的企业级统一控制台。',
      )}
      modes={['account', 'phone', 'qr']}
      enableSliderCaptcha={enableCaptcha}
      demoCredentials={{
        identifier: 'demo@example.com',
        password: 'demo',
        hint: ti.text('Demo operator credentials preconfigured for sandbox preview.', '沙箱演示账号已预设，支持一键填充快速体验。'),
      }}
      onSendCode={(phone) => {
        toast.info(ti.text(`Sent 6-digit verification code to ${phone}`, `已向 ${phone} 发送 6 位验证码`));
      }}
      onRefreshQrCode={() => {
        toast.info(ti.text('Login QR code refreshed', '登录二维码已刷新'));
      }}
      onsubmit={(payload) => {
        lastAttempt = payload.mode === 'phone'
          ? `${ti.text('Phone OTP', '手机验证码')}: ${payload.phone}`
          : payload.mode === 'qr'
            ? ti.text('QR Code Scan', '扫码登录')
            : `${ti.text('Account', '账号')}: ${payload.identifier}`;
        toast.success(ti.text(`Authenticated (${lastAttempt})`, `验证成功（${lastAttempt}）`));
      }}
      onForgotPassword={() => { toast.info(ti.text('Password reset link requested', '重置密码链接已发送')); }}
      onRegister={() => onNavigate?.('register')}
      socialProviders={[
        { name: 'SSO / OIDC', onClick: () => { toast.info(ti.text('Redirecting to corporate OIDC provider', '正在跳转企业 OIDC 单点登录')); } },
        { name: 'Passkey', onClick: () => { toast.info(ti.text('WebAuthn passkey prompt opened', '已拉起 WebAuthn 通行密钥验证')); } },
      ]}
    />
  </div>
</div>
