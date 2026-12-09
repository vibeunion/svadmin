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

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  let layout = $state<'split' | 'centered'>('split');
  let enableCaptcha = $state(false);
  let lastAttempt = $state('');

  const layoutOptions = [
    { value: 'split' as const, label: 'Split' },
    { value: 'centered' as const, label: 'Centered' },
  ];
</script>

<div class="space-y-4">
  <ProCard title="Login Template Controls" subTitle="Switch layout mode and security verification options" headerBordered>
    {#snippet extra()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('workplace')}>Back to workplace</Button>
    {/snippet}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <span class="text-xs text-muted-foreground">Layout</span>
        <SegmentedControl options={layoutOptions} bind:value={layout} ariaLabel="Login template layout" />
      </div>
      <div class="flex items-center gap-4">
        <Checkbox bind:checked={enableCaptcha}>Enable slider captcha</Checkbox>
        {#if lastAttempt}
          <Badge variant="secondary">{lastAttempt}</Badge>
        {/if}
      </div>
    </div>
  </ProCard>

  <div class="overflow-hidden rounded-lg border border-border">
    <LoginTemplate
      {layout}
      brandTitle="SVAdmin Cloud"
      brandDescription="Unified operations console for multi-tenant governance, analytics, and audit compliance."
      enableSliderCaptcha={enableCaptcha}
      demoCredentials={{
        identifier: 'demo@example.com',
        password: 'demo',
        hint: 'Demo operator credentials preconfigured for sandbox preview.',
      }}
      onSendCode={(phone) => {
        toast.info(`Sent 6-digit verification code to ${phone}`);
      }}
      onsubmit={(payload) => {
        lastAttempt = payload.mode === 'phone'
          ? `Phone OTP: ${payload.phone}`
          : `Account: ${payload.identifier}`;
        toast.success(`Authenticated (${lastAttempt})`);
      }}
      onForgotPassword={() => { toast.info('Password reset link requested'); }}
      onRegister={() => onNavigate?.('user-settings')}
      socialProviders={[
        { name: 'SSO / OIDC', onClick: () => { toast.info('Redirecting to corporate OIDC provider'); } },
        { name: 'Passkey', onClick: () => { toast.info('WebAuthn passkey prompt opened'); } },
      ]}
    />
  </div>
</div>
