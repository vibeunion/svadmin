# DashboardPage layout props & ProjectCard i18n evidence

The Chromium browser fixture mounted `DashboardPage` with `eyebrow`, `toolbar`,
and `secondaryWidth`, containing two localized `ProjectCard` instances (`active`
and `on-hold` statuses under `zh-CN` locale).

## Browser results

- Chromium at `1440x900`: `scrollWidth === 1440`, zero console/page errors,
  `eyebrow` and `data-svadmin-dashboard-toolbar` rendered cleanly, and `ProjectCard`
  rendered localized labels (`进行中`, `已暂停`, `进度`).
- Chromium at `1920x1080`: `scrollWidth === 1920`, zero console/page errors,
  identical hierarchy and responsive spacing.

## Screenshots

- `1440x900.png`: standard desktop viewport evidence.
- `1920x1080.png`: wide desktop viewport evidence.
