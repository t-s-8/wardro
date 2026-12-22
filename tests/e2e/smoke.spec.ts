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

  test('navigates studio routes and validates try-on truthfulness', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: /your atelier/i })).toBeVisible();

    await page.goto('/app/try-on');
    await expect(page.getByRole('heading', { name: /virtual try-on/i })).toBeVisible();
    await expect(page.getByText(/provider not configured/i).first()).toBeVisible();

    await page.goto('/providers');
    await expect(
      page.getByRole('heading', { name: /provider & service status/i }),
    ).toBeVisible();
    await expect(page.getByText(/virtual try-on inference/i)).toBeVisible();
  });

  test('wardrobe item form validates required input', async ({ page }) => {
    await page.goto('/app/wardrobe/new');
    await page.getByRole('button', { name: /validate item details/i }).click();
    await expect(
      page.getByText(/item name must be at least 2 characters/i),
    ).toBeVisible();
  });
});
