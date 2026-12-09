<script lang="ts">
  import { untrack } from 'svelte';
  import { Plus } from '@lucide/svelte';
  import {
    Badge,
    Button,
    CardListTemplate,
    Grid,
    Input,
    Modal,
    ProCard,
    SegmentedControl,
    Textarea,
    toast,
  } from '@svadmin/ui';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const ti = useTemplateI18n();

  type CardCategory = 'quality' | 'policy' | 'service';
  interface CatalogCard {
    id: string;
    category: CardCategory;
    title: string;
    description: string;
    badge: string;
    owner: string;
  }

  let cardScope = $state<'all' | CardCategory>('all');
  let query = $state('');
  let customCards = $state<CatalogCard[]>([]);
  let editedCards = $state<Record<string, CatalogCard>>({});
  let removedIds = $state<Record<string, boolean>>({});

  const seedCards = $derived<CatalogCard[]>([
    {
      id: 'c1',
      category: 'quality',
      title: ti.text('Operations Handbook', '质量巡检规范手册'),
      description: ti.text('Ownership, escalation paths, and strict service level objectives.', '覆盖全链路质量核查、升级路径与 SLA 达标校验标准。'),
      badge: ti.text('Updated', '已更新'),
      owner: ti.text('Platform', '平台组'),
    },
    {
      id: 'c2',
      category: 'policy',
      title: ti.text('Quota & Approval Guardrails', '规则策略与审批守卫'),
      description: ti.text('Dual-reviewer policies, automated quota thresholds, and risk gates.', '配置双人复核规则、自动化配额阈值与风险拦截策略。'),
      badge: ti.text('Policy', '策略'),
      owner: ti.text('Governance', '治理组'),
    },
    {
      id: 'c3',
      category: 'service',
      title: ti.text('Customer Onboarding Kit', '客户服务开通套件'),
      description: ti.text('Interactive milestone checklist, provisioning runbook, and SLA templates.', '交互式开通检查清单、资源编排脚本与服务支持模板。'),
      badge: ti.text('Template', '模板'),
      owner: ti.text('Success', '交付组'),
    },
    {
      id: 'c4',
      category: 'quality',
      title: ti.text('Incident Response Playbook', '应急质量响应预案'),
      description: ti.text('Automated detection triage, rollback gates, and postmortem schedule.', '异常自动分诊、版本回滚门禁与复盘排期规范。'),
      badge: ti.text('Critical', '核心'),
      owner: 'SRE',
    },
    {
      id: 'c5',
      category: 'policy',
      title: ti.text('Audit Retention Policy', '数据审计留存规则'),
      description: ti.text('Immutable log retention rules across regulated cloud regions.', '面向跨区合规场景的不可变审计日志留存规则。'),
      badge: ti.text('Verified', '已验证'),
      owner: ti.text('Compliance', '合规组'),
    },
    {
      id: 'c6',
      category: 'service',
      title: ti.text('Zero-Trust Access Bundle', '零信任接入服务包'),
      description: ti.text('Pre-configured OIDC roles, SCIM provisioning, and audit retention.', '预置 OIDC 角色映射、SCIM 目录同步与身份鉴权服务。'),
      badge: ti.text('Verified', '已验证'),
      owner: ti.text('Security', '安全组'),
    },
  ]);

  const cards = $derived(
    [...customCards, ...seedCards]
      .filter((c) => !removedIds[c.id])
      .map((c) => editedCards[c.id] ?? c),
  );

  let modalOpen = $state(false);
  let editingId = $state<string | null>(null);
  let draftTitle = $state('');
  let draftOwner = $state('Operations');
  let draftCategory = $state<CardCategory>('quality');
  let draftBadge = $state('Draft');
  let draftDescription = $state('');

  const scopeOptions = $derived([
    { value: 'all' as const, label: ti.text('All', '全部') },
    { value: 'quality' as const, label: ti.text('Quality Inspection', '质量检验') },
    { value: 'policy' as const, label: ti.text('Rule Policies', '规则策略') },
    { value: 'service' as const, label: ti.text('Service Capabilities', '服务能力') },
  ]);

  const categoryModalOptions = $derived([
    { value: 'quality' as const, label: ti.text('Quality Inspection', '质量检验') },
    { value: 'policy' as const, label: ti.text('Rule Policies', '规则策略') },
    { value: 'service' as const, label: ti.text('Service Capabilities', '服务能力') },
  ]);

  const visibleCards = $derived(cards.filter((card) => {
    if (cardScope !== 'all' && card.category !== cardScope) return false;
    const q = query.trim().toLowerCase();
    return !q || `${card.title} ${card.description} ${card.badge} ${card.owner}`.toLowerCase().includes(q);
  }));

  function openAddModal(): void {
    editingId = null;
    draftTitle = '';
    draftOwner = ti.text('Operations', '运营团队');
    draftCategory = cardScope === 'all' ? 'quality' : cardScope;
    draftBadge = ti.text('Draft', '草稿');
    draftDescription = ti.text('Configured via interactive catalog modal.', '通过卡片配置弹窗创建的能力项。');
    modalOpen = true;
  }

  function openEditModal(card: CatalogCard): void {
    editingId = card.id;
    draftTitle = card.title;
    draftOwner = card.owner;
    draftCategory = card.category;
    draftBadge = card.badge;
    draftDescription = card.description;
    modalOpen = true;
  }

  function saveCardModal(): void {
    const cleanTitle = draftTitle.trim();
    if (!cleanTitle) {
      toast.error(ti.text('Card title is required', '请填写卡片标题'));
      return;
    }
    if (editingId) {
      const updated: CatalogCard = {
        id: editingId,
        title: cleanTitle,
        owner: draftOwner.trim() || ti.text('Operations', '运营团队'),
        category: draftCategory,
        badge: draftBadge.trim() || ti.text('Updated', '已更新'),
        description: draftDescription.trim() || ti.text('Updated catalog card', '已更新卡片描述'),
      };
      if (customCards.some((c) => c.id === editingId)) {
        customCards = customCards.map((c) => (c.id === editingId ? updated : c));
      } else {
        editedCards = { ...editedCards, [editingId]: updated };
      }
      toast.success(ti.text(`Updated "${cleanTitle}"`, `已更新 "${cleanTitle}"`));
    } else {
      customCards = [
        {
          id: `c-custom-${customCards.length + 1}`,
          category: draftCategory,
          title: cleanTitle,
          description: draftDescription.trim() || ti.text('Added interactively from the card list template modal.', '从卡片列表模板弹窗新增。'),
          badge: draftBadge.trim() || ti.text('Draft', '草稿'),
          owner: draftOwner.trim() || ti.text('Operations', '运营团队'),
        },
        ...customCards,
      ];
      toast.success(ti.text(`Created "${cleanTitle}"`, `已创建 "${cleanTitle}"`));
    }
    modalOpen = false;
  }

  function cloneCard(card: CatalogCard): void {
    const copy: CatalogCard = {
      ...card,
      id: `c-copy-${customCards.length + 1}`,
      title: `${card.title} (${ti.text('Copy', '副本')})`,
      badge: ti.text('Draft', '草稿'),
    };
    customCards = [copy, ...customCards];
    toast.info(ti.text(`Cloned "${card.title}"`, `已复制 "${card.title}"`));
  }

  function removeCard(id: string): void {
    if (customCards.some((c) => c.id === id)) {
      customCards = customCards.filter((c) => c.id !== id);
    } else {
      removedIds = { ...removedIds, [id]: true };
    }
    toast.success(ti.text('Removed card from catalog', '已从目录移除卡片'));
  }
