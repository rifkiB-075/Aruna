import { expect, test } from "@playwright/test";

const viewports = [
  { name: "360x640", width: 360, height: 640 },
  { name: "1280x800", width: 1280, height: 800 },
] as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aruna-consent-acknowledged", "true");
  });
});

// Regresi: banner atas + dock input yang terlalu tinggi membuat jawaban
// nyaris tidak terlihat, terutama di mobile (T-077).
for (const viewport of viewports) {
  test(`${viewport.name}: percakapan dominan, input ringkas, tanpa footer di chat`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/chat");

    const messages = page.getByRole("region", { name: /Riwayat percakapan/ });
    await expect(messages).toBeVisible();
    // Ukur layout yang sudah stabil: sebelum hidrasi, kotak persetujuan
    // privasi dari render server masih tampil sesaat dan menyita ruang
    // dock. Textarea aktif hanya setelah persetujuan tersinkron.
    await expect(page.locator("#chat-input")).toBeEnabled();
    const messagesBox = await messages.boundingBox();
    expect(messagesBox).not.toBeNull();
    expect(messagesBox!.height).toBeGreaterThan(viewport.height * 0.5);

    await expect(page.locator(".site-footer")).toHaveCount(0);

    // Banner judul dihilangkan sepenuhnya; judul hanya untuk pembaca layar.
    await expect(
      page.getByRole("heading", { name: "Asisten AI Layanan Kependudukan" }),
    ).toBeAttached();
    await expect(
      page.getByText("Tanyakan syarat dokumen, alur layanan, atau informasi kependudukan"),
    ).toHaveCount(0);

    const input = page.locator("#chat-input");
    const emptyBox = await input.boundingBox();
    expect(emptyBox).not.toBeNull();
    expect(emptyBox!.height).toBeGreaterThanOrEqual(44);
    expect(emptyBox!.height).toBeLessThanOrEqual(56);

    // Teks panjang membuat textarea tumbuh, tetapi tidak melewati batas atas.
    await input.fill("Apa saja syarat KTP-el yang hilang atau rusak di Kota Semarang? ".repeat(6));
    const longBox = await input.boundingBox();
    expect(longBox).not.toBeNull();
    expect(longBox!.height).toBeGreaterThan(56);
    expect(longBox!.height).toBeLessThanOrEqual(136);
  });
}

test("footer tetap tampil di beranda", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".site-footer")).toHaveCount(1);
});
