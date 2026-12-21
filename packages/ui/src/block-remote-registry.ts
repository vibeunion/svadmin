/**
 * Remote & Team-Private Block Registry Protocol (`@svadmin/ui`).
 *
 * Enables `BlockGalleryShowcase` and enterprise teams to mount private/remote block
 * registries (JSON manifest with Semver version pinning and peerDependency preflight checks),
 * merging custom domain blocks seamlessly alongside the built-in copy-and-own block catalog.
 */

export interface RemoteBlockFileEntry {
  readonly path: string;
  readonly content: string;
}

export interface RemoteBlockDescriptor {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly version: string;
  readonly registrySource?: string;
  readonly peerDependencies?: Readonly<Record<string, string>>;
  readonly files: readonly RemoteBlockFileEntry[];
}

export interface RemoteBlockRegistryManifest {
  readonly schemaVersion: 'svadmin/block-registry-v1';
  readonly registryName: string;
  readonly blocks: readonly RemoteBlockDescriptor[];
}

export interface BlockPeerCompatibilityReport {
  readonly compatible: boolean;
  readonly missingOrMismatched: readonly {
    readonly packageName: string;
    readonly requiredRange: string;
    readonly installedVersion: string | null;
  }[];
}

function parseSemverTuple(raw: string): readonly [number, number, number] | null {
  const cleaned = raw.trim().replace(/^[v=]+/iu, '');
  const m = /^(\d+)\.(\d+)\.(\d+)/u.exec(cleaned);
  if (!m?.[1] || !m[2] || !m[3]) return null;
  return [Number.parseInt(m[1], 10), Number.parseInt(m[2], 10), Number.parseInt(m[3], 10)];
}

