<script lang="ts">
  import {
    Badge,
    Button,
    Carousel,
    Countdown,
    Masonry,
    MentionsInput,
    NumberInput,
    OtpInput,
    OverflowList,
    Rate,
    Slider,
    Splitter,
    SplitterPanel,
    Statistic,
    Timeline,
    Watermark,
    type MentionOption,
    type TimelineEntry,
  } from '../src/primitives/index.js';

  type StoryKind = 'layout-overflow' | 'feedback-timeline' | 'inputs-controls';

  let { kind = 'layout-overflow' }: { kind?: StoryKind } = $props();

  const overflowTags = [
    'Production',
    'North-America',
    'SLA-99.9',
    'Zero-Trust',
    'Audit-Ready',
    'Multi-Region',
    'TLS-1.3',
  ];

  const masonryCards = [
    { id: 'm1', title: 'Ingress Gateway', detail: 'Zero-downtime blue/green routing', height: 'min-h-20' },
    { id: 'm2', title: 'Billing Pipeline', detail: 'Daily invoice settlement and metering checks with automated reconciliation', height: 'min-h-28' },
    { id: 'm3', title: 'Audit Vault', detail: 'Immutable event retention', height: 'min-h-16' },
    { id: 'm4', title: 'Policy Engine', detail: 'ABAC & RBAC rule evaluation', height: 'min-h-24' },
  ];

  const timelineItems: TimelineEntry[] = [
    { id: 't1', title: 'Schema Validated', description: 'TypeBox contracts verified', time: '09:00', tone: 'success' },
    { id: 't2', title: 'Canary Rollout', description: '10% traffic shifted to v2.4', time: '09:15', tone: 'info', active: true },
    { id: 't3', title: 'Full Promotion', description: 'Awaiting SRE sign-off', time: '09:45', tone: 'neutral' },
  ];

  const slides = [
    { title: 'Cluster Overview', summary: '99.98% availability across 4 regions' },
    { title: 'Security Posture', summary: 'All OIDC certificates valid for 180+ days' },
    { title: 'Cost Efficiency', summary: '14% lower compute spend month-over-month' },
  ];

  const mentionUsers: MentionOption[] = [
    { id: 'ada', label: 'ada.lovelace', type: 'user', subtitle: 'Platform Lead' },
    { id: 'grace', label: 'grace.hopper', type: 'user', subtitle: 'SRE Director' },
  ];

  let carouselIndex = $state(0);
  let quantity = $state<number | null>(12);
  let sliderValue = $state(60);
  let rating = $state(4);
  let otpCode = $state('482190');
  let noteText = $state('Assign review to @ada.lovelace');
  let submittedCount = $state(0);
</script>

{#if kind === 'layout-overflow'}
  <div class="space-y-4" data-story="primitives-layout-overflow">
    <Watermark content="SVADMIN PREVIEW" opacity={0.08}>
      <div class="rounded-lg border border-border bg-card p-4 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-foreground">Splitter, OverflowList & Masonry</h2>
          <Badge variant="outline">Primitives</Badge>
        </div>

        <Splitter layout="horizontal" class="min-h-32 rounded-md border border-border">
          <SplitterPanel defaultSize={40} min={20}>
            <div class="p-3 text-xs text-muted-foreground">
              Left Navigation Pane (Resizable)
            </div>
          </SplitterPanel>
          <SplitterPanel defaultSize={60} min={30}>
            <div class="p-3 space-y-2">
              <div class="text-xs font-medium text-foreground">Overflow Policy Tags</div>
              <OverflowList items={overflowTags} maxVisible={4} overflowLabel="+3 more">
                {#snippet item(tag)}
                  <Badge variant="secondary">{tag}</Badge>
                {/snippet}
              </OverflowList>
            </div>
          </SplitterPanel>
        </Splitter>

        <Masonry items={masonryCards} columns={{ xs: 1, sm: 2, md: 2, lg: 4 }} gutter={12}>
          {#snippet item(card)}
            <div class={`rounded-md border border-border bg-background p-3 ${card.height}`}>
              <div class="text-xs font-semibold text-foreground">{card.title}</div>
              <p class="mt-1 text-xs text-muted-foreground">{card.detail}</p>
            </div>
          {/snippet}
        </Masonry>
      </div>
    </Watermark>
  </div>
{:else if kind === 'feedback-timeline'}
  <div class="grid gap-4 md:grid-cols-2" data-story="primitives-feedback-timeline">
    <div class="rounded-lg border border-border bg-card p-4 space-y-4">
      <div class="grid grid-cols-2 gap-3">
        <Statistic title="Active Tenants" value={1284} groupSeparator trend="up" trendLabel="+12.4%" />
        <Countdown title="Maintenance Window" duration={3600 * 1000} />
      </div>
      <Carousel count={slides.length} bind:index={carouselIndex} ariaLabel="Operational highlights">
        {#snippet children(idx)}
          <div class="rounded-md border border-border bg-muted/20 p-4">
            <div class="text-sm font-semibold text-foreground">{slides[idx]?.title}</div>
            <p class="mt-1 text-xs text-muted-foreground">{slides[idx]?.summary}</p>
          </div>
        {/snippet}
      </Carousel>
      <div class="flex items-center justify-between text-xs text-muted-foreground">
        <span>Active slide: {carouselIndex + 1} / {slides.length}</span>
        <Button type="button" size="sm" variant="outline" onclick={() => { carouselIndex = (carouselIndex + 1) % slides.length; }}>
          Advance Slide
        </Button>
      </div>
    </div>

    <div class="rounded-lg border border-border bg-card p-4 space-y-3">
      <h2 class="text-sm font-semibold text-foreground">Deployment Timeline</h2>
      <Timeline items={timelineItems} />
    </div>
  </div>
{:else}
  <div class="max-w-2xl rounded-lg border border-border bg-card p-5 space-y-4" data-story="primitives-inputs-controls">
    <h2 class="text-sm font-semibold text-foreground">Specialized Primitive Controls</h2>
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="space-y-1.5">
        <label for="prim-qty" class="block text-xs font-medium text-foreground">Seat Allocation</label>
        <NumberInput id="prim-qty" bind:value={quantity} min={1} max={100} controls />
      </div>
      <div class="space-y-1.5">
        <span class="block text-xs font-medium text-foreground">Service Quality Score</span>
        <Rate bind:value={rating} allowHalf />
      </div>
    </div>

    <div class="space-y-1.5">
      <span class="block text-xs font-medium text-foreground">CPU Target ({sliderValue}%)</span>
      <Slider bind:value={sliderValue} min={10} max={100} ariaLabel="CPU Target percentage" />
    </div>

    <div class="space-y-1.5">
      <span class="block text-xs font-medium text-foreground">MFA Verification Code</span>
      <OtpInput bind:value={otpCode} length={6} aria-label="MFA verification code" />
    </div>

    <div class="space-y-1.5">
      <label for="prim-mentions" class="block text-xs font-medium text-foreground">Release Note (@ mention)</label>
      <MentionsInput
        id="prim-mentions"
        bind:value={noteText}
        users={mentionUsers}
        placeholder="Mention a teammate with @"
      />
    </div>

    <div class="flex items-center justify-between pt-2">
      <span class="text-xs text-muted-foreground" data-testid="primitives-summary">
        Seats: {quantity ?? 0} · Rating: {rating} · Submissions: {submittedCount}
      </span>
      <Button type="button" size="sm" onclick={() => { submittedCount += 1; }}>
        Apply Primitive Settings
      </Button>
    </div>
  </div>
{/if}
