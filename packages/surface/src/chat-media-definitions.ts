/**
 * Horizon-15 `h15-8`: Chat-Native Rich Media Widget Definitions
 * (`carousel-deck`, `code-block`, `markdown-block`, `image-gallery`).
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const toneSchema = Type.Union([
  Type.Literal('neutral'),
  Type.Literal('success'),
  Type.Literal('warning'),
  Type.Literal('danger'),
  Type.Literal('info'),
]);

export const carouselDeckItemSchema = Type.Object(
  {
    id: Type.Optional(Type.String({ minLength: 1, maxLength: 64 })),
    title: Type.String({ minLength: 1, maxLength: 120 }),
    subtitle: Type.Optional(Type.String({ maxLength: 240 })),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    meta: Type.Optional(Type.String({ maxLength: 80 })),
    actionLabel: Type.Optional(Type.String({ maxLength: 40 })),
  },
  { additionalProperties: false },
);

export const carouselDeckPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 100 }),
    items: Type.Array(carouselDeckItemSchema, { minItems: 1, maxItems: 16 }),
  },
  { additionalProperties: false },
);

export const codeBlockPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
    filename: Type.Optional(Type.String({ minLength: 1, maxLength: 140 })),
    language: Type.String({ minLength: 1, maxLength: 40 }),
    code: Type.String({ minLength: 1, maxLength: 20000 }),
    showLineNumbers: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const markdownBlockPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
    content: Type.String({ minLength: 1, maxLength: 12000 }),
  },
  { additionalProperties: false },
);

export const imageGalleryItemSchema = Type.Object(
  {
    alt: Type.String({ minLength: 1, maxLength: 160 }),
    caption: Type.Optional(Type.String({ maxLength: 240 })),
    aspectRatio: Type.Optional(Type.Union([Type.String({ maxLength: 12 }), Type.Number({ minimum: 0.1, maximum: 10 })])),
    placeholderTone: Type.Optional(toneSchema),
    url: Type.Optional(Type.String({ maxLength: 2048 })),
    src: Type.Optional(Type.String({ maxLength: 2048 })),
    image: Type.Optional(Type.String({ maxLength: 2048 })),
  },
  { additionalProperties: false },
);

export const imageGalleryPropsSchema = Type.Object(
  {
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 100 })),
    images: Type.Array(imageGalleryItemSchema, { minItems: 1, maxItems: 24 }),
  },
  { additionalProperties: false },
);

export type CarouselDeckWidgetProps = Static<typeof carouselDeckPropsSchema>;
export type CodeBlockWidgetProps = Static<typeof codeBlockPropsSchema>;
export type MarkdownBlockWidgetProps = Static<typeof markdownBlockPropsSchema>;
export type ImageGalleryWidgetProps = Static<typeof imageGalleryPropsSchema>;

export const chatMediaWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'carousel-deck',
    dataKind: 'none',
    propsSchema: carouselDeckPropsSchema,
    description: 'Horizontal snap-scroll card deck with previous/next navigation for rich chat media highlights.',
    examples: [{
      title: 'Quarterly Highlights',
      items: [
        { id: 'q1', title: 'APAC Expansion', subtitle: 'Revenue up 18%', badge: 'Q1' },
        { id: 'q2', title: 'EU Launch', subtitle: 'Three new regions', badge: 'Q2' },
      ],
    }],
  },
  {
    type: 'code-block',
    dataKind: 'none',
    propsSchema: codeBlockPropsSchema,
    description: 'Language-labelled code, SQL or CLI block with optional line numbers and one-click copy.',
    examples: [{ title: 'Revenue Query', language: 'sql', code: 'SELECT region, SUM(amount) FROM orders GROUP BY region;' }],
  },
  {
    type: 'markdown-block',
    dataKind: 'none',
    propsSchema: markdownBlockPropsSchema,
    description: 'Safe sanitized Markdown prose block rendering headings, lists, paragraphs and inline code without raw HTML.',
    examples: [{ title: 'Summary', content: '# Findings\n\n- Latency **improved** by 18%\n- Use `orders.total`' }],
  },
  {
    type: 'image-gallery',
    dataKind: 'none',
    propsSchema: imageGalleryPropsSchema,
    description: 'Responsive thumbnail gallery for safe https/data:image assets with accessible lightbox selection.',
    examples: [{ title: 'Dashboard Snapshots', images: [{ alt: 'Revenue overview', caption: 'Q4 snapshot', placeholderTone: 'info' }] }],
  },
];
