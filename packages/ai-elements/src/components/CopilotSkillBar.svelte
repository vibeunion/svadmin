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
  <div
    class="svadmin-copilot-skillbar flex flex-wrap items-center gap-1"
    role="toolbar"
    aria-label="Copilot skills and switches"
    data-testid="copilot-skill-bar"
  >
    {#each skills as skill (skill.id)}
      {@const active = activeSkillId === skill.id}
      <button
        type="button"
        class="svadmin-copilot-skill-pill inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors {active
          ? 'border-primary bg-primary/12 text-primary'
          : 'border-border bg-background text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground'}"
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
        class="svadmin-copilot-switch-pill inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors {checked
          ? 'border-primary bg-primary/12 text-primary'
          : 'border-border bg-background text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground'}"
        data-testid="copilot-switch-pill-{sw.id}"
        onclick={() => onToggleSwitch(sw.id, !checked)}
      >
        <span
          class="svadmin-copilot-switch-dot size-1.5 rounded-full {checked ? 'bg-primary' : 'bg-muted-foreground'}"
          data-checked={checked ? 'true' : 'false'}
        ></span>
        <span>{sw.label}</span>
      </button>
    {/each}
  </div>
{/if}
