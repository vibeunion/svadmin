# ConfirmDialog and PageHeader i18n evidence

The browser fixture mounted real `PageHeader` (under `setLocale('zh-CN')` without
`backLabel`) and `ConfirmDialog` (with `variant="danger"`, block `children`, and
`error`) at both desktop viewports.

## Browser results

- Chromium at `1440x900`: `scrollWidth === 1440`, zero console/page errors,
  back button `aria-label === "返回"`, `.svadmin-confirm-dialog__body` outside `<p>`,
  and `.svadmin-confirm-dialog__error` has `role="alert"`.
- Chromium at `1920x1080`: `scrollWidth === 1920`, zero console/page errors,
  identical DOM and visual hierarchy.

## Screenshots

- `1440x900.png`: standard desktop viewport evidence.
- `1920x1080.png`: wide desktop viewport evidence.
