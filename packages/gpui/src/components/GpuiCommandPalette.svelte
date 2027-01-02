<script lang="ts">
  import { readGpuiInputValue } from '../bridge.js';
  import type { DesktopWorkbench } from '../workbench.svelte.js';

  interface Props {
    workbench: DesktopWorkbench;
  }

  let { workbench }: Props = $props();

  function handleInput(event: Event): void {
    workbench.commandPalette.setQuery(readGpuiInputValue(event));
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      workbench.commandPalette.moveHighlight(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      workbench.commandPalette.moveHighlight(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      void workbench.commandPalette.executeHighlighted();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      workbench.commandPalette.close();
    }
  }
</script>

{#if workbench.commandPalette.isOpen}
  <div
    class="palette-overlay"
    data-svadmin-component="GpuiCommandPalette"
    data-testid="gpui-command-palette"
  >
    <button
      type="button"
      class="palette-backdrop"
      aria-label="Close command palette"
      data-testid="gpui-command-backdrop"
      onclick={() => workbench.commandPalette.close()}
    ></button>
    <div class="palette-card" role="dialog" aria-label="Command palette">
      <div class="palette-input-row">
        <input
          class="palette-input"
          type="text"
          placeholder="Search resources, actions, or theme..."
          aria-label="Search commands"
          data-testid="gpui-command-input"
          value={workbench.commandPalette.query}
          oninput={handleInput}
          onkeydown={handleKeyDown}
        />
        <button
          type="button"
          class="palette-close-btn"
          data-testid="gpui-command-close"
          onclick={() => workbench.commandPalette.close()}
        >
          Esc
        </button>
      </div>
      <div class="palette-list">
        {#if workbench.commandPalette.filteredCommands.length === 0}
          <div class="palette-empty" data-testid="gpui-command-empty">No matching commands</div>
        {:else}
          {#each workbench.commandPalette.filteredCommands as command, index (command.id)}
            <button
              type="button"
              class={index === workbench.commandPalette.highlightedIndex
                ? 'palette-item palette-item-active'
                : 'palette-item'}
              data-testid={`gpui-command-item-${command.id}`}
              onclick={() => void workbench.commandPalette.executeCommand(command.id)}
            >
              <div class="palette-item-meta">
                <div class="palette-item-label">{command.label}</div>
                {#if command.description}
                  <div class="palette-item-desc">{command.description}</div>
                {/if}
              </div>
              <div class="palette-item-badge">
                {command.shortcut ?? command.category}
              </div>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .palette-overlay {
    position: absolute;
    top: 0px;
    left: 0px;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 72px;
    padding-left: 16px;
    padding-right: 16px;
    z-index: 40;
  }

  .palette-backdrop {
    position: absolute;
    top: 0px;
    left: 0px;
    width: 100%;
    height: 100%;
    border-width: 0px;
    border-style: solid;
    border-color: transparent;
    background-color: var(--sv-gpui-ink);
    opacity: 0.25;
  }

  .palette-card {
    position: relative;
    z-index: 41;
    width: 560px;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border-strong);
    border-radius: 6px;
    overflow: hidden;
  }

  .palette-input-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .palette-input {
    flex: 1;
    padding: 6px 8px;
    font-size: 14px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .palette-close-btn {
    padding: 4px 8px;
    font-size: 12px;
    color: var(--sv-gpui-muted);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .palette-close-btn:hover {
    background-color: var(--sv-gpui-raised-hover);
    color: var(--sv-gpui-ink);
  }

  .palette-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px;
    max-height: 320px;
    overflow-y: auto;
  }

  .palette-empty {
    padding: 20px 12px;
    font-size: 13px;
    color: var(--sv-gpui-muted);
    text-align: center;
  }

  .palette-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 8px 10px;
    text-align: left;
    background-color: var(--sv-gpui-panel);
    color: var(--sv-gpui-ink);
    border-width: 1px;
    border-style: solid;
    border-color: transparent;
    border-radius: 4px;
  }

  .palette-item:hover {
    background-color: var(--sv-gpui-raised);
  }

  .palette-item-active {
    background-color: var(--sv-gpui-accent-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-accent);
  }

  .palette-item-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
  }

  .palette-item-label {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .palette-item-desc {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .palette-item-badge {
    padding: 2px 6px;
    font-size: 11px;
    color: var(--sv-gpui-muted);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }
</style>
