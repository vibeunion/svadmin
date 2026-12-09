<script lang="ts">
  import { untrack } from 'svelte';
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

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  interface CatalogCard {
    id: string;
    category: 'quality' | 'service';
    title: string;
    description: string;
    badge: string;
    owner: string;
  }

  let cardScope = $state<'all' | 'quality' | 'service'>('all');
  let query = $state('');
  let cards = $state<CatalogCard[]>([
    { id: 'c1', category: 'quality', title: 'Operations Handbook', description: 'Ownership, escalation paths, and strict service level objectives.', badge: 'Updated', owner: 'Platform' },
    { id: 'c2', category: 'service', title: 'Customer Onboarding Kit', description: 'Interactive milestone checklist, provisioning runbook, and SLA templates.', badge: 'Template', owner: 'Success' },
    { id: 'c3', category: 'quality', title: 'Incident Response Playbook', description: 'Automated detection triage, rollback gates, and postmortem schedule.', badge: 'Critical', owner: 'SRE' },
    { id: 'c4', category: 'service', title: 'Zero-Trust Access Bundle', description: 'Pre-configured OIDC roles, SCIM provisioning, and audit retention.', badge: 'Verified', owner: 'Security' },
  ]);

  let modalOpen = $state(false);
  let editingId = $state<string | null>(null);
  let draftTitle = $state('');
  let draftOwner = $state('Operations');
  let draftCategory = $state<'quality' | 'service'>('quality');
  let draftBadge = $state('Draft');
  let draftDescription = $state('');

  const scopeOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'quality' as const, label: 'Quality' },
    { value: 'service' as const, label: 'Service' },
  ];

  const visibleCards = $derived(cards.filter((card) => {
    if (cardScope !== 'all' && card.category !== cardScope) return false;
    const q = query.trim().toLowerCase();
    return !q || `${card.title} ${card.description} ${card.badge} ${card.owner}`.toLowerCase().includes(q);
  }));

  function openAddModal(): void {
    editingId = null;
    draftTitle = '';
    draftOwner = 'Operations';
    draftCategory = cardScope === 'service' ? 'service' : 'quality';
    draftBadge = 'Draft';
    draftDescription = 'Configured via interactive catalog modal.';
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
      toast.error('Card title is required');
      return;
    }
    if (editingId) {
      cards = cards.map((c) =>
        c.id === editingId
          ? {
              ...c,
              title: cleanTitle,
              owner: draftOwner.trim() || 'Operations',
              category: draftCategory,
              badge: draftBadge.trim() || 'Updated',
              description: draftDescription.trim() || c.description,
            }
          : c,
      );
      toast.success(`Updated "${cleanTitle}"`);
    } else {
      cards = [
        {
          id: `c-${Date.now()}`,
          category: draftCategory,
          title: cleanTitle,
          description: draftDescription.trim() || 'Added interactively from the card list modal.',
          badge: draftBadge.trim() || 'Draft',
          owner: draftOwner.trim() || 'Operations',
        },
        ...cards,
      ];
      toast.success(`Created "${cleanTitle}"`);
    }
    modalOpen = false;
  }

  function cloneCard(card: CatalogCard): void {
    const copy: CatalogCard = {
      ...card,
      id: `c-copy-${Date.now()}`,
      title: `${card.title} (Copy)`,
      badge: 'Draft',
    };
    cards = [copy, ...cards];
    toast.info(`Cloned "${card.title}"`);
  }

  function removeCard(id: string): void {
    cards = cards.filter((c) => c.id !== id);
    toast.success('Removed card from catalog');
  }
</script>

<CardListTemplate
  title="Resource Catalog"
  description="Filterable card gallery with interactive creation, cloning, inline configuration modal, and deletion."
>
  {#snippet tabs()}
    <SegmentedControl options={scopeOptions} bind:value={cardScope} ariaLabel="Card category" />
  {/snippet}

  {#snippet filters()}
    <Input class="max-w-xs" placeholder="Search cards..." aria-label="Search cards" bind:value={query} />
  {/snippet}

  {#snippet addCard()}
    <Button variant="outline" size="sm" onclick={openAddModal}>+ Add card</Button>
  {/snippet}

  {#snippet items()}
    {#if visibleCards.length === 0}
      <p class="py-8 text-center text-sm text-muted-foreground" role="status">No matching cards found.</p>
    {:else}
      <Grid columns={3} gap="md">
        {#each visibleCards as card (card.id)}
          <ProCard title={card.title} subTitle={card.owner} headerBordered hoverable>
            {#snippet extra()}
              <Badge variant={card.badge === 'Critical' ? 'destructive' : 'secondary'}>{card.badge}</Badge>
            {/snippet}
            <p class="text-xs leading-relaxed text-muted-foreground">{card.description}</p>
            {#snippet actions()}
              <div class="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm" onclick={() => cloneCard(card)}>Clone</Button>
                <Button variant="outline" size="sm" onclick={() => openEditModal(card)}>Configure</Button>
                <Button variant="ghost" size="sm" class="text-destructive" onclick={() => removeCard(card.id)}>Remove</Button>
              </div>
            {/snippet}
          </ProCard>
        {/each}
      </Grid>
    {/if}
  {/snippet}
</CardListTemplate>

<Modal.Root bind:open={modalOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>{editingId ? 'Configure Catalog Card' : 'Create Catalog Card'}</Modal.Title>
      <Modal.Description>Update metadata and visibility attributes for this catalog playbook.</Modal.Description>
    </Modal.Header>
    <div class="grid gap-3 py-3 text-xs">
      <label class="grid gap-1 text-muted-foreground">
        <span>Title *</span>
        <Input aria-label="Card title" placeholder="Playbook title" bind:value={draftTitle} />
      </label>
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="grid gap-1 text-muted-foreground">
          <span>Owner</span>
          <Input aria-label="Card owner" bind:value={draftOwner} />
        </label>
        <label class="grid gap-1 text-muted-foreground">
          <span>Badge</span>
          <Input aria-label="Card badge" bind:value={draftBadge} />
        </label>
      </div>
      <div class="grid gap-1 text-muted-foreground">
        <span>Category</span>
        <SegmentedControl
          options={[
            { value: 'quality' as const, label: 'Quality' },
            { value: 'service' as const, label: 'Service' },
          ]}
          bind:value={draftCategory}
          ariaLabel="Card category selector"
        />
      </div>
      <label class="grid gap-1 text-muted-foreground">
        <span>Description</span>
        <Textarea rows={3} aria-label="Card description" bind:value={draftDescription} />
      </label>
    </div>
    <Modal.Footer>
      <Button variant="outline" size="sm" onclick={() => { modalOpen = false; }}>Cancel</Button>
      <Button size="sm" onclick={saveCardModal}>{editingId ? 'Save changes' : 'Create card'}</Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
