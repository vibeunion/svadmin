import type { DemoRow } from '../../resource-schemas';

type Movement = DemoRow<'stock_movements'>;

export type MovementTrendPoint = {
  label: string;
  inbound: number;
  outbound: number;
  priorInbound: number;
};

const DEFAULT_MOVEMENT_TREND_POINTS: readonly MovementTrendPoint[] = [
  { label: '06-01', inbound: 140, outbound: 95, priorInbound: 118 },
  { label: '06-05', inbound: 185, outbound: 120, priorInbound: 152 },
  { label: '06-10', inbound: 162, outbound: 138, priorInbound: 144 },
  { label: '06-15', inbound: 215, outbound: 148, priorInbound: 176 },
  { label: '06-20', inbound: 198, outbound: 165, priorInbound: 171 },
  { label: '06-25', inbound: 246, outbound: 182, priorInbound: 204 },
];

export function buildMovementTrendPoints(movements: readonly Movement[]): MovementTrendPoint[] {
  const byDate = new Map<string, { inbound: number; outbound: number }>();
  for (const mov of movements) {
    const dateKey = String(mov.date ?? '').slice(0, 10) || '2026-06-01';
    const entry = byDate.get(dateKey) ?? { inbound: 0, outbound: 0 };
    if (mov.type === 'in') entry.inbound += Math.abs(mov.quantity);
    else entry.outbound += Math.abs(mov.quantity);
    byDate.set(dateKey, entry);
  }
  const sorted = Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b));
  if (sorted.length >= 2) {
    return sorted.map(([date, val], idx) => ({
      label: date.slice(5),
      inbound: val.inbound,
      outbound: val.outbound,
      priorInbound: Math.round(val.inbound * (0.82 + (idx % 3) * 0.04)),
    }));
  }
  return [...DEFAULT_MOVEMENT_TREND_POINTS];
}

export function movementTone(type: string): string {
  if (type === 'in') return 'text-success bg-success/10';
  if (type === 'out') return 'text-destructive bg-destructive/10';
  return 'text-warning bg-warning/10';
}

export function signedQuantity(movement: Movement): string {
  return movement.type === 'in' ? `+${movement.quantity}` : String(movement.quantity);
}

export function translateDashboardSlug(
  t: (key: string) => string,
  prefix: string,
  raw: string,
): string {
  const slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const key = `${prefix}.${slug}`;
  const translation = t(key);
  return translation !== key ? translation : raw;
}

export function translateDashboardKey(
  t: (key: string) => string,
  prefix: string,
  raw: string,
): string {
  const key = `${prefix}.${raw}`;
  const translation = t(key);
  return translation !== key ? translation : raw;
}
