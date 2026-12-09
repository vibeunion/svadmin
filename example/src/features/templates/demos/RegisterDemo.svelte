<script lang="ts">
  import { Badge, Button, Checkbox, ProCard, toast } from '@svadmin/ui';
  import RegisterPage from '@svadmin/ui/components/RegisterPage.svelte';
  import { useTemplateI18n } from './template-i18n';

  let {
    onNavigate,
    onRegistered,
  }: {
    onNavigate?: (routeId: string) => void;
    onRegistered?: (email: string) => void;
  } = $props();

  const ti = useTemplateI18n();
  let requireCode = $state(false);
  let requireAgreement = $state(true);
  let lastRegistered = $state('');
</script>

<div class="space-y-4">
  <ProCard
    title={ti.text('Account Registration Controls', '账号注册页配置')}
    subTitle={ti.text(
      'Country dial code phone input, verification code countdown, password strength, and policy agreement',
      '支持国际区号手机输入、验证码倒计时、密码强度检测与协议勾选校验',
    )}
    headerBordered
  >
    {#snippet extra()}
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('login')}>
          {ti.text('Login template', '登录页模板')}
        </Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('register-result')}>
          {ti.text('Register result', '注册结果页')}
        </Button>
      </div>
    {/snippet}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-4 text-xs">
        <Checkbox bind:checked={requireAgreement}>
          {ti.text('Require terms & privacy agreement', '强制勾选服务协议与隐私政策')}
        </Checkbox>
        <Checkbox bind:checked={requireCode}>
          {ti.text('Require verification code', '强制输入验证码')}
        </Checkbox>
      </div>
      {#if lastRegistered}
        <Badge variant="secondary">{ti.text(`Registered: ${lastRegistered}`, `已注册：${lastRegistered}`)}</Badge>
      {/if}
    </div>
  </ProCard>

  <div class="overflow-hidden rounded-lg border border-border">
    <RegisterPage
      title="SVAdmin Cloud"
      showPhone={true}
      showVerificationCode={true}
      showAgreement={true}
      requireVerificationCode={requireCode}
      {requireAgreement}
      onSendCode={(target) => {
        toast.info(ti.text(`Verification code dispatched to ${target}`, `已向 ${target} 发送验证码`));
      }}
      onSuccess={(identifier) => {
        const email = identifier?.trim() || 'new.user@example.com';
        lastRegistered = email;
        onRegistered?.(email);
        toast.success(ti.text(`Account created for ${email}`, `账号 ${email} 注册成功`));
        onNavigate?.('register-result');
      }}
      onLogin={() => onNavigate?.('login')}
    />
  </div>
</div>
