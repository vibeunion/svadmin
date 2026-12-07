<script lang="ts">
  export interface LiteShiftType {
    id: string;
    name: string;
    code: string;
    startTime?: string;
    endTime?: string;
    hours: number;
    isRest?: boolean;
  }

  export interface LiteStaffMember {
    id: string;
    name: string;
    department?: string;
  }

  export interface LiteShiftAssignment {
    staffId: string;
    date: string;
    shiftId: string;
  }

  interface Props {
    title?: string;
    staffList?: LiteStaffMember[];
    shiftTypes?: LiteShiftType[];
    assignments?: LiteShiftAssignment[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Shift schedule',
    staffList = [],
    shiftTypes = [],
    assignments = [],
    emptyText = 'No shifts',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="shift-scheduler">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{assignments.length} assignments</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if shiftTypes.length > 0}
      <ul class="lite-chart-legend">
        {#each shiftTypes as shift (shift.id)}
          <li>{shift.name} ({shift.code}) · {shift.hours}h{shift.startTime ? ` · ${shift.startTime}-${shift.endTime ?? ''}` : ''}{shift.isRest ? ' · rest' : ''}</li>
        {/each}
      </ul>
    {/if}
    {#if assignments.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Staff</th><th scope="col">Department</th><th scope="col">Date</th><th scope="col">Shift</th></tr></thead>
          <tbody>
            {#each assignments as assignment, index (assignment.staffId + assignment.date + index)}
              {@const staff = staffList.find((member) => member.id === assignment.staffId)}
              <tr>
                <td>{staff?.name ?? assignment.staffId}</td>
                <td>{staff?.department ?? '—'}</td>
                <td>{assignment.date}</td>
                <td>{shiftTypes.find((shift) => shift.id === assignment.shiftId)?.name ?? assignment.shiftId}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>