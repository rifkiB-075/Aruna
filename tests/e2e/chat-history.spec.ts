import { expect, test } from "@playwright/test";

// Riwayat chat Tanya Asisten untuk akun masuk (T-079): panel kolom di
// desktop, drawer di mobile. API riwayat di-stub karena tes tidak memakai
// sesi Supabase nyata.

const sessionList = {
  sessions: [
    {
      id: "sesi-uji-1",
      title: "Syarat KTP-el hilang",
      created_at: "2026-12-10T02:00:00.000Z",
      updated_at: "2026-12-11T02:00:00.000Z",
    },
  ],
};

const sessionMessages = {
  messages: [
    {
      id: "pesan-uji-1",
      role: "user",
      content: "Apa syarat KTP-el hilang?",
      metadata: {},
      created_at: "2026-12-11T02:00:00.000Z",
    },
    {
      id: "pesan-uji-2",
      role: "assistant",
      content: "Syaratnya dapat dibaca pada sumber resmi [1].",
      metadata: {
        status: "answered",
        chatEventId: "event-uji-1",
        citations: [
          {
            title: "Panduan Layanan KTP-el (uji)",
            effectiveDate: "2026-01-01",
          },
        ],
      },
      created_at: "2026-12-11T02:00:05.000Z",
    },
  ],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aruna-consent-acknowledged", "true");
  });

  await page.route("**/api/chat/history*", async (route) => {
    const url = new URL(route.request().url());
    const body = url.searchParams.get("session_id") ? sessionMessages : sessionList;
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
});

test("desktop: panel riwayat tampil dan sesi dapat dibuka kembali bersitasi", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/chat");

  const panel = page.getByRole("navigation", { name: "Daftar riwayat chat" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Syarat KTP-el hilang")).toBeVisible();

  await panel.getByRole("link", { name: /Syarat KTP-el hilang/ }).click();
  await expect(page).toHaveURL(/session=sesi-uji-1/);

  const region = page.getByRole("region", { name: /Riwayat percakapan/ });
  await expect(region.getByText("Apa syarat KTP-el hilang?")).toBeVisible();
  await expect(region.getByText(/berdasarkan sumber resmi|dapat dibaca pada sumber/)).toBeVisible();
  await expect(region.getByText("Panduan Layanan KTP-el (uji)")).toBeVisible();
});

test("mobile: tombol Riwayat membuka drawer dan Esc menutupnya", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/chat");

  await page.getByRole("button", { name: "Buka riwayat chat" }).click();

  const dialog = page.getByRole("dialog", { name: "Riwayat chat" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Syarat KTP-el hilang")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("desktop: panel riwayat bisa ditutup dari tombolnya dan dibuka lagi", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/chat");

  const panel = page.getByRole("navigation", { name: "Daftar riwayat chat" });
  await expect(panel).toBeVisible();

  await page.getByRole("button", { name: "Tutup panel riwayat" }).click();
  await expect(panel).toHaveCount(0);

  await page.getByRole("button", { name: "Buka riwayat chat" }).click();
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Syarat KTP-el hilang")).toBeVisible();
});

test("login sebagai staf/admin: panel menjelaskan akun warga, bukan notifikasi Masuk", async ({ page }) => {
  await page.unroute("**/api/chat/history*");
  await page.route("**/api/chat/history*", async (route) => {
    await route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Riwayat chat hanya tersedia untuk akun warga.",
        reason: "admin",
        role: "editor",
      }),
    });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/chat");

  await expect(page.getByText(/Anda sudah masuk sebagai/)).toBeVisible();
  await expect(page.getByText("Editor", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Masuk dengan akun warga" })).toBeVisible();
  await expect(page.getByText(/hanya tersedia untuk akun warga yang masuk/)).toHaveCount(0);
});

test("tanpa sesi masuk: panel mengajak masuk, chat tetap kosong tanpa galat", async ({ page }) => {
  await page.unroute("**/api/chat/history*");
  await page.route("**/api/chat/history*", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "Unauthorized" }),
    });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/chat");

  await expect(page.getByRole("link", { name: "Masuk" }).first()).toBeVisible();
  await expect(page.getByText("Tanyakan seputar layanan Disdukcapil")).toBeVisible();
});
