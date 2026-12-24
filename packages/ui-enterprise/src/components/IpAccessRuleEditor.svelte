<script lang="ts" module>
  import { validateIpRuleValue as validatePattern } from './ip-access-rules.js';
  import type { IpAccessMode, IpAccessRule as AccessRule, IpRuleAction as RuleAction, IpRuleType as RuleType } from './ip-access-rules.js';
  export const validateIpRuleValue = validatePattern;
  export type IpAccessRule = AccessRule;
  export type IpRuleAction = RuleAction;
  export type IpRuleType = RuleType;

  export interface IpAccessRuleEditorProps {
    rules?: IpAccessRule[];
    mode?: IpAccessMode;
    currentClientIp?: string;
    resolveClientIp?: () => Promise<string>;
    busy?: boolean;
    class?: string;
    onChange?: (rules: IpAccessRule[]) => void | Promise<void>;
    onAddMyIp?: (ip: string) => void | Promise<void>;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import Plus from '@lucide/svelte/icons/plus';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import { Input } from '@svadmin/ui/components/ui/input/index.js';
  import { Badge } from '@svadmin/ui/components/ui/badge/index.js';
  import { Sheet } from '@svadmin/ui/components/ui/sheet/index.js';
  import { ipRuleState, lockoutError, ruleTimingError } from './ip-access-rules.js';

  let { rules = $bindable([]), mode = 'WHITELIST', currentClientIp = '', resolveClientIp,
    busy: pending = $bindable(false), class: className = '', onChange, onAddMyIp }: IpAccessRuleEditorProps = $props();
  const uid = $props.id();
  let searchQuery = $state('');
  let typeFilter = $state<'ALL' | IpRuleType>('ALL');
  let actionFilter = $state<'ALL' | IpRuleAction>('ALL');
  let modalOpen = $state(false);
  let editId = $state<string | null>(null);
  let editType = $state<IpRuleType>('SINGLE');
  let editValue = $state('');
  let editAction = $state<IpRuleAction>('ALLOW');
  let editDescription = $state('');
  let editExpiration = $state('PERMANENT');
  let originalExpiration = $state<string | null>(null);
  let editStartsAt = $state('');
  let errorMessage = $state('');
  let validationError = $state('');
  let now = $state(Date.now());
  let patternInput = $state<HTMLInputElement | null>(null);
  let detectedIp = $state('');
  let editSnapshot = $state('');
  const clientIp = $derived(currentClientIp.trim() || detectedIp);
  const currentIpValid = $derived(validateIpRuleValue('SINGLE', clientIp).valid);
  const filteredRules = $derived(rules.filter(rule =>
    (typeFilter === 'ALL' || rule.type === typeFilter) && (actionFilter === 'ALL' || rule.action === actionFilter)
    && `${rule.value} ${rule.description ?? ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())));

  onMount(() => {
    const timer = setInterval(() => { now = Date.now(); }, 1000);
    return () => clearInterval(timer);
  });

  function localDate(iso?: string | null): string {
    if (!iso || !Number.isFinite(Date.parse(iso))) return '';
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 23);
  }

  function openRule(rule?: IpAccessRule) {
    editSnapshot = policySnapshot();
    editId = rule?.id ?? null;
    editType = rule?.type ?? 'SINGLE';
    editValue = rule?.value ?? '';
    editAction = rule?.action ?? (mode === 'WHITELIST' ? 'ALLOW' : 'DENY');
    editDescription = rule?.description ?? '';
    originalExpiration = rule?.expiresAt ?? null;
    editExpiration = rule ? 'KEEP' : 'PERMANENT';
    editStartsAt = localDate(rule?.startsAt);
    validationError = '';
    errorMessage = '';
    modalOpen = true;
  }

  function policySnapshot(): string {
    return JSON.stringify({ rules, mode, clientIp });
  }

  async function commitRules(nextRules: IpAccessRule[]): Promise<boolean> {
    if (pending) return false;
    errorMessage = lockoutError(nextRules, mode, clientIp, Date.now()) ?? '';
    if (errorMessage) return false;
    pending = true;
    const previousSnapshot = policySnapshot();
    const submittedSnapshot = JSON.stringify({ rules: nextRules, mode, clientIp });
    try {
      await onChange?.(nextRules.map(rule => ({ ...rule })));
      if (![previousSnapshot, submittedSnapshot].includes(policySnapshot())) {
        errorMessage = 'Policy changed while saving. Reload the latest policy before continuing.';
        return false;
      }
      rules = nextRules;
      return true;
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Unable to save rules. Try again.';
      return false;
    } finally { pending = false; }
  }

  async function detectClientIp() {
    if (!resolveClientIp || pending) return;
    pending = true;
    errorMessage = '';
    try {
      const resolved = (await resolveClientIp()).trim();
      if (!validateIpRuleValue('SINGLE', resolved).valid) throw new Error('The server returned an invalid client IP.');
      detectedIp = resolved;
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Unable to detect client IP. Try again.';
    } finally { pending = false; }
  }

  onMount(() => { if (!currentClientIp && resolveClientIp) void detectClientIp(); });

  async function trustCurrentIp() {
    if (!currentIpValid || pending) return;
    const existing = rules.find(rule => rule.type === 'SINGLE' && rule.value.trim() === clientIp && rule.action === 'ALLOW');
    const trusted: IpAccessRule = { ...existing, id: existing?.id ?? crypto.randomUUID(), type: 'SINGLE',
      value: clientIp, action: 'ALLOW', enabled: true, startsAt: null, expiresAt: null,
      description: existing?.description ?? 'Current administrator IP' };
    if (await commitRules([trusted, ...rules.filter(rule => rule.id !== trusted.id)])) {
      try { await onAddMyIp?.(clientIp); }
      catch (error) { errorMessage = error instanceof Error ? error.message : 'The IP was saved, but the notification callback failed.'; }
    }
  }

  function expiration(): string | null {
    if (editExpiration === 'KEEP') return originalExpiration;
    const hours = { '2H': 2, '24H': 24, '7D': 168 }[editExpiration as '2H' | '24H' | '7D'];
    const activation = editStartsAt ? Date.parse(editStartsAt) : Date.now();
    return hours ? new Date(Math.max(Date.now(), activation) + hours * 3_600_000).toISOString() : null;
  }

  async function saveRule(event: SubmitEvent) {
    event.preventDefault();
    if (editSnapshot !== policySnapshot()) {
      errorMessage = 'Policy changed while editing. Close and reopen the editor before saving.';
      return;
    }
    validationError = validateIpRuleValue(editType, editValue).error ?? '';
    if (editStartsAt && !Number.isFinite(Date.parse(editStartsAt))) validationError = 'Invalid activation date.';
    if (validationError) { patternInput?.focus(); return; }
    const existing = rules.find(rule => rule.id === editId);
    const startsAt = editStartsAt === localDate(existing?.startsAt)
      ? existing?.startsAt ?? null : editStartsAt ? new Date(editStartsAt).toISOString() : null;
    const next: IpAccessRule = { ...existing, id: editId ?? crypto.randomUUID(), type: editType,
      value: editValue.trim(), action: editAction, description: editDescription.trim(),
      enabled: existing?.enabled ?? true, startsAt,
      expiresAt: expiration() };
    validationError = ruleTimingError(next) ?? '';
    if (validationError) return;
    const updated = editId ? rules.map(rule => rule.id === editId ? next : { ...rule }) : [next, ...rules];
    if (await commitRules(updated)) modalOpen = false;
  }

  function toggleRule(rule: IpAccessRule) {
    void commitRules(rules.map(current => ({ ...current, enabled: current.id === rule.id ? !current.enabled : current.enabled })));
  }

  function countdown(rule: IpAccessRule): string {
    const state = ipRuleState(rule, now);
    const deadline = state === 'Scheduled' ? rule.startsAt : rule.expiresAt;
    if (state === 'Expired' || state === 'Invalid' || state === 'Disabled') return state;
    if (!deadline) return 'Permanent';
    const seconds = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
    return `${state === 'Scheduled' ? 'Starts in' : 'Expires in'} ${Math.floor(seconds / 3600)}h ${Math.floor(seconds / 60) % 60}m ${seconds % 60}s`;
  }
</script>

<section class="ip-editor min-w-0 bg-card text-[length:var(--svadmin-text-body,0.875rem)] text-foreground {className}" data-svadmin-component="IpAccessRuleEditor" aria-labelledby={`${uid}-title`} aria-busy={pending}>
  <header class="ip-header flex flex-wrap items-start gap-3 border-b border-border pb-4 sm:items-center">
    <h2 id={`${uid}-title`} class="m-0 flex items-center gap-2 text-[length:var(--svadmin-text-section,1rem)] font-medium"><ShieldCheck size={20} aria-hidden="true" /> IP Access Control Rules</h2>
    <span class="ip-mode me-auto text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground">{mode === 'WHITELIST' ? 'Whitelist Mode' : 'Blacklist Mode'}</span>
    <Button size="sm" onclick={() => openRule()} disabled={pending}><Plus size={16} aria-hidden="true" />Add IP Rule</Button>
  </header>
  <div class="ip-client flex flex-wrap items-center gap-3 py-4">
    <span class="me-auto flex min-w-0 flex-wrap items-center gap-2"><MapPin size={16} aria-hidden="true" />Current IP: <strong class="font-medium break-words [overflow-wrap:anywhere]">{clientIp || 'Unavailable'}</strong></span>
    {#if resolveClientIp}<Button variant="outline" size="sm" disabled={pending} onclick={detectClientIp}>Detect IP</Button>{/if}
    <Button variant="outline" size="sm" disabled={pending || !currentIpValid} onclick={trustCurrentIp}>Trust My IP</Button>
  </div>
  {#if errorMessage && !modalOpen}<p role="alert" class="ip-error text-[length:var(--svadmin-text-label,0.875rem)] leading-normal text-destructive [overflow-wrap:anywhere]">{errorMessage}</p>{/if}
  <div class="ip-filters mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(160px,1fr)_repeat(2,minmax(120px,160px))]">
    <Input aria-label="Search IP rules" placeholder="Filter by IP, CIDR or description..." bind:value={searchQuery} />
    <select aria-label="Rule type filter" bind:value={typeFilter} class="svadmin-select">
      <option value="ALL">All Types</option><option value="SINGLE">Single IP</option><option value="CIDR">CIDR Subnet</option><option value="RANGE">IP Range</option>
    </select>
    <select aria-label="Rule action filter" bind:value={actionFilter} class="svadmin-select">
      <option value="ALL">All Actions</option><option value="ALLOW">ALLOW</option><option value="DENY">DENY</option>
    </select>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (键盘用户需要滚动宽表格。) -->
  <div class="ip-table-scroll max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" tabindex="0" role="region" aria-label="IP access rules">
    <table class="w-full border-collapse text-start text-[length:var(--svadmin-text-label,0.875rem)]">
      <thead><tr><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">Status</th><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">IP / CIDR Pattern</th><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">Type</th><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">Action</th><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">Validity</th><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">Description</th><th scope="col" class="border-b border-border bg-muted p-3 font-medium whitespace-nowrap sm:px-4">Operations</th></tr></thead>
      <tbody>
        {#each filteredRules as rule (rule.id)}
          <tr class="hover:bg-accent">
            <td class="border-b border-border p-3 align-middle sm:px-4"><button type="button" role="switch" class="svadmin-switch" data-state={rule.enabled ? 'checked' : 'unchecked'}
              aria-checked={rule.enabled} disabled={pending} aria-label={`Toggle ${rule.value}`} onclick={() => toggleRule(rule)}>
              <span class="svadmin-switch-thumb"></span></button><span class="ip-state mt-1 block text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground">{ipRuleState(rule, now)}</span></td>
            <td class="ip-pattern min-w-[140px] border-b border-border p-3 align-middle font-mono tracking-normal [overflow-wrap:anywhere] sm:px-4">{rule.value}</td><td class="border-b border-border p-3 align-middle sm:px-4">{rule.type}</td>
            <td class="border-b border-border p-3 align-middle sm:px-4"><Badge variant={rule.action === 'ALLOW' ? 'subtle-success' : 'subtle-destructive'}>{rule.action}</Badge></td>
            <td class="ip-validity min-w-[170px] border-b border-border p-3 align-middle tabular-nums sm:px-4"><span>{countdown(rule)}</span>{#if rule.expiresAt}<time class="mt-1 block text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground" datetime={rule.expiresAt}>{new Date(rule.expiresAt).toLocaleString()}</time>{/if}</td>
            <td class="ip-description max-w-[240px] min-w-[120px] border-b border-border p-3 align-middle [overflow-wrap:anywhere] sm:px-4">{rule.description || '-'}</td>
            <td class="border-b border-border p-3 align-middle sm:px-4"><div class="ip-actions flex flex-nowrap items-center gap-1">
              <Button variant="text" size="icon-sm" aria-label={`Edit ${rule.value}`} title="Edit rule" disabled={pending} onclick={() => openRule(rule)}><Pencil size={16} aria-hidden="true" /></Button>
              <Button variant="text" size="icon-sm" aria-label={`Delete ${rule.value}`} title="Delete rule" disabled={pending} onclick={() => { void commitRules(rules.filter(current => current.id !== rule.id)); }}><Trash2 size={16} aria-hidden="true" /></Button>
            </div></td>
          </tr>
        {:else}<tr><td colspan="7" class="ip-empty px-4 py-10 text-center text-muted-foreground">No IP access rules found.</td></tr>{/each}
      </tbody>
    </table>
  </div>
</section>

<Sheet bind:open={modalOpen} class="svadmin-ip-rule-modal !inset-[50%_auto_auto_50%] !h-auto !max-h-[calc(100dvh-32px)] !w-[min(520px,calc(100vw-32px))] !max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[var(--radius)] border border-border !p-0" role="dialog" aria-modal="true"
  closeOnOverlayClick={false}
  aria-labelledby={`${uid}-modal-title`} aria-describedby={`${uid}-modal-description`}
  closeLabel="Close rule editor" onCloseRequest={close => { if (!pending) close(); }}>
  <form onsubmit={saveRule}>
    <header class="ip-modal-header border-b border-border pt-5 pe-12 pb-4 ps-6"><h3 id={`${uid}-modal-title`} class="m-0 text-[length:var(--svadmin-text-section,1rem)] font-medium">{editId ? 'Edit IP Access Rule' : 'Add IP Access Rule'}</h3>
      <p id={`${uid}-modal-description`} class="mt-2 mb-0 text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground">IPv4 / IPv6</p></header>
    <fieldset class="m-0 grid min-w-0 gap-2 border-0 px-6 py-5" disabled={pending}>
      <label class="mt-1 text-[length:var(--svadmin-text-label,0.875rem)]" for={`${uid}-type`}>Rule Type</label>
      <select id={`${uid}-type`} bind:value={editType} class="svadmin-select"><option value="SINGLE">Single IP</option><option value="CIDR">CIDR Subnet</option><option value="RANGE">IP Range</option></select>
      <label class="mt-1 text-[length:var(--svadmin-text-label,0.875rem)]" for={`${uid}-pattern`}>IP / Pattern Value</label>
      <Input id={`${uid}-pattern`} bind:ref={patternInput} bind:value={editValue} aria-invalid={!!validationError} aria-describedby={validationError ? `${uid}-validation` : undefined} />
      {#if validationError}<p id={`${uid}-validation`} class="ip-error text-[length:var(--svadmin-text-label,0.875rem)] leading-normal text-destructive [overflow-wrap:anywhere]" role="alert">{validationError}</p>{/if}
      <label class="mt-1 text-[length:var(--svadmin-text-label,0.875rem)]" for={`${uid}-action`}>Action</label>
      <select id={`${uid}-action`} bind:value={editAction} class="svadmin-select"><option value="ALLOW">ALLOW</option><option value="DENY">DENY</option></select>
      <label class="mt-1 text-[length:var(--svadmin-text-label,0.875rem)]" for={`${uid}-activation`}>Activation Time</label>
      <Input id={`${uid}-activation`} type="datetime-local" step="0.001" bind:value={editStartsAt} />
      <label class="mt-1 text-[length:var(--svadmin-text-label,0.875rem)]" for={`${uid}-expiration`}>Expiration Period</label>
      <select id={`${uid}-expiration`} bind:value={editExpiration} class="svadmin-select">
        {#if editId}<option value="KEEP">Keep existing expiration</option>{/if}
        <option value="PERMANENT">Permanent</option><option value="2H">2 Hours</option><option value="24H">24 Hours</option><option value="7D">7 Days</option>
      </select>
      <label class="mt-1 text-[length:var(--svadmin-text-label,0.875rem)]" for={`${uid}-description`}>Description</label><Input id={`${uid}-description`} bind:value={editDescription} />
    </fieldset>
    {#if errorMessage}<p role="alert" class="ip-error ip-save-error m-0 px-6 pb-4 text-[length:var(--svadmin-text-label,0.875rem)] leading-normal text-destructive [overflow-wrap:anywhere]">{errorMessage}</p>{/if}
    <footer class="flex justify-end gap-3 border-t border-border px-6 py-4"><Button variant="outline" disabled={pending} onclick={() => { modalOpen = false; }}>Cancel</Button>
      <Button type="submit" disabled={pending}>{pending ? 'Saving...' : 'Save Rule'}</Button></footer>
  </form>
</Sheet>
