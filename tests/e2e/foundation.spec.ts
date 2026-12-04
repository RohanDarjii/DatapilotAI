import { expect, test } from '@playwright/test';

test('marketing preview opens the workspace shell', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Turn your data into decisions.' }),
  ).toBeVisible();
  await page
    .locator('#demo')
    .getByRole('link', { name: 'Preview the workspace' })
    .click();
  await expect(page).toHaveURL(/\/app\/$/);
  await expect(
    page.getByRole('heading', { name: 'Workspace overview' }),
  ).toBeVisible();
  await expect(
    page.getByText(
      'This placeholder page is public and contains no user data.',
    ),
  ).toBeVisible();
});

test('mobile workspace menu opens and returns focus on Escape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/');
  const menuButton = page.getByRole('button', { name: 'Open menu' });
  await menuButton.click();
  await expect(
    page.getByRole('dialog', { name: 'Workspace navigation' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menuButton).toBeFocused();
  await expect(
    page.getByRole('dialog', { name: 'Workspace navigation' }),
  ).toHaveCount(0);
});

test('language and theme preferences persist across reloads', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('combobox', { name: 'Language' })
    .first()
    .selectOption('de');
  await expect(
    page.getByRole('heading', {
      name: 'Verwandle Daten in Entscheidungen.',
    }),
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page
    .getByRole('combobox', { name: 'Design' })
    .first()
    .selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(
    page.getByRole('heading', {
      name: 'Verwandle Daten in Entscheidungen.',
    }),
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('authentication preview cannot submit credentials', async ({ page }) => {
  await page.goto('/login/');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByLabel('Email address')).toBeDisabled();
  await expect(page.getByLabel('Password')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeDisabled();
});

test('mobile marketing navigation reaches landing sections', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Theme: System' }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-theme',
    /^(light|dark)$/,
  );
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .getByRole('link', { name: 'Product' })
    .click();
  await expect(page).toHaveURL(/#capabilities$/);
  await expect(page.locator('#capabilities')).toBeInViewport();
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation' }),
  ).toHaveCount(0);
});

test('sample interactions use precomputed data and FAQ expands', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Which region generates the most revenue?' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Germany leads with €168,000' }),
  ).toBeVisible();
  await page.locator('#demo details > summary').click();
  await expect(
    page.locator('#demo').getByRole('row', { name: /Germany.*168,000/ }),
  ).toBeVisible();
  await expect(page.locator('#demo')).toContainText(
    'This is a precomputed sample, not a live analysis.',
  );
  await page.getByText('Where is my data stored?').click();
  await expect(
    page.getByText('Analytical data stays in your browser by default.'),
  ).toBeVisible();
});
