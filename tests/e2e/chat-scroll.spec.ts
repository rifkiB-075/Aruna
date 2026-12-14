import { expect, test } from "@playwright/test";

// Regresi scroll roda mouse di area pesan saat percakapan panjang (T-081,
// laporan Hua 2026-12-12): rantai flex `min-h-0` kolom chat putus sehingga
// halaman ikut memanjang (dock input di luar viewport) dan wheel di area
// pesan tidak menggulir area pesan maupun halaman (`overscroll-contain`).

const longAnswer =
  "Datang langsung ke kantor Dukcapil Kota Semarang untuk mengurus KTP-EL baru. " +
  "Siapkan Kartu Keluarga dan dokumen pendukung lainnya sesuai ketentuan yang berlaku di sumber resmi. ".repeat(3);

const messages = Array.from({ length: 8 }, (_, i) => [
  {
    id: `pesan-uji-u-${i}`,
    role: "user",
    content: `Pertanyaan uji nomor ${i + 1} tentang cara membuat KTP-EL?`,
    metadata: {},
    created_at: "2026-12-12T03:32:00.000Z",
  },
  {
    id: `pesan-uji-a-${i}`,
    role: "assistant",
    content: longAnswer,
    metadata: { status: "answered", chatEventId: `event-uji-${i}` },
    created_at: "2026-12-12T03:32:05.000Z",
  },
]).flat();

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aruna-consent-acknowledged", "true");
  });

  await page.route("**/api/chat/history*", async (route) => {
    const url = new URL(route.request().url());
    const body = url.searchParams.get("session_id")
      ? { messages }
      : {
          sessions: [
            {
              id: "sesi-uji-scroll",
              title: "Cara membuat KTP-EL",
              created_at: "2026-12-12T03:32:00.000Z",
              updated_at: "2026-12-12T03:32:00.000Z",
            },
          ],
        };
    await route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
  });
});

test("desktop: percakapan panjang, dock input terlihat dan wheel menggulir area pesan", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/chat?session=sesi-uji-scroll");

  const region = page.getByRole("region", { name: /Riwayat percakapan/ });
  await expect(region.getByText(/Pertanyaan uji nomor 8/)).toBeAttached();

  // Dock input harus di dalam viewport (halaman tidak ikut memanjang).
  const input = page.locator("#chat-input");
  await expect(input).toBeVisible();
  const inputBox = await input.boundingBox();
  expect(inputBox).not.toBeNull();
  expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(800);

  const metrics = await region.evaluate((el) => ({
    scrollTop: el.scrollTop,
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

  // Kembalikan ke atas, lalu gulir dengan roda mouse di atas area pesan.
  await region.evaluate((el) => {
    el.scrollTop = 0;
  });
  const box = await region.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);

  const after = await region.evaluate((el) => ({
    scrollTop: el.scrollTop,
    mainScrollTop: document.getElementById("konten")?.scrollTop ?? -1,
  }));
  expect(after.scrollTop).toBeGreaterThan(0);
  expect(after.mainScrollTop).toBe(0);
});

test("mobile: percakapan panjang tetap di dalam viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/chat?session=sesi-uji-scroll");

  const region = page.getByRole("region", { name: /Riwayat percakapan/ });
  await expect(region.getByText(/Pertanyaan uji nomor 8/)).toBeAttached();

  const inputBox = await page.locator("#chat-input").boundingBox();
  expect(inputBox).not.toBeNull();
  expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(640);

  const mainScrollTop = await page.locator("#konten").evaluate((el) => el.scrollTop);
  expect(mainScrollTop).toBe(0);
});
