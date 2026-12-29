// semver 子路径在包内未附带 .d.ts，补充严格类型声明以通过 tsgo / svelte-check 强类型校验。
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
  export interface SemVerParseOptions {
    readonly loose?: boolean;
    readonly includePrerelease?: boolean;
  }
  export default function semverParse(
    version: string | null | undefined,
    options?: SemVerParseOptions | boolean,
  ): SemVerParsed | null;
}

declare module 'semver/functions/satisfies.js' {
  export interface SemVerSatisfiesOptions {
    readonly loose?: boolean;
    readonly includePrerelease?: boolean;
  }
  export default function semverSatisfies(
    version: string,
    range: string,
    options?: SemVerSatisfiesOptions | boolean,
  ): boolean;
}
