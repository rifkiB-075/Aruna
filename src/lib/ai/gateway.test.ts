import { describe, expect, it } from "vitest";
import { parseOpenRouterApiKeys } from "./gateway";

describe("parseOpenRouterApiKeys", () => {
  it("memakai OPENROUTER_API_KEYS (pisah koma) sebagai pool utama", () => {
    expect(
      parseOpenRouterApiKeys({ OPENROUTER_API_KEYS: "sk-or-1, sk-or-2,sk-or-3" })
    ).toEqual(["sk-or-1", "sk-or-2", "sk-or-3"]);
  });

  it("menambahkan OPENROUTER_API_KEY tunggal di akhir pool", () => {
    expect(
      parseOpenRouterApiKeys({
        OPENROUTER_API_KEYS: "sk-or-1,sk-or-2",
        OPENROUTER_API_KEY: "sk-or-3",
      })
    ).toEqual(["sk-or-1", "sk-or-2", "sk-or-3"]);
  });

  it("tetap mendukung hanya OPENROUTER_API_KEY lama", () => {
    expect(parseOpenRouterApiKeys({ OPENROUTER_API_KEY: "sk-or-1" })).toEqual(["sk-or-1"]);
  });

  it("membuang entri kosong dan duplikat", () => {
    expect(
      parseOpenRouterApiKeys({
        OPENROUTER_API_KEYS: " sk-or-1,,sk-or-1, ",
        OPENROUTER_API_KEY: "sk-or-1",
      })
    ).toEqual(["sk-or-1"]);
  });

  it("mengembalikan array kosong bila tidak ada key", () => {
    expect(parseOpenRouterApiKeys({})).toEqual([]);
    expect(parseOpenRouterApiKeys({ OPENROUTER_API_KEYS: " , " })).toEqual([]);
  });
});
