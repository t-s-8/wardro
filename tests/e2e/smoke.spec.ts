import { expect, test } from '@playwright/test';

test.describe('WARDRO Milestone 1 Smoke Journeys', () => {
  test('visitor can browse landing page without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /your wardrobe/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /enter studio/i })).toBeVisible();

    // Check no horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('navigates studio routes and provider status cleanly', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: /your atelier/i })).toBeVisible();

    await page.goto('/app/insights');
    await expect(page.getByRole('heading', { name: /wardrobe insights/i })).toBeVisible();

    await page.goto('/providers');
    await expect(
      page.getByRole('heading', { name: /provider & service status/i }),
    ).toBeVisible();
    await expect(page.getByText(/virtual try-on/i)).toHaveCount(0);
  });

  test('wardrobe item form validates required input and displays shooting guide', async ({
    page,
  }) => {
    await page.goto('/app/wardrobe/new');
    await expect(page.getByText(/shooting guide/i)).toBeVisible();
    await expect(
      page.getByText(/busy background will survive the cutout/i),
    ).toBeVisible();
    await page.getByRole('button', { name: /validate item details/i }).click();
    await expect(
      page.getByText(/item name must be at least 2 characters/i),
    ).toBeVisible();
  });

  test('reset-password page handles expired token and new-password form', async ({
    page,
  }) => {
    await page.goto('/reset-password?error=INVALID_TOKEN');
    await expect(page.getByText(/reset link invalid or expired/i)).toBeVisible();
    await expect(
      page.getByRole('link', { name: /request a new reset email/i }),
    ).toBeVisible();

    await page.goto('/reset-password?token=test-token');
    await expect(page.getByLabel(/^new password$/i)).toBeVisible();
    await page.getByLabel(/^new password$/i).fill('short');
    await page.getByLabel(/confirm new password/i).fill('short');
    await page.getByRole('button', { name: /update password/i }).click();
    await expect(page.getByText(/password must be at least 8 characters/i)).toBeVisible();
  });
});
