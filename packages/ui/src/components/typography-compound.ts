import TypographyBase from './Typography.svelte';
import Text from './Text.svelte';
import TypographyParagraph from './TypographyParagraph.svelte';
import Link from './Link.svelte';

export const Typography = Object.assign(TypographyBase, {
  Title: TypographyBase,
  Text,
  Paragraph: TypographyParagraph,
  Link,
});