function compareTuples(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

/**
 * Evaluates standard npm Semver constraints (`^1.2.0`, `~1.2.0`, `>=0.140.0`, `*`, `workspace:*`, exact `1.2.3`).
 */
export function satisfiesSimpleSemverRange(installedVersion: string, requiredRange: string): boolean {
  const range = requiredRange.trim();
  if (!range || range === '*' || range === 'latest' || range.startsWith('workspace:')) {
    return true;
  }
  const installed = parseSemverTuple(installedVersion);
  if (!installed) return false;

  // Compound space-separated comparators (e.g. `>=0.140.0 <0.160.0`)
  if (range.includes(' ') && !range.includes('||')) {
    return range
      .split(/\s+/u)
      .filter(Boolean)
      .every((part) => satisfiesSimpleSemverRange(installedVersion, part));
  }

  if (range.includes('||')) {
    return range.split('||').some((branch) => satisfiesSimpleSemverRange(installedVersion, branch.trim()));
  }

  if (range.startsWith('^')) {
    const base = parseSemverTuple(range.slice(1));
    if (!base) return false;
    if (compareTuples(installed, base) < 0) return false;
    if (base[0] > 0) return installed[0] === base[0];
    if (base[1] > 0) return installed[0] === 0 && installed[1] === base[1];
    return installed[0] === 0 && installed[1] === 0 && installed[2] === base[2];
  }

  if (range.startsWith('~')) {
    const base = parseSemverTuple(range.slice(1));
    if (!base) return false;
    return compareTuples(installed, base) >= 0 && installed[0] === base[0] && installed[1] === base[1];
  }

  const opMatch = /^(>=|<=|>|<|=)\s*(.+)$/u.exec(range);
  if (opMatch?.[1] && opMatch[2]) {
    const base = parseSemverTuple(opMatch[2]);
    if (!base) return false;
    const cmp = compareTuples(installed, base);
    switch (opMatch[1]) {
      case '>=':
        return cmp >= 0;
      case '<=':
        return cmp <= 0;
      case '>':
        return cmp > 0;
      case '<':
        return cmp < 0;
      default:
        return cmp === 0;
    }
  }

  const exact = parseSemverTuple(range);
  return exact ? compareTuples(installed, exact) === 0 : false;
}

export function auditBlockPeerDependencies(
  peerDependencies: Readonly<Record<string, string>> | undefined,
  installedPackages: Readonly<Record<string, string>>,
): BlockPeerCompatibilityReport {
  if (!peerDependencies) {
    return { compatible: true, missingOrMismatched: [] };
  }
  const issues: Array<{
    readonly packageName: string;
    readonly requiredRange: string;
    readonly installedVersion: string | null;
  }> = [];

  for (const [pkg, reqRange] of Object.entries(peerDependencies)) {
    const installed = Object.hasOwn(installedPackages, pkg) ? (installedPackages[pkg] ?? null) : null;
    if (!installed || !satisfiesSimpleSemverRange(installed, reqRange)) {
      issues.push({ packageName: pkg, requiredRange: reqRange, installedVersion: installed });
    }
  }

  return {
    compatible: issues.length === 0,
    missingOrMismatched: issues,
  };
}

function isSafeRelativeBlockFilePath(rawPath: string): boolean {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.startsWith('/') || trimmed.startsWith('\\') || trimmed.includes('\0')) {
    return false;
  }
  const segments = trimmed.split(/[\\/]+/u);
  return segments.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

export function parseRemoteBlockRegistryManifest(payload: string | unknown): RemoteBlockRegistryManifest {
  const raw: unknown = typeof payload === 'string' ? JSON.parse(payload) : payload;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid remote block registry manifest: expected JSON object');
  }
  const rec = raw as Record<string, unknown>;
  if (rec['schemaVersion'] !== 'svadmin/block-registry-v1') {
    throw new Error('Unsupported block registry schemaVersion: expected "svadmin/block-registry-v1"');
  }
  const registryName = typeof rec['registryName'] === 'string' && rec['registryName'].trim()
    ? rec['registryName'].trim()
    : 'Custom Team Registry';
  if (!Array.isArray(rec['blocks'])) {
    throw new Error('Invalid remote block registry manifest: expected "blocks" array');
  }

  const blocks: RemoteBlockDescriptor[] = [];
  const rawBlocks: readonly unknown[] = rec['blocks'];
  for (const item of rawBlocks) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const b = item as Record<string, unknown>;
    const id = typeof b['id'] === 'string' ? b['id'].trim() : '';
    const title = typeof b['title'] === 'string' ? b['title'].trim() : '';
    if (!id || !title || !Array.isArray(b['files'])) continue;

    const files: RemoteBlockFileEntry[] = [];
    for (const f of b['files'] as readonly unknown[]) {
      if (!f || typeof f !== 'object' || Array.isArray(f)) continue;
      const fRec = f as Record<string, unknown>;
      const fPath = typeof fRec['path'] === 'string' ? fRec['path'].trim() : '';
      const fContent = typeof fRec['content'] === 'string' ? fRec['content'] : '';
      if (!isSafeRelativeBlockFilePath(fPath)) {
        throw new Error(`Unsafe relative path "${fPath}" in remote block "${id}"`);
      }
      files.push({ path: fPath, content: fContent });
    }
    if (files.length === 0) continue;

    const peers: Record<string, string> = {};
    if (b['peerDependencies'] && typeof b['peerDependencies'] === 'object' && !Array.isArray(b['peerDependencies'])) {
      for (const [pk, pv] of Object.entries(b['peerDependencies'] as Record<string, unknown>)) {
        if (typeof pv === 'string') peers[pk] = pv;
      }
    }

    blocks.push({
      id,
      name: typeof b['name'] === 'string' && b['name'].trim() ? b['name'].trim() : id,
      title,
      description: typeof b['description'] === 'string' ? b['description'] : '',
      category: typeof b['category'] === 'string' && b['category'].trim() ? b['category'].trim() : 'team-custom',
      version: typeof b['version'] === 'string' && b['version'].trim() ? b['version'].trim() : '0.1.0',
      registrySource: registryName,
      ...(Object.keys(peers).length > 0 ? { peerDependencies: peers } : {}),
      files,
    });
  }

  return {
    schemaVersion: 'svadmin/block-registry-v1',
    registryName,
    blocks,
  };
}

export function mergeRemoteBlockRegistries(
  manifests: readonly RemoteBlockRegistryManifest[],
): readonly RemoteBlockDescriptor[] {
  const byId = new Map<string, RemoteBlockDescriptor>();
  for (const manifest of manifests) {
    for (const block of manifest.blocks) {
      byId.set(block.id, block);
    }
  }
  return [...byId.values()];
}
