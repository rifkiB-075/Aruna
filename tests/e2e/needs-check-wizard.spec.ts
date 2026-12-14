import { test, expect, type Locator, type Page } from '@playwright/test';

const viewports = [
  { name: '360', width: 360, height: 640, columns: 1, padding: '16px' },
  { name: '768', width: 768, height: 1024, columns: 2, padding: '24px' },
  { name: '1280', width: 1280, height: 800, columns: 3, padding: '32px' },
  { name: '1440', width: 1440, height: 900, columns: 3, padding: '32px' },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function columnCount(locator: Locator) {
  const template = await locator.evaluate((element) => getComputedStyle(element).gridTemplateColumns);
  return template.split(' ').filter(Boolean).length;
}

test.describe('Wizard Cek Kebutuhanku', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('aruna-consent-acknowledged', 'true');
    });
  });

  for (const viewport of viewports) {
    test(`${viewport.name}px: stepper sejajar dan kartu tidak melintang`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/cek-kebutuhan');

      await expect(page.getByRole('heading', { level: 1, name: 'Cek Kebutuhanku' })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      const stepper = page.getByRole('list', { name: 'Langkah-langkah Cek Kebutuhanku' });
      await expect(stepper.locator('li').first()).toHaveAttribute('aria-current', 'step');
      await expect(stepper.locator('li')).toHaveCount(3);

      if (viewport.width < 640) {
        await expect(page.getByText('Langkah 1 dari 3: Jenis')).toBeVisible();
        const box = await stepper.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeLessThanOrEqual(1);
      } else {
        await expect(page.getByText('Langkah 1 dari 3: Jenis')).toBeHidden();
        expect(await columnCount(stepper)).toBe(3);
      }

      const choices = page.getByRole('radiogroup', { name: 'Pilih jenis layanan' });
      expect(await columnCount(choices)).toBe(viewport.columns);
      expect(await choices.evaluate((element) => getComputedStyle(element).gap)).toBe('16px');

      const card = page.locator('section').filter({
        has: page.getByRole('heading', { name: /Langkah 1 dari 3/ }),
      });
      expect(await card.evaluate((element) => getComputedStyle(element).paddingLeft)).toBe(viewport.padding);
      expect(await card.evaluate((element) => element.getBoundingClientRect().width)).toBeLessThanOrEqual(896);

      // Radio native bersifat sr-only di dalam <label>; klik labelnya yang terlihat.
      await page.getByText('Kartu Tanda Penduduk elektronik').click();
      await expect(page.getByRole('radio', { name: /KTP-el/ })).toBeChecked();
      await page.getByRole('button', { name: 'Lanjut' }).click();
      await expect(page.getByRole('heading', { name: /Langkah 2 dari 3/ })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }
});
