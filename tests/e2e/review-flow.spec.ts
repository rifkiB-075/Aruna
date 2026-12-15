import { test, expect } from '@playwright/test';

/**
 * E2E tests untuk alur tinjauan dokumen reviewer.
 * 
 * Requires: Supabase live dengan editor + reviewer accounts.
 * Test akan skip jika credentials tidak tersedia di env.
 */

test.describe('Review Flow: Editor & Reviewer', () => {
  const editorEmail = process.env.TEST_EDITOR_EMAIL || 'editor@aruna.local';
  const editorPassword = process.env.TEST_EDITOR_PASSWORD || 'editor123';
  const reviewerEmail = process.env.TEST_REVIEWER_EMAIL || 'reviewer@aruna.local';
  const reviewerPassword = process.env.TEST_REVIEWER_PASSWORD || 'reviewer123';

  test('editor tidak lihat menu Tinjauan', async ({ page }) => {
    // Set consent localStorage agar banner tidak muncul
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('aruna-consent-acknowledged', 'true'));
    
    // Login sebagai editor
    await page.goto('/login');
    await page.fill('input[type="email"]', editorEmail!);
    await page.fill('input[type="password"]', editorPassword!);
    await page.click('button:has-text("Masuk")');
    await page.waitForURL('/admin/sources');

    // Menu admin ada di dropdown akun (T-070); editor tidak punya item "Tinjau".
    await page.getByRole('button', { name: /Menu akun/ }).click();
    await expect(page.getByRole('menuitem', { name: 'Tinjau' })).toHaveCount(0);
  });

  test('reviewer lihat menu Tinjauan dan bisa akses', async ({ page }) => {
    // Set consent localStorage agar banner tidak muncul
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('aruna-consent-acknowledged', 'true'));
    
    // Login sebagai reviewer
    await page.goto('/login');
    await page.fill('input[type="email"]', reviewerEmail!);
    await page.fill('input[type="password"]', reviewerPassword!);
    await page.click('button:has-text("Masuk")');
    await page.waitForURL('/admin');

    // Menu admin ada di dropdown akun (T-070) dengan label "Tinjau" untuk reviewer.
    await page.getByRole('button', { name: /Menu akun/ }).click();
    await page.getByRole('menuitem', { name: 'Tinjau' }).click();
    await page.waitForURL('/admin/tinjau');

    // Lihat halaman antrean
    await expect(page.getByRole('heading', { name: 'Tinjau Dokumen Sumber' })).toBeVisible();
  });

  test('editor tidak bisa akses langsung /admin/tinjau (dialihkan)', async ({ page }) => {
    // Set consent localStorage agar banner tidak muncul
    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('aruna-consent-acknowledged', 'true'));
    
    // Login sebagai editor
    await page.goto('/login');
    await page.fill('input[type="email"]', editorEmail!);
    await page.fill('input[type="password"]', editorPassword!);
    await page.click('button:has-text("Masuk")');
    await page.waitForURL('/admin/sources');

    // Coba akses /admin/tinjau: halaman client memeriksa peran lalu mengalihkan editor.
    await page.goto('/admin/tinjau');
    await page.waitForURL('/admin/sources');
    await expect(page.getByRole('heading', { name: 'Tinjau Dokumen Sumber' })).toHaveCount(0);
  });
});