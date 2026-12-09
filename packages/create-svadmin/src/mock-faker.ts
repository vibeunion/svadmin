const FIRST_NAMES = ['Avery', 'Mina', 'Noah', 'Elena', 'Lucas', 'Clara', 'Owen', 'Nadia'];
const LAST_NAMES = ['Chen', 'Park', 'Silva', 'Rostova', 'Meyer', 'Lin', 'Patel', 'Sato'];
const COMPANIES = ['Northwind Cloud', 'Harbor Systems', 'Atlas Labs', 'Meridian Ops', 'Cobalt Security'];
const STATUSES = ['active', 'pending', 'review', 'approved', 'draft'];

const ZH_NAMES = ['陈明', '林雪', '张伟', '王芳', '刘洋', '周敏', '赵磊', '黄婷'];
const ZH_COMPANIES = ['北风云计算', '海港系统科技', '星图实验室', '子午运维中心', '青石安全'];
const JA_NAMES = ['佐藤 蓮', '鈴木 陽葵', '高橋 湊', '田中 結衣', '伊藤 蒼', '渡辺 凛'];
const JA_COMPANIES = ['ノースウィンド株式会社', 'ハーバーシステムズ', 'アトラス研究所', 'メリディアン運用'];

export interface MockFakerField {
  key: string;
  type?: string;
}

export interface MockFakerOptions {
  locale?: string;
}

/** Synthesize deterministic locale- and domain-aware sample values for mock REST/GraphQL records. */
export function synthesizeFieldValue(
  field: MockFakerField,
  index: number,
  options: MockFakerOptions = {},
): unknown {
  const key = field.key.toLowerCase();
  const type = field.type ?? 'text';
  const locale = (options.locale ?? 'en').toLowerCase();
  const isZh = locale.startsWith('zh');
  const isJa = locale.startsWith('ja');

  const first = FIRST_NAMES[index % FIRST_NAMES.length] ?? 'Alex';
  const last = LAST_NAMES[(index * 3) % LAST_NAMES.length] ?? 'Kim';

  if (type === 'boolean' || key.startsWith('is_') || key.startsWith('has_')) {
    return index % 2 === 0;
  }
  if (key.includes('email') || type === 'email') {
    return `${first.toLowerCase()}.${last.toLowerCase()}${index + 1}@example.test`;
  }
  if (key.includes('phone') || key.includes('tel') || type === 'phone') {
    if (isZh) return `+86-138-0013-${String(8000 + index).padStart(4, '0')}`;
    if (isJa) return `+81-90-1234-${String(5600 + index).padStart(4, '0')}`;
    return `+1-555-01${String(10 + ((index * 7) % 89)).padStart(2, '0')}`;
  }
  if (key.includes('company') || key.includes('org') || key.includes('tenant')) {
    if (isZh) return ZH_COMPANIES[index % ZH_COMPANIES.length];
    if (isJa) return JA_COMPANIES[index % JA_COMPANIES.length];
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
    if (isZh) return ZH_NAMES[index % ZH_NAMES.length];
    if (isJa) return JA_NAMES[index % JA_NAMES.length];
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
