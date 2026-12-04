import { expect, test } from '@playwright/test';

test('marketing page links to the workspace foundation', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Turn your data into decisions.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'View workspace foundation' }).click();
  await expect(page).toHaveURL(/\/app\/$/);
  await expect(page.getByRole('heading', { name: 'Workspace' })).toBeVisible();
  await expect(
    page.getByText('Authentication and analytical tools are not available'),
  ).toBeVisible();
});
