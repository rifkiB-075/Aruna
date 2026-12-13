import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const exchangeCodeForSession = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { exchangeCodeForSession },
  }),
}));

import { GET } from "./route";

const BASE = "http://localhost:3000/auth/callback";

describe("GET /auth/callback", () => {
  beforeEach(() => {
    exchangeCodeForSession.mockReset();
  });

  it("mengarahkan ke /login?auth_error=failed bila provider mengirim error", async () => {
    const res = await GET(
      new NextRequest(`${BASE}?error=access_denied&error_description=ditolak`)
    );

    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?auth_error=failed"
    );
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("mengarahkan ke /login?auth_error=failed bila tukar kode gagal", async () => {
    exchangeCodeForSession.mockResolvedValue({
      error: { message: "code verifier tidak cocok" },
    });

    const res = await GET(new NextRequest(`${BASE}?code=abc`));

    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?auth_error=failed"
    );
  });

  it("mengikuti next internal setelah tukar kode berhasil", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });

    const res = await GET(
      new NextRequest(`${BASE}?code=abc&next=/reset-password`)
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/reset-password"
    );
  });

  it("menolak next eksternal (open redirect)", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });

    const res = await GET(
      new NextRequest(`${BASE}?code=abc&next=https://jahat.example`)
    );

    expect(res.headers.get("location")).toBe("http://localhost:3000/");
  });
});
