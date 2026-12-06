<script lang="ts">
  import FilterToolbar from '../../../packages/ui/src/components/content/FilterToolbar.svelte';
  import Textarea from '../../../packages/ui/src/components/ui/textarea/textarea.svelte';
  import { Button } from '../../../packages/ui/src/components/ui/button/index.js';

  let query = $state('FA-26-0001');
  let advancedOpen = $state(true);
  let clearCount = $state(0);
  let remark = $state('01234567890123456789');
  let note = $state('已接入中文清空提示');
</script>

<main class="evidence-shell">
  <header class="evidence-header">
    <h1>FilterToolbar &amp; Textarea i18n / maxlength evidence</h1>
    <p class="evidence-copy">Verifies localized zh-CN defaults, FilterToolbar onClear callback, and Textarea native HTML maxlength word-limit support.</p>
  </header>

  <section class="evidence-card" aria-label="FilterToolbar i18n specimen">
    <div class="evidence-card__head">
      <h2>FilterToolbar（默认中文词条 + onClear）</h2>
      <span class="evidence-meta" data-testid="clear-count">已触发清除次数：{clearCount}</span>
    </div>
    <FilterToolbar
      bind:query
      bind:advancedOpen
      activeFilterCount={1}
      onClear={() => { clearCount += 1; }}
    >
      {#snippet actions()}
        <Button variant="outline" size="sm" onclick={() => { query = 'FA-26-0001'; }}>恢复示例关键词</Button>
      {/snippet}
      {#snippet advanced()}
        <div class="evidence-advanced">
          <span>状态：进行中</span>
          <span>当前查询：{query || '（空）'}</span>
        </div>
      {/snippet}
    </FilterToolbar>
  </section>

  <section class="evidence-card" aria-label="Textarea native maxlength specimen">
    <div class="evidence-card__head">
      <h2>Textarea（原生 maxlength + 字数上限 + 中文清空）</h2>
    </div>
    <div class="evidence-textareas">
      <label class="evidence-field">
        <span>原生 maxlength=20（达到上限呈错误提示态）</span>
        <Textarea bind:value={remark} maxlength={20} showWordLimit allowClear rows={3} />
      </label>
      <label class="evidence-field">
        <span>原生 maxlength=100（常规输入态）</span>
        <Textarea bind:value={note} maxlength={100} showWordLimit allowClear rows={3} />
      </label>
    </div>
  </section>
</main>

<style>
  :global(body) { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #f8fafc; color: #0f172a; }
  .evidence-shell { min-height: 100vh; max-width: 1120px; margin: 0 auto; padding: 48px 32px; display: grid; align-content: start; gap: 24px; }
  .evidence-header h1 { margin: 0 0 6px; font-size: 22px; }
  .evidence-copy { margin: 0; color: #475569; font-size: 14px; }
  .evidence-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; display: grid; gap: 16px; }
  .evidence-card__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .evidence-card__head h2 { margin: 0; font-size: 16px; }
  .evidence-meta { font-size: 13px; color: #475569; font-variant-numeric: tabular-nums; }
  .evidence-advanced { display: flex; gap: 20px; padding-top: 8px; font-size: 13px; color: #334155; }
  .evidence-textareas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .evidence-field { display: grid; gap: 8px; font-size: 13px; color: #334155; }
</style>
