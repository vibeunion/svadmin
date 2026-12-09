<script lang="ts">
  import { Button, ProCard, toast } from '@svadmin/ui';
  import RegisterResultPage from '@svadmin/ui/components/RegisterResultPage.svelte';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
</script>

<div class="space-y-4">
  <ProCard
    title="Registration Result Page"
    subTitle="Post-signup email verification prompt with resend cooldown and mailbox shortcut"
    headerBordered
  >
    {#snippet extra()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('login')}>Back to login template</Button>
    {/snippet}
  </ProCard>

  <div class="overflow-hidden rounded-lg border border-border">
    <RegisterResultPage
      title="SVAdmin Cloud"
      email="jordan.lee@example.com"
      showAside={true}
      onResend={(email) => {
        toast.success(`Activation email resent to ${email}`);
      }}
      onOpenMailbox={(email) => {
        toast.info(`Opening mailbox for ${email}`);
      }}
      onBackToLogin={() => onNavigate?.('login')}
    />
  </div>
</div>
