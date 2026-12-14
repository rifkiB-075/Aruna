import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('aruna-consent-acknowledged', 'true');
  });
});

test('desktop: toggle header menyalakan mode gelap, tersimpan, dan bertahan setelah reload', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  const toggle = page.getByRole('button', { name: 'Aktifkan mode gelap' });
  await expect(toggle).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);

  await toggle.click();

  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expect(page.getByRole('button', { name: 'Aktifkan mode terang' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const stored = await page.evaluate(() => window.localStorage.getItem('aruna-theme'));
  expect(stored).toBe('dark');

  // Latar halaman benar-benar gelap, bukan hanya class (polling melewati
  // transisi warna 150ms pada body).
  await expect
    .poll(() => page.locator('body').evaluate((el) => window.getComputedStyle(el).backgroundColor))
    .toBe('rgb(16, 26, 31)');

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);

  // Mode gelap tetap bersih dari pelanggaran axe di beranda.
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('mengikuti preferensi sistem gelap bila belum ada pilihan tersimpan', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');

  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expect(page.getByRole('button', { name: 'Aktifkan mode terang' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('mobile: toggle tersedia di drawer navigasi', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  await page.getByRole('button', { name: 'Buka menu navigasi' }).click();
  const drawer = page.getByRole('dialog', { name: 'Menu navigasi' });
  const toggle = drawer.getByRole('button', { name: 'Aktifkan mode gelap' });
  await expect(toggle).toBeVisible();

  const box = await toggle.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);

  await toggle.click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
