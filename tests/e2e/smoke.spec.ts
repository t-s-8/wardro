import { expect, test } from '@playwright/test';

test.describe('WARDRO Smoke Journeys', () => {
  test('visitor can browse landing page without console errors or dev status links', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /your wardrobe/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /enter studio/i })).toBeVisible();
    await expect(page.getByText(/system status/i)).toHaveCount(0);
    await expect(page.getByText(/provider status/i)).toHaveCount(0);

    // Check no horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('navigates studio routes without developer-facing status pages', async ({
    page,
  }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: /your atelier/i })).toBeVisible();
    await expect(page.getByText(/connected providers/i)).toHaveCount(0);
    await expect(page.getByText(/no-card storage/i)).toHaveCount(0);
    await expect(page.getByText(/service status/i)).toHaveCount(0);

    await page.goto('/app/insights');
    await expect(page.getByRole('heading', { name: /wardrobe insights/i })).toBeVisible();

    // /providers route is removed and falls back to the landing page
    await page.goto('/providers');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: /your wardrobe/i })).toBeVisible();
  });

  test('wardrobe item form validates required input, shooting guide, and colour picker', async ({
    page,
  }) => {
    await page.goto('/app/wardrobe/new');
    await expect(page.getByText(/shooting guide/i)).toBeVisible();
    await expect(
      page.getByText(/busy background will survive the cutout/i),
    ).toBeVisible();

    // Colour picker shows swatch families + hides hex until Custom is opened
    const primaryTabs = page.getByRole('tablist', { name: /colour families/i }).first();
    await primaryTabs.getByRole('tab', { name: /^pinks$/i }).click();
    await expect(page.getByRole('button', { name: /select colour rose/i })).toBeVisible();
    await expect(page.getByText('#D97B93')).toHaveCount(0);

    // Custom panel exposes native color input and hex field
    await page
      .getByRole('button', { name: /^custom$/i })
      .first()
      .click();
    await expect(page.locator('#primary-colour-native')).toBeVisible();
    await expect(page.locator('#primary-colour-hex')).toBeVisible();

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
