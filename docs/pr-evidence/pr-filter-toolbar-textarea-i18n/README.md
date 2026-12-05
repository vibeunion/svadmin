# FilterToolbar i18n / onClear & Textarea maxlength evidence

The browser fixture mounted real `FilterToolbar` (under `locale: 'zh-CN'` without
explicit placeholder/clear/filter label overrides, plus `onClear` callback counter)
and `Textarea` (with native HTML `maxlength={20}` / `maxlength={100}`, `showWordLimit`,
and `allowClear`) at both desktop viewports.

## Browser results

- Chromium at `1440x900`: `scrollWidth === 1440`, zero console/page errors,
  `FilterToolbar` defaults to `搜索`, `清除搜索`, `筛选` and fires `onClear`;
  `Textarea` displays `20 / 20` with `data-limit-state="error"`, `9 / 100`,
  and localized clear button `aria-label === "清空输入"`.
- Chromium at `1920x1080`: `scrollWidth === 1920`, zero console/page errors,
  identical DOM and visual hierarchy.

## Screenshots

- `1440x900.png`: standard desktop viewport evidence.
- `1920x1080.png`: wide desktop viewport evidence.
