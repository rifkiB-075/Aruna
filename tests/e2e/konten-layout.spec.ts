import { expect, test } from "@playwright/test";

const item = {
  id: "konten-uji-1",
  title:
    "Tutorial Pendaftaran Kartu Identitas Anak (KIA) pada Aplikasi SiDenOK Dukcapil Kota Semarang",
  kind: "video",
  body: "Tutorial Pendaftaran Kartu Identitas Anak (KIA) pada Aplikasi SiDenOK Dukcapil Kota Semarang",
  video_url: null,
  updated_at: "2026-12-01T00:00:00.000Z",
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aruna-consent-acknowledged", "true");
  });
  await page.route("**/api/educational-content", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ contents: [item] }),
    });
  });
});

// Regresi: footer menimpa kartu konten di tengah halaman. Root halaman
// `min-h-screen` menyusut sebagai flex-item `<main>`, lalu footer
// ditempatkan setelah kotak yang menyusut itu sementara isi meluap
// menimpanya (T-078).
for (const viewport of [
  { name: "1280x800", width: 1280, height: 800 },
  { name: "360x640", width: 360, height: 640 },
] as const) {
  test(`${viewport.name}: footer tidak menimpa kartu konten di Pusat Konten`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/konten");
    await expect(page.getByRole("listitem")).toBeVisible();

    const overlap = await page.evaluate(() => {
      const card = document.querySelector("article")?.getBoundingClientRect();
      const footer = document.querySelector(".site-footer")?.getBoundingClientRect();
      if (!card || !footer) return null;
      return Math.min(card.bottom, footer.bottom) - Math.max(card.top, footer.top);
    });
    expect(overlap).not.toBeNull();
    expect(overlap!).toBeLessThanOrEqual(0);

    // Gulir <main> sampai habis: footer harus terlihat utuh di bawah konten.
    await page.evaluate(() => {
      const main = document.querySelector("#konten");
      if (main) main.scrollTop = main.scrollHeight;
    });
    await expect(page.locator(".site-footer")).toBeVisible();
  });
}
