declare module 'pluralize' {
  interface PluralizeStatic {
    (word: string, count?: number, inclusive?: boolean): string;
    plural(word: string): string;
    isPlural(word: string): boolean;
    singular(word: string): string;
    isSingular(word: string): boolean;
    addPluralRule(rule: string | RegExp, replacement: string): void;
    addSingularRule(rule: string | RegExp, replacement: string): void;
    addIrregularRule(single: string, plural: string): void;
    addUncountableRule(ord: string | RegExp): void;
  }

  const pluralize: PluralizeStatic;
  export default pluralize;
}
