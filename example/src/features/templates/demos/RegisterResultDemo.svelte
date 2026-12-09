<script lang="ts">
  import { Button, ProCard, toast } from '@svadmin/ui';
  import RegisterResultPage from '@svadmin/ui/components/RegisterResultPage.svelte';
  import { useTemplateI18n } from './template-i18n';

  let {
    email = 'jordan.lee@example.com',
    onNavigate,
  }: {
    email?: string;
    onNavigate?: (routeId: string) => void;
  } = $props();

  const ti = useTemplateI18n();
</script>

<div class="space-y-4">
  <ProCard
    title={ti.text('Registration Result Page', '注册结果页')}
    subTitle={ti.text(
      'Post-signup email verification prompt with resend cooldown and mailbox shortcut',
      '注册成功后的邮箱激活引导页，支持重发冷却倒计时与邮箱直达入口',
    )}
    headerBordered
  >
    {#snippet extra()}
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('register')}>
          {ti.text('Register page', '返回注册页')}
        </Button>
        <Button variant="outline" size="sm" onclick={() => onNavigate?.('login')}>
          {ti.text('Back to login template', '返回登录页')}
        </Button>
      </div>
    {/snippet}
  </ProCard>

  <div class="overflow-hidden rounded-lg border border-border">
    <RegisterResultPage
      title="SVAdmin Cloud"
      {email}
      showAside={true}
      onResend={(addr) => {
        toast.success(ti.text(`Activation email resent to ${addr}`, `激活邮件已重新发送至 ${addr}`));
      }}
      onOpenMailbox={(addr) => {
        toast.info(ti.text(`Opening mailbox for ${addr}`, `正在打开 ${addr} 对应邮箱`));
      }}
      onBackToLogin={() => onNavigate?.('login')}
    />
  </div>
</div>
