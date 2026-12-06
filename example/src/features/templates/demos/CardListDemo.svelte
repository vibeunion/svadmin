<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Badge,
    Button,
    CardListTemplate,
    Grid,
    Input,
    ProCard,
    SegmentedControl,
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

  const scopeOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'quality' as const, label: 'Quality' },
    { value: 'service' as const, label: 'Service' },
  ];

  const visibleCards = $derived(cards.filter((card) => {
    if (cardScope !== 'all' && card.category !== cardScope) return false;
    const q = query.trim().toLowerCase();
    return !q || `${card.title} ${card.description} ${card.badge}`.toLowerCase().includes(q);
  }));

  function handleAddCard(): void {
    const idx = cards.length + 1;
    cards = [
      ...cards,
      {
        id: `c-${idx}`,
        category: idx % 2 === 0 ? 'service' : 'quality',
        title: `Playbook Module #${idx}`,
        description: 'Added interactively from the card list template toolbar.',
        badge: 'Draft',
        owner: 'Operations',
      },
    ];
    toast.success(`Added Playbook Module #${idx}`);
  }
</script>

<CardListTemplate
  title="Resource Catalog"
  description="Filterable card gallery with ProCard metadata, category tabs, and quick creation."
>
  {#snippet tabs()}
    <SegmentedControl options={scopeOptions} bind:value={cardScope} ariaLabel="Card category" />
  {/snippet}

  {#snippet filters()}
    <Input class="max-w-xs" placeholder="Search cards..." aria-label="Search cards" bind:value={query} />
  {/snippet}

  {#snippet addCard()}
    <Button variant="outline" size="sm" onclick={handleAddCard}>+ Add card</Button>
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
              <div class="flex gap-2">
                <Button variant="ghost" size="sm" onclick={() => toast.info(`Copied ${card.title}`)}>Clone</Button>
                <Button variant="outline" size="sm" onclick={() => toast.success(`Opened ${card.title}`)}>Configure</Button>
              </div>
            {/snippet}
          </ProCard>
        {/each}
      </Grid>
    {/if}
  {/snippet}
</CardListTemplate>
