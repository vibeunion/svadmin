/**
 * 工业级编码+名称双检索目录选择器纯逻辑（零副作用，支持已归档编码安全回显与表格 Enter 连续录入）。
 */
export interface CatalogComboboxOption {
  readonly code: string;
  readonly name: string;
  readonly keywords?: readonly string[] | undefined;
  readonly badge?: string | undefined;
  readonly disabled?: boolean | undefined;
}

export interface CatalogRetainedOption {
  readonly code: string;
  readonly label: string;
}

export function formatCatalogOptionEcho(
  option: Pick<CatalogComboboxOption, 'code' | 'name'>,
  showCodePrefix = true,
): string {
  const code = option.code.trim();
  const name = option.name.trim();
  if (!showCodePrefix || !code || name.startsWith(code)) return name || code;
  return name ? `${code} · ${name}` : code;
}

export function resolveCatalogEchoLabel(
  value: string,
  options: readonly CatalogComboboxOption[],
  retainedOption?: CatalogRetainedOption | null,
  showCodePrefix = true,
): string {
  const code = value.trim();
  if (!code) return '';
  const matched = options.find((item) => item.code === code);
  if (matched) return formatCatalogOptionEcho(matched, showCodePrefix);
  if (retainedOption && retainedOption.code === code) return retainedOption.label || code;
  return code;
}

export function filterCatalogOptions<T extends CatalogComboboxOption>(
  options: readonly T[],
  rawQuery: string,
  limit = 120,
): T[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return options.slice(0, Math.max(1, limit));

  const exactOrPrefix: T[] = [];
  const substring: T[] = [];

  for (const option of options) {
    const codeLower = option.code.toLowerCase();
    const nameLower = option.name.toLowerCase();
    const keywordHit = option.keywords?.some((kw) => kw.toLowerCase().includes(query)) ?? false;

    if (codeLower === query || codeLower.startsWith(query) || nameLower.startsWith(query)) {
      exactOrPrefix.push(option);
    } else if (codeLower.includes(query) || nameLower.includes(query) || keywordHit) {
      substring.push(option);
    }
  }

  return [...exactOrPrefix, ...substring].slice(0, Math.max(1, limit));
}

export function resolveCatalogEnterCommitCode(
  filtered: readonly CatalogComboboxOption[],
  highlightedIndex: number,
): string | null {
  if (filtered.length === 0) return null;
  const candidate = filtered[highlightedIndex];
  if (candidate && !candidate.disabled) return candidate.code;
  const firstEnabled = filtered.find((item) => !item.disabled);
  return firstEnabled ? firstEnabled.code : null;
}
