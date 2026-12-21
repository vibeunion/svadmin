<script lang="ts">
  import type {
    CopilotSkillMode,
    CopilotSwitchOption,
  } from '../copilot-conversations.js';

  interface Props {
    readonly skills?: readonly CopilotSkillMode[];
    readonly activeSkillId?: string | null;
    readonly switches?: readonly CopilotSwitchOption[];
    readonly switchValues?: Readonly<Record<string, boolean>>;
    readonly onSelectSkill: (skillId: string | null) => void;
    readonly onToggleSwitch: (switchId: string, nextChecked: boolean) => void;
  }

  let {
    skills = [],
    activeSkillId = null,
    switches = [],
    switchValues = {},
    onSelectSkill,
    onToggleSwitch,
  }: Props = $props();
</script>

{#if skills.length > 0 || switches.length > 0}
  <div class="svadmin-copilot-skillbar" role="toolbar" aria-label="Copilot skills and switches" data-testid="copilot-skill-bar">
    {#each skills as skill (skill.id)}
      {@const active = activeSkillId === skill.id}
      <button
        type="button"
        class="svadmin-copilot-skill-pill"
        aria-pressed={active}
        data-testid="copilot-skill-pill-{skill.id}"
        onclick={() => onSelectSkill(active ? null : skill.id)}
      >
        {skill.label}
      </button>
    {/each}

    {#each switches as sw (sw.id)}
      {@const checked = switchValues[sw.id] ?? Boolean(sw.defaultChecked)}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        class="svadmin-copilot-switch-pill"
        data-testid="copilot-switch-pill-{sw.id}"
        onclick={() => onToggleSwitch(sw.id, !checked)}
      >
        <span class="svadmin-copilot-switch-dot" data-checked={checked ? 'true' : 'false'}></span>
        <span>{sw.label}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .svadmin-copilot-skillbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
  }
  .svadmin-copilot-skill-pill,
  .svadmin-copilot-switch-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.45rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--background, transparent);
    color: var(--muted-foreground);
    font-size: 0.625rem;
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-copilot-skill-pill[aria-pressed='true'],
  .svadmin-copilot-switch-pill[aria-checked='true'] {
    border-color: var(--primary);
    background: color-mix(in oklch, var(--primary) 12%, transparent);
    color: var(--primary);
  }
  .svadmin-copilot-switch-dot {
    width: 0.4rem;
    height: 0.4rem;
    border-radius: 999px;
    background: var(--muted-foreground);
  }
  .svadmin-copilot-switch-dot[data-checked='true'] {
    background: var(--primary);
  }
</style>
