import semverInc from 'semver/functions/inc.js';
import semverParse from 'semver/functions/parse.js';

export interface ParsedSemVer {
  readonly raw: string;
  readonly version: string;
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly (string | number)[];
  readonly build: readonly string[];
}

export type SemVerIncrementPart =
  | 'major'
  | 'premajor'
  | 'minor'
  | 'preminor'
  | 'patch'
  | 'prepatch'
  | 'prerelease';

export interface SemVerIncrementOptions {
  readonly loose?: boolean;
}

/** Typed wrapper around `semver` parser so published Svelte sources do not expose ambient module imports. */
export function parseSemVer(version: string): ParsedSemVer | null {
  return semverParse(version);
}

/** Typed wrapper around `semver` increment so published Svelte sources do not expose ambient module imports. */
export function incrementSemVer(
  version: string,
  release: SemVerIncrementPart,
  options?: SemVerIncrementOptions | boolean,
  identifier?: string,
): string | null {
  return semverInc(version, release, options, identifier);
}
