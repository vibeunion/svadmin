<script lang="ts">
  import { useList, useOne } from '@svadmin/core';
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
    SegmentedControl,
    Timeline,
    TwoFactorStepper,
    UserInfoTemplate,
    UserSettingsTemplate,
    toast,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { getWorkspaceActivities } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let {
    mode = 'profile',
    onNavigate,
  }: {
    mode?: 'profile' | 'user-info' | 'user-settings';
    onNavigate?: (routeId: string) => void;
  } = $props();

  const ti = useTemplateI18n();
  const userQuery = useOne({ resource: demoContracts.users, id: 1 });
  const sessionsQuery = useList({ resource: demoContracts.security_sessions, pagination: { mode: 'off' } });
  const activeUser = $derived.by(() => {
    const raw = userQuery.data?.data;
    return raw ? (demoRenderers.users.records([raw])[0] ?? null) : null;
  });
  const activeSessions = $derived(demoRenderers.security_sessions.records(sessionsQuery.data?.data ?? []));
  const activities = $derived(getWorkspaceActivities(ti.isZh));

  let settingsSubTab = $state<'profile' | 'notifications' | 'appearance'>('profile');
  const settingsSubOptions = $derived([
    { value: 'profile' as const, label: ti.text('Profile', '个人资料') },
    { value: 'notifications' as const, label: ti.text('Notifications', '消息通知') },
    { value: 'appearance' as const, label: ti.text('Appearance', '外观主题') },
  ]);

  const projects = $derived([
    { title: ti.text('Identity Federation v3', '统一身份联邦 v3'), desc: ti.text('OIDC + SCIM lifecycle automation across 14 tenants.', '覆盖 14 个租户的 OIDC 与 SCIM 生命周期自动化。'), badge: ti.text('Lead', '负责人') },
    { title: ti.text('Compliance Vault', '合规审计保险库'), desc: ti.text('Tamper-evident audit export pipelines.', '防篡改日志与审计导出管道。'), badge: ti.text('Maintainer', '维护者') },
    { title: ti.text('Design Token Kit', '设计令牌套件'), desc: ti.text('Unified theme tokens & contrast checks.', '全局语义令牌与对比度巡检体系。'), badge: ti.text('Reviewer', '评审人') },
  ]);

  const teamMembers = $derived([
    { name: 'Mina Park', role: ti.text('Staff SRE · us-east-1', '资深 SRE · 美东节点') },
    { name: 'Noah Silva', role: ti.text('Security Architect · eu-west-1', '安全架构师 · 欧洲节点') },
    { name: 'Elena Rostova', role: ti.text('FinOps Lead · ap-south-1', '业财负责人 · 亚太节点') },
  ]);

  const settingsProfileSummary = $derived({
    name: activeUser?.name ?? 'Jordan Lee',
    role: activeUser?.department ?? ti.text('Platform Operations', '平台运营部'),
    email: activeUser?.email ?? 'jordan.lee@example.com',
    location: ti.text('Shanghai / San Francisco', '上海 / 旧金山'),
    accountId: 'USR-2026-0001',
    verified: true,
  });
</script>

