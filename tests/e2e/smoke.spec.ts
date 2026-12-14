import { expect, test } from "@playwright/test";

test("beranda menampilkan batas cakupan", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("note").first()).toContainText("Portal Edukasi Mandiri");
});

test("kartu topik beranda membuka chat dengan pertanyaan kartu", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aruna-consent-acknowledged", "true");
  });
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ message: "Jawaban uji dari sumber resmi." }),
    });
  });

  await page.goto("/");
  await page.getByRole("link", { name: /Syarat KTP-el kalau hilang atau rusak/ }).click();

  // Judul banner dihilangkan (T-077); heading hanya untuk pembaca layar.
  await expect(page.getByRole("heading", { name: "Asisten AI Layanan Kependudukan" })).toBeAttached();
  await expect(page.getByText("Apa saja syarat KTP-el yang hilang di Semarang?")).toBeVisible();
});

test("admin tertutup untuk anonim", async ({ page }) => {
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(404);
});

test("header keamanan hadir", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["content-security-policy"]).toBeTruthy();
});
