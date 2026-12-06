<script lang="ts">
  import {
    AppearanceSettings,
    Avatar,
    Badge,
    Button,
    Grid,
    NotificationsSettings,
    ProCard,
    ProfilePage,
    ProfileTemplate,
    SecuritySettings,
    Timeline,
    TwoFactorStepper,
    UserInfoTemplate,
    UserSettingsTemplate,
    toast,
  } from '@svadmin/ui';
  import { WORKSPACE_ACTIVITIES } from './demo-data';

  let {
    mode = 'profile',
    onNavigate,
  }: {
    mode?: 'profile' | 'user-info' | 'user-settings';
    onNavigate?: (routeId: string) => void;
  } = $props();

  const projects = [
    { title: 'Identity Federation v3', desc: 'OIDC + SCIM lifecycle automation across 14 tenants.', badge: 'Lead' },
    { title: 'Compliance Vault', desc: 'Tamper-evident audit export pipelines.', badge: 'Maintainer' },
    { title: 'Design Token Kit', desc: 'Unified theme tokens & contrast checks.', badge: 'Reviewer' },
  ];

  const teamMembers = [
    { name: 'Mina Park', role: 'Staff SRE · us-east-1' },
    { name: 'Noah Silva', role: 'Security Architect · eu-west-1' },
    { name: 'Elena Rostova', role: 'FinOps Lead · ap-south-1' },
  ];
</script>

{#snippet profileHeader()}
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <Avatar fallback="AC" size="large" />
      <div>
        <h3 class="text-base font-semibold text-foreground">Avery Chen</h3>
        <p class="text-xs text-muted-foreground">Principal Operations Lead · Northwind Cloud</p>
      </div>
    </div>
    <div class="flex gap-2">
      <Badge>Verified Admin</Badge>
      <Badge variant="secondary">MFA Enabled</Badge>
    </div>
  </div>
{/snippet}

{#snippet projectCards()}
  <Grid columns={3} gap="sm">
    {#each projects as p (p.title)}
      <ProCard title={p.title} headerBordered>
        {#snippet extra()}
          <Badge variant="outline">{p.badge}</Badge>
        {/snippet}
        <p class="text-xs text-muted-foreground">{p.desc}</p>
      </ProCard>
    {/each}
  </Grid>
{/snippet}

{#if mode === 'profile'}
  <ProfileTemplate
    title="Public Operator Profile"
    description="Role credentials, active workspace ownership, and recent timeline."
    profile={profileHeader}
    projects={projectCards}
  >
    {#snippet actions()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('user-settings')}>Account settings</Button>
      <Button size="sm" onclick={() => onNavigate?.('user-info')}>Team hub</Button>
    {/snippet}
    {#snippet activity()}
      <ProCard title="Recent Timeline" headerBordered>
        <Timeline items={WORKSPACE_ACTIVITIES} />
      </ProCard>
    {/snippet}
  </ProfileTemplate>
{:else if mode === 'user-info'}
  <UserInfoTemplate
    title="User Hub & Projects"
    description="Active initiatives, internal bulletins, and cross-functional collaborators."
    header={profileHeader}
    projects={projectCards}
  >
    {#snippet actions()}
      <Button size="sm" onclick={() => toast.info('Invited collaborator notification queued')}>Invite peer</Button>
    {/snippet}
    {#snippet news()}
      <ProCard title="Internal Bulletins" headerBordered>
        <div class="space-y-2 text-xs">
          <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
            <div><strong>Dual-approver rollout</strong><p class="text-muted-foreground">All quota changes above \$10k require secondary sign-off.</p></div>
            <Badge variant="secondary">Policy</Badge>
          </div>
          <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
            <div><strong>Q1 reliability review</strong><p class="text-muted-foreground">Submit service SLO snapshots by Friday.</p></div>
            <Badge variant="outline">SLO</Badge>
          </div>
        </div>
      </ProCard>
    {/snippet}
    {#snippet team()}
      <ProCard title="Collaborators" headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each teamMembers as m (m.name)}
            <div class="flex items-center justify-between py-2">
              <div><strong class="text-foreground">{m.name}</strong><p class="text-muted-foreground">{m.role}</p></div>
              <Badge variant="secondary">Active</Badge>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </UserInfoTemplate>
{:else}
  <UserSettingsTemplate
    title="Account & Security Settings"
    description="Configure profile preferences, notifications, visual density, and 2FA verification."
  >
    {#snippet basic()}
      <div class="space-y-4">
        <ProfilePage headingLevel="h2" />
        <NotificationsSettings headingLevel="h2" />
        <AppearanceSettings headingLevel="h2" />
      </div>
    {/snippet}
    {#snippet security()}
      <SecuritySettings headingLevel="h2" />
    {/snippet}
    {#snippet verification()}
      <ProCard title="Two-Factor Enrollment" headerBordered>
        <p class="mb-3 text-xs text-muted-foreground">Complete step verification before issuing privileged cluster keys.</p>
        <TwoFactorStepper current={1} steps={['Identity Check', 'Authenticator Sync', 'Recovery Codes']} />
      </ProCard>
    {/snippet}
  </UserSettingsTemplate>
{/if}
