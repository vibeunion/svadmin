declare module '*.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module 'semver/functions/parse.js' {
  export interface SemVerParsed {
    readonly raw: string;
    readonly version: string;
    readonly major: number;
    readonly minor: number;
    readonly patch: number;
    readonly prerelease: readonly (string | number)[];
    readonly build: readonly string[];
  }
  export default function parse(
    version: string | null | undefined,
    optionsOrLoose?: boolean | { readonly loose?: boolean; readonly includePrerelease?: boolean },
  ): SemVerParsed | null;
}

declare module 'semver/functions/valid.js' {
  export default function valid(
    version: string | null | undefined,
    optionsOrLoose?: boolean | { readonly loose?: boolean },
  ): string | null;
}

declare module 'semver/functions/inc.js' {
  export default function inc(
    version: string,
    release: 'major' | 'premajor' | 'minor' | 'preminor' | 'patch' | 'prepatch' | 'prerelease',
    optionsOrLoose?: boolean | { readonly loose?: boolean },
    identifier?: string,
  ): string | null;
}

declare module 'semver/ranges/valid.js' {
  export default function validRange(
    range: string | null | undefined,
    optionsOrLoose?: boolean | { readonly loose?: boolean; readonly includePrerelease?: boolean },
  ): string | null;
}
