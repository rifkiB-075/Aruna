import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const maybeSingle = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle }),
      }),
    }),
  }),
}));

import { requireRoleForApi } from "./index";

describe("requireRoleForApi", () => {
  beforeEach(() => {
    getUser.mockReset();
    maybeSingle.mockReset();
  });

  it("melempar Response 401 bila tidak terotentikasi", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    await expect(requireRoleForApi(["editor"])).rejects.toMatchObject({ status: 401 });
  });

  it("melempar Response 403 bila role tidak diizinkan", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "u@x" } } });
    maybeSingle.mockResolvedValue({ data: { role: "reviewer" } });

    await expect(requireRoleForApi(["editor"])).rejects.toMatchObject({ status: 403 });
  });

  it("mengembalikan user bila role diizinkan", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "u@x" } } });
    maybeSingle.mockResolvedValue({ data: { role: "super_admin" } });

    const user = await requireRoleForApi(["reviewer", "super_admin"]);

    expect(user).toEqual({ id: "u1", email: "u@x", role: "super_admin" });
  });
});