</script>

<CardListTemplate
  title={ti.text('Resource Catalog', '能力卡片列表')}
  description={ti.text(
    '3-category capability showcase (Quality Inspection, Rule Policies, Service Capabilities) with inline tile creation.',
    '按质量检验、规则策略、服务能力三大分类组织的能力卡片库，支持网格内联新建与配置编辑。',
  )}
>
  {#snippet tabs()}
    <SegmentedControl options={scopeOptions} bind:value={cardScope} ariaLabel={ti.text('Card category', '卡片分类')} />
  {/snippet}

  {#snippet filters()}
    <Input
      class="max-w-xs"
      placeholder={ti.text('Search cards...', '搜索卡片标题或描述…')}
      aria-label={ti.text('Search cards', '搜索卡片')}
      bind:value={query}
    />
  {/snippet}

  {#snippet items()}
    <Grid columns={3} gap="md">
      <button
        type="button"
        onclick={openAddModal}
        class="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card/50 p-5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
      >
        <Plus class="h-5 w-5" aria-hidden="true" />
        <span>{ti.text('+ Add card', '+ 新建卡片')}</span>
      </button>

      {#each visibleCards as card (card.id)}
        <ProCard title={card.title} subTitle={card.owner} headerBordered hoverable>
          {#snippet extra()}
            <Badge variant={card.badge === 'Critical' || card.badge === '核心' ? 'destructive' : 'secondary'}>
              {card.badge}
            </Badge>
          {/snippet}
          <p class="text-xs leading-relaxed text-muted-foreground">{card.description}</p>
          {#snippet actions()}
            <div class="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onclick={() => cloneCard(card)}>
                {ti.text('Clone', '复制')}
              </Button>
              <Button variant="outline" size="sm" onclick={() => openEditModal(card)}>
                {ti.text('Configure', '配置')}
              </Button>
              <Button variant="ghost" size="sm" class="text-destructive" onclick={() => removeCard(card.id)}>
                {ti.text('Remove', '移除')}
              </Button>
            </div>
          {/snippet}
        </ProCard>
      {/each}
    </Grid>
    {#if visibleCards.length === 0}
      <p class="py-6 text-center text-sm text-muted-foreground" role="status">
        {ti.text('No matching cards found.', '暂无匹配的卡片。')}
      </p>
    {/if}
  {/snippet}
</CardListTemplate>

<Modal.Root bind:open={modalOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>
        {editingId ? ti.text('Configure Catalog Card', '编辑能力卡片') : ti.text('Create Catalog Card', '新建能力卡片')}
      </Modal.Title>
      <Modal.Description>
        {ti.text('Update metadata and visibility attributes for this catalog playbook.', '配置该卡片的名称、归属、分类与说明。')}
      </Modal.Description>
    </Modal.Header>
    <div class="grid gap-3 py-3 text-xs">
      <label class="grid gap-1 text-muted-foreground">
        <span>{ti.text('Title *', '标题 *')}</span>
        <Input
          aria-label={ti.text('Card title', '卡片标题')}
          placeholder={ti.text('Playbook title', '输入卡片标题')}
          bind:value={draftTitle}
        />
      </label>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-muted-foreground">
          <span>{ti.text('Owner', '负责人')}</span>
          <Input aria-label={ti.text('Card owner', '卡片负责人')} bind:value={draftOwner} />
        </label>
        <label class="grid gap-1 text-muted-foreground">
          <span>{ti.text('Badge', '状态徽标')}</span>
          <Input aria-label={ti.text('Card badge', '卡片标签')} bind:value={draftBadge} />
        </label>
      </div>
      <div class="grid gap-1 text-muted-foreground">
        <span>{ti.text('Category', '所属分类')}</span>
        <SegmentedControl
          options={categoryModalOptions}
          bind:value={draftCategory}
          ariaLabel={ti.text('Card category selector', '卡片分类选择')}
        />
      </div>
      <label class="grid gap-1 text-muted-foreground">
        <span>{ti.text('Description', '描述说明')}</span>
        <Textarea rows={3} aria-label={ti.text('Card description', '卡片描述')} bind:value={draftDescription} />
      </label>
    </div>
    <Modal.Footer>
      <Button variant="outline" size="sm" onclick={() => { modalOpen = false; }}>
        {ti.text('Cancel', '取消')}
      </Button>
      <Button size="sm" onclick={saveCardModal}>
        {editingId ? ti.text('Save changes', '保存修改') : ti.text('Create card', '创建卡片')}
      </Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