{#snippet profileHeader()}
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <Avatar fallback={activeUser?.name?.slice(0, 2).toUpperCase() ?? 'AC'} size="large" />
      <div>
        <h3 class="text-base font-semibold text-foreground">{activeUser?.name ?? 'Avery Chen'}</h3>
        <p class="text-xs text-muted-foreground">
          {activeUser?.department ?? ti.text('Platform Operations', '平台运营部')} · {ti.text(`${activeSessions.length} active sessions`, `${activeSessions.length} 个活跃会话`)}
        </p>
      </div>
    </div>
    <div class="flex gap-2">
      <Badge>{ti.text('Verified Admin', '已认证管理员')}</Badge>
      <Badge variant="secondary">{ti.text('MFA Enabled', '已开启多因素认证')}</Badge>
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
    title={ti.text('Public Operator Profile', '公开成员主页')}
    description={ti.text(
      'Role credentials, active workspace ownership, and recent timeline.',
      '展示成员角色资质、负责的重点项目及近期活动轨迹。',
    )}
    profile={profileHeader}
    projects={projectCards}
  >
    {#snippet actions()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('user-settings')}>
        {ti.text('Account settings', '账号设置')}
      </Button>
      <Button size="sm" onclick={() => onNavigate?.('user-info')}>
        {ti.text('Team hub', '成员协作中心')}
      </Button>
    {/snippet}
    {#snippet activity()}
      <ProCard title={ti.text('Recent Timeline', '近期时间线')} headerBordered>
        <Timeline items={activities} />
      </ProCard>
    {/snippet}
  </ProfileTemplate>
{:else if mode === 'user-info'}
  <UserInfoTemplate
    title={ti.text('User Hub & Projects', '用户信息与协作中心')}
    description={ti.text(
      'Active initiatives, internal bulletins, and cross-functional collaborators.',
      '查看名下项目进展、内部公告与跨部门协作成员。',
    )}
    header={profileHeader}
    projects={projectCards}
  >
    {#snippet actions()}
      <Button size="sm" onclick={() => toast.info(ti.text('Invited collaborator notification queued', '已发送协作成员邀请通知'))}>
        {ti.text('Invite peer', '邀请协作者')}
      </Button>
    {/snippet}
    {#snippet news()}
      <ProCard title={ti.text('Internal Bulletins', '内部公告板')} headerBordered>
        <div class="space-y-2 text-xs">
          <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
            <div>
              <strong>{ti.text('Dual-approver rollout', '双人复核规则上线')}</strong>
              <p class="text-muted-foreground">{ti.text('All quota changes above $10k require secondary sign-off.', '所有超过 $10k 的配额变更均需二级审批确认。')}</p>
            </div>
            <Badge variant="secondary">{ti.text('Policy', '规范')}</Badge>
          </div>
          <div class="flex items-center justify-between rounded border border-border/60 p-2.5">
            <div>
              <strong>{ti.text('Q1 reliability review', 'Q1 可靠性例行评审')}</strong>
              <p class="text-muted-foreground">{ti.text('Submit service SLO snapshots by Friday.', '请于本周五前提交各核心服务 SLO 快照。')}</p>
            </div>
            <Badge variant="outline">SLO</Badge>
          </div>
        </div>
      </ProCard>
    {/snippet}
    {#snippet team()}
      <ProCard title={ti.text('Collaborators', '协作成员')} headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each teamMembers as m (m.name)}
            <div class="flex items-center justify-between py-2">
              <div><strong class="text-foreground">{m.name}</strong><p class="text-muted-foreground">{m.role}</p></div>
              <Badge variant="secondary">{ti.text('Active', '在线')}</Badge>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </UserInfoTemplate>
{:else}
  <UserSettingsTemplate
    title={ti.text('Account & Security Settings', '账号与安全设置')}
    description={ti.text(
      'UserPanel summary card with separated Profile, Security, Notifications, Appearance, and Verification panels.',
      '包含顶部个人信息摘要卡，并清晰隔离资料编辑、安全中心、消息通知、外观主题与实名认证面板。',
    )}
    profile={settingsProfileSummary}
    onCertificationSubmit={(payload) => {
      toast.success(
        ti.text(
          `Submitted ${payload.entityType} certification for "${payload.entityName}"`,
          `已提交 "${payload.entityName}" 的实名认证申请`,
        ),
      );
    }}
  >
    {#snippet basic()}
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2">
          <SegmentedControl
            options={settingsSubOptions}
            bind:value={settingsSubTab}
            ariaLabel={ti.text('Basic settings sub-sections', '基础设置子面板')}
          />
        </div>
        {#if settingsSubTab === 'profile'}
          <ProfilePage headingLevel="h2" />
        {:else if settingsSubTab === 'notifications'}
          <NotificationsSettings headingLevel="h2" />
        {:else}
          <AppearanceSettings headingLevel="h2" />
        {/if}
      </div>
    {/snippet}
    {#snippet security()}
      <div class="space-y-4">
        <SecuritySettings headingLevel="h2" />
        <ProCard title={ti.text('Two-Factor Enrollment', '双因素认证配置')} headerBordered>
          <p class="mb-3 text-xs text-muted-foreground">
            {ti.text(
              'Complete step verification before issuing privileged cluster keys.',
              '签发高权限集群密钥前请先完成双因素认证绑定。',
            )}
          </p>
          <TwoFactorStepper
            current={1}
            steps={[
              ti.text('Identity Check', '身份校验'),
              ti.text('Authenticator Sync', '绑定验证器'),
              ti.text('Recovery Codes', '保存恢复码'),
            ]}
          />
        </ProCard>
      </div>
    {/snippet}
  </UserSettingsTemplate>
{/if}
