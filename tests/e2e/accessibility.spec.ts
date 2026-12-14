import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const viewports = [
  { name: '360x640', width: 360, height: 640 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  // +1 untuk pembulatan sub-piksel pada browser.
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function expectAxeClean(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

test.describe('Aksesibilitas dan responsivitas', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aruna-consent-acknowledged', 'true');
    });
  });

  for (const viewport of viewports) {
    test(`${viewport.name}: beranda dan chat reflow, bisa diklik, tanpa violation axe`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectAxeClean(page);

      const callToAction = page.getByRole('link', { name: /Klarifikasi Isu Beredar/ });
      await expect(callToAction).toBeVisible();
      await callToAction.click();
      await expect(page).toHaveURL(/\/cek-hoaks/);
      await expectNoHorizontalOverflow(page);

      await page.goto('/chat');
      await page.waitForSelector('#konten');
      // Banner judul dihilangkan (T-077); heading hanya untuk pembaca layar.
      await expect(page.getByRole('heading', { name: /Asisten AI Layanan Kependudukan/ })).toBeAttached();
      await expect(page.getByRole('region', { name: /Riwayat percakapan/ })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectAxeClean(page);
    });
  }

  test('navigasi keyboard: skip link dan nav', async ({ page }) => {
    await page.goto('/');

    await page.keyboard.press('Tab');
    const skipLink = page.locator('a:focus').first();
    await expect(skipLink).toHaveText(/Lewati ke konten utama/);

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    const focused = page.locator(':focus');
    await expect(focused).toBeVisible();

    const href = await focused.getAttribute('href');
    if (href) {
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(href));
    }
  });

  test('fokus visible untuk keyboard user', async ({ page }) => {
    await page.goto('/');

    await page.keyboard.press('Tab');
    const focused = page.locator(':focus').first();
    const focusStyle = await focused.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        boxShadow: style.boxShadow,
      };
    });

    const hasVisibleFocus =
      (focusStyle.outlineStyle !== 'none' && parseFloat(focusStyle.outlineWidth) > 0) ||
      (focusStyle.boxShadow !== 'none' && focusStyle.boxShadow.length > 0);

    expect(hasVisibleFocus).toBe(true);
  });

  test('mobile 360px: hamburger berlabel, berukuran sentuh, dan merespons Esc', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/');

    const menuButton = page.getByRole('button', { name: 'Buka menu navigasi' });
    await expect(menuButton).toBeVisible();
    const box = await menuButton.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');

    await menuButton.click();
    await expect(page.getByRole('dialog', { name: 'Menu navigasi' })).toBeVisible();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Menu navigasi' })).toBeHidden();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('mobile 390px: tidak ada scroll horizontal pada halaman publik utama', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const path of ['/', '/privasi', '/konten', '/cek-hoaks', '/cek-kebutuhan', '/kuis']) {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
    }
  });
});
