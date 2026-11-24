import { test, expect } from '@playwright/test';

const viewports = [
  { name: '360px', width: 360, height: 640 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1280px', width: 1280, height: 800 },
];

for (const viewport of viewports) {
  test(`${viewport.name}: header publik rapi, tanpa menu admin`, async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('aruna-consent-acknowledged', 'true');
    });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');

    const header = page.locator('header.site-header');
    await expect(page.getByRole('link', { name: 'Lewati ke konten utama' })).toHaveCount(1);

    for (const label of ['Dashboard', 'Sumber', 'Konten', 'Tinjau', 'Cek Kebutuhanku', 'Pusat Konten']) {
      await expect(header.getByText(label, { exact: true })).toHaveCount(0);
    }

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewport.width);

    if (viewport.width >= 768) {
      const nav = header.getByRole('navigation', { name: 'Navigasi cepat' });
      await expect(nav.getByRole('button', { name: 'Layanan' })).toBeVisible();
      for (const label of ['Tanya Asisten', 'Cek Hoaks', 'Kuis']) {
        await expect(nav.getByRole('link', { name: label })).toBeVisible();
      }
      await expect(nav.getByRole('link')).toHaveCount(3);
      await expect(nav.getByRole('button')).toHaveCount(1);
    } else {
      const menuButton = header.getByRole('button', { name: 'Buka menu navigasi' });
      await expect(menuButton).toBeVisible();
      const box = await menuButton.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);

      await menuButton.click();
      const drawer = page.getByRole('dialog', { name: 'Menu navigasi' });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByText('Layanan', { exact: true })).toBeVisible();
      await expect(drawer.getByText('Admin', { exact: true })).toHaveCount(0);
      const drawerScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(drawerScrollWidth).toBeLessThanOrEqual(viewport.width);
    }
  });
}
