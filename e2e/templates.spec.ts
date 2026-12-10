import { expect, test } from '@playwright/test';

// First visit to a lazy route can wait for Vite to compile new modules in dev.
const LAZY_ROUTE_TIMEOUT = 30_000;

const templates: { nav: string; heading: string; path?: string }[] = [
  { nav: 'Workplace', heading: 'Executive Workplace' },
  { nav: 'Monitor', heading: 'Operations Live Monitor' },
  { nav: 'Analysis', heading: 'Revenue & Conversion Analysis' },
  { nav: 'Multi-dimension', heading: 'Multi-Dimension Analysis', path: 'analysis-multi' },
  { nav: 'Search table', heading: 'Search & Operational Ledger' },
  { nav: 'Card list', heading: 'Resource Catalog' },
  { nav: 'Basic list', heading: 'Basic Service List' },
  { nav: 'Search list', heading: 'Search Catalog List' },
  { nav: 'Basic form', heading: 'Basic Task Request Form' },
  { nav: 'Group form', heading: 'Create Operations Workspace' },
  { nav: 'Step form', heading: 'Provisioning Wizard' },
  { nav: 'Advanced form', heading: 'Advanced Pipeline Request' },
  { nav: 'Schema form', heading: 'JSON Schema & BetaSchemaForm' },
  { nav: 'Basic detail', heading: 'Request Specification Detail' },
  { nav: 'Advanced detail', heading: 'Advanced Case Workbench' },
  { nav: 'Basic profile', heading: 'Basic Operator Profile' },
  { nav: 'Advanced profile', heading: 'Advanced Enterprise Profile' },
  { nav: 'Profile', heading: 'Public Operator Profile' },
  { nav: 'Account center', heading: 'Account Center' },
  { nav: 'User info', heading: 'User Hub & Projects' },
  { nav: 'User settings', heading: 'Account & Security Settings' },
  { nav: 'Result', heading: 'Workspace Published' },
  { nav: 'Result error', heading: 'Submission Failed' },
  { nav: 'Register result', heading: 'Registration complete' },
  { nav: 'Exception 403', heading: 'Access denied', path: 'exception' },
  { nav: 'Exception 404', heading: 'Page not found' },
  { nav: 'Exception 500', heading: 'Service unavailable' },
  { nav: 'Login', heading: 'Welcome back' },
  { nav: 'Register', heading: 'Create Account' },
];

const pageDepthChecks: Record<string, string> = {
  Workplace: 'Active workstreams',
  Monitor: 'Incident Room',
  'Search table': 'Northwind Q4 Cloud Renewal',
  'Card list': '+ Add card',
  'Basic detail': 'Parameter Comparison',
  'User info': 'Internal Bulletins',
};

test('page template gallery renders every composition at desktop and mobile widths', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/login');
  await page.locator('#login-identifier').fill('demo@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/^[^#]+#\/(?:\?[^#]*)?$/);
  await page.goto('/#/templates');

  for (const template of templates) {
    const path = template.path ?? template.nav.toLowerCase().replaceAll(' ', '-');
    const switcher = page.getByRole('navigation', { name: 'Template switcher' });
    const galleryNav = page.getByLabel('Template navigation');
    const nav = (await switcher.count()) > 0 ? switcher : galleryNav;
    await nav.getByRole('button', { name: template.nav, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#/templates/${path}`));
    await expect(page.getByRole('heading', { name: template.heading, exact: true }).first()).toBeVisible();
    const depthText = pageDepthChecks[template.nav];
    if (template.nav === 'Search table') {
      await page.getByRole('radio', { name: 'Flat', exact: true }).click();
    }
    if (depthText) await expect(page.getByText(depthText, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  }

  for (const template of templates) {
    const path = template.path ?? template.nav.toLowerCase().replaceAll(' ', '-');
    await page.goto(`/#/templates/${path}`);
    await expect(page.getByRole('heading', { name: template.heading, exact: true }).first()).toBeVisible({ timeout: LAZY_ROUTE_TIMEOUT });
    await expect(page.getByRole('link', { name: /All page templates/ })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Template navigation' })).toHaveCount(0);
  }

  await page.screenshot({ path: testInfo.outputPath('parity-1440x900.png'), fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.screenshot({ path: testInfo.outputPath('parity-1920x1080.png'), fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('templates-mobile.png'), fullPage: true, animations: 'disabled' });
});
test('standalone template routes expose real business content', async ({ page }) => {
  await page.goto('/#/login');
  await page.locator('#login-identifier').fill('demo@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/^[^#]+#\/(?:\?[^#]*)?$/);

  await page.goto('/#/templates/search-table');
  await expect(page.getByRole('heading', { name: 'Search & Operational Ledger', exact: true })).toBeVisible({ timeout: LAZY_ROUTE_TIMEOUT });
  await page.getByRole('radio', { name: 'Flat', exact: true }).click();
  await expect(page.getByText('Northwind Q4 Cloud Renewal').filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Records' })).toBeVisible();
  await page.goto('/#/templates/profile');
  await expect(page.getByRole('heading', { name: 'Public Operator Profile', exact: true })).toBeVisible({ timeout: LAZY_ROUTE_TIMEOUT });
  await expect(page.getByText('Identity Federation v3').filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /All page templates/ })).toBeVisible();
});

test('dock workspace renders panels and restores a saved layout', async ({ page }) => {
  await page.goto('/#/login');
  await page.locator('#login-identifier').fill('demo@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/^[^#]+#\/(?:\?[^#]*)?$/);

  await page.goto('/#/workspace/dock');
  await expect(page.getByRole('heading', { name: 'Operations workspace', exact: true })).toBeVisible({ timeout: LAZY_ROUTE_TIMEOUT });
  await expect(page.getByText('Availability').filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Resources' })).toBeVisible();
  await page.getByRole('tab', { name: 'Resources' }).click();
  await expect(page.getByText('Platform').filter({ visible: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Operations workspace', exact: true })).toBeVisible({ timeout: LAZY_ROUTE_TIMEOUT });
  await expect(page.getByText('Availability').filter({ visible: true })).toBeVisible();
});

test('user settings tabs expose security and verification sections', async ({ page }) => {
  await page.goto('/#/login');
  await page.locator('#login-identifier').fill('demo@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/^[^#]+#\/(?:\?[^#]*)?$/);

  await page.goto('/#/templates/user-settings');
  await expect(page.getByRole('heading', { name: 'Account & Security Settings', exact: true })).toBeVisible({ timeout: LAZY_ROUTE_TIMEOUT });
  await expect(page.getByRole('tab', { name: 'Basic info' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Security' }).click();
  await expect(page.getByRole('heading', { name: 'Two-Factor Authentication (2FA)' })).toBeVisible();
  await expect(page.getByText('Two-Factor Enrollment', { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Verification' }).click();
  await expect(page.getByRole('heading', { name: 'Enterprise & Real-Name Certification' })).toBeVisible();
});
