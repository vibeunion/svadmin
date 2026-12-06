const FIRST_NAMES = ['Avery', 'Mina', 'Noah', 'Elena', 'Lucas', 'Clara', 'Owen', 'Nadia'];
const LAST_NAMES = ['Chen', 'Park', 'Silva', 'Rostova', 'Meyer', 'Lin', 'Patel', 'Sato'];
const COMPANIES = ['Northwind Cloud', 'Harbor Systems', 'Atlas Labs', 'Meridian Ops', 'Cobalt Security'];
const STATUSES = ['active', 'pending', 'review', 'approved', 'draft'];

export interface MockFakerField {
  key: string;
  type?: string;
}

/** Synthesize deterministic domain-aware sample values for mock REST records. */
export function synthesizeFieldValue(field: MockFakerField, index: number): unknown {
  const key = field.key.toLowerCase();
  const type = field.type ?? 'text';
  const first = FIRST_NAMES[index % FIRST_NAMES.length] ?? 'Alex';
  const last = LAST_NAMES[(index * 3) % LAST_NAMES.length] ?? 'Kim';

  if (type === 'boolean' || key.startsWith('is_') || key.startsWith('has_')) {
    return index % 2 === 0;
  }
  if (key.includes('email') || type === 'email') {
    return `${first.toLowerCase()}.${last.toLowerCase()}${index + 1}@example.test`;
  }
  if (key.includes('phone') || key.includes('tel') || type === 'phone') {
    return `+1-555-01${String(10 + ((index * 7) % 89)).padStart(2, '0')}`;
  }
  if (key.includes('company') || key.includes('org') || key.includes('tenant')) {
    return COMPANIES[index % COMPANIES.length];
  }
  if (key.includes('avatar') || key.includes('image') || key.includes('photo')) {
    return `https://api.dicebear.test/avatars/${first.toLowerCase()}.svg`;
  }
  if (key.includes('url') || key.includes('website') || type === 'url') {
    return `https://app.example.test/${key}/${index + 1}`;
  }
  if (type === 'currency' || key.includes('amount') || key.includes('price') || key.includes('total')) {
    return Number(((index + 1) * 149.5).toFixed(2));
  }
  if (type === 'percent') {
    return ((index * 17 + 25) % 95) + 5;
  }
  if (type === 'number' || type === 'integer') {
    return (index + 1) * 10;
  }
  if (type === 'date' || key.endsWith('_at') || key.includes('date')) {
    return `2026-12-${String((index % 28) + 1).padStart(2, '0')}`;
  }
  if (key.includes('status') || key.includes('state')) {
    return STATUSES[index % STATUSES.length];
  }
  if (key.includes('name') || key.includes('author') || key.includes('owner')) {
    return `${first} ${last}`;
  }
  if (type === 'tags') {
    return ['core', index % 2 === 0 ? 'verified' : 'priority'];
  }
  if (type === 'json') {
    return { source: 'mock', seq: index + 1 };
  }
  return `${field.key}-${index + 1}`;
}
