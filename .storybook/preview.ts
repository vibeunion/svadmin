import '../packages/ui/src/app.css';
import type { Preview } from '@storybook/svelte';
import StoryGlobalDecorator from './StoryGlobalDecorator.svelte';

const LOCALE_ITEMS = [
  { value: 'en', title: 'English (en)', right: 'LTR' },
  { value: 'zh-CN', title: '简体中文 (zh-CN)', right: 'LTR' },
  { value: 'zh-TW', title: '繁體中文 (zh-TW)', right: 'LTR' },
  { value: 'ja-JP', title: '日本語 (ja-JP)', right: 'LTR' },
  { value: 'ko-KR', title: '한국어 (ko-KR)', right: 'LTR' },
  { value: 'ar-EG', title: 'العربية (ar-EG)', right: 'RTL' },
  { value: 'de-DE', title: 'Deutsch (de-DE)', right: 'LTR' },
  { value: 'fr-FR', title: 'Français (fr-FR)', right: 'LTR' },
  { value: 'es-ES', title: 'Español (es-ES)', right: 'LTR' },
  { value: 'pt-BR', title: 'Português (pt-BR)', right: 'LTR' },
  { value: 'ru-RU', title: 'Русский (ru-RU)', right: 'LTR' },
  { value: 'it-IT', title: 'Italiano (it-IT)', right: 'LTR' },
  { value: 'nl-NL', title: 'Nederlands (nl-NL)', right: 'LTR' },
  { value: 'vi-VN', title: 'Tiếng Việt (vi-VN)', right: 'LTR' },
  { value: 'th-TH', title: 'ไทย (th-TH)', right: 'LTR' },
  { value: 'id-ID', title: 'Bahasa Indonesia (id-ID)', right: 'LTR' },
  { value: 'he-IL', title: 'עברית (he-IL)', right: 'RTL' },
];

const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      description: 'Color & navigation theme preset',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
          { value: 'dark-sider', title: 'Dark Sider', icon: 'sidebar' },
        ],
        dynamicTitle: true,
      },
    },
    dir: {
      description: 'Layout text direction',
      toolbar: {
        title: 'Direction',
        icon: 'transfer',
        items: [
          { value: 'ltr', title: 'LTR' },
          { value: 'rtl', title: 'RTL' },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: 'Active UI locale (17 supported locales)',
      toolbar: {
        title: 'Locale',
        icon: 'globe',
        items: LOCALE_ITEMS,
        dynamicTitle: true,
      },
    },
    density: {
      description: 'Surface density tier',
      toolbar: {
        title: 'Density',
        icon: 'component',
        items: [
          { value: 'compact', title: 'Compact' },
          { value: 'default', title: 'Default' },
          { value: 'comfortable', title: 'Comfortable' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
    dir: 'ltr',
    locale: 'en',
    density: 'default',
  },
  decorators: [
    (_Story, context) => {
      const theme = (context.globals['theme'] as 'light' | 'dark' | 'dark-sider') ?? 'light';
      const dir = (context.globals['dir'] as 'ltr' | 'rtl') ?? 'ltr';
      const locale = (context.globals['locale'] as string) ?? 'en';
      const density = (context.globals['density'] as 'compact' | 'default' | 'comfortable') ?? 'default';
      return {
        Component: StoryGlobalDecorator,
        props: { theme, dir, locale, density },
      };
    },
  ],
  parameters: {
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: 'var(--background)' },
        { name: 'dark', value: 'var(--background)' },
      ],
    },
    a11y: {
      // Blocking axe-core gate: every story must pass accessibility checks with zero violations.
      test: 'error',
    },
  },
};

export default preview;
