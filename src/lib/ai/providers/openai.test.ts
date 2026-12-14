import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenAILLMAdapter } from "./openai";

const INPUT = { system: "sistem", context: "konteks", question: "pertanyaan" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("OpenAILLMAdapter dengan OpenRouter", () => {
  it("mengirim ke base URL OpenRouter beserta header atribusi", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            model: "google/gemma-4-26b-a4b-it:free",
            choices: [{ message: { content: "Jawaban [1]" }, finish_reason: "stop" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKey: "test-key",
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
      extraHeaders: {
        "HTTP-Referer": "https://aruna.example",
        "X-OpenRouter-Title": "Aruna",
      },
    });

    const output = await adapter.generate(INPUT);
    expect(output.text).toBe("Jawaban [1]");
    expect(output.finishReason).toBe("stop");

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");

    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer test-key");
    expect(headers["HTTP-Referer"]).toBe("https://aruna.example");
    expect(headers["X-OpenRouter-Title"]).toBe("Aruna");

    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.model).toBe("google/gemma-4-26b-a4b-it:free");
    expect(body.models).toBeUndefined();
  });

  it("memakai array models untuk fallback gratis", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            model: "nvidia/nemotron-3.5-lightning:free",
            choices: [{ message: { content: "Jawaban [1]" }, finish_reason: "stop" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKey: "test-key",
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
      fallbackModels: ["nvidia/nemotron-3.5-lightning:free", "openrouter/free"],
    });

    await adapter.generate(INPUT);

    const [, init] = fetchMock.mock.calls[0]!;
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.models).toEqual([
      "google/gemma-4-26b-a4b-it:free",
      "nvidia/nemotron-3.5-lightning:free",
      "openrouter/free",
    ]);
    expect(body.model).toBeUndefined();
  });

  it("mematikan reasoning bila diminta agar token tidak habis untuk berpikir", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            model: "nvidia/nemotron-3.5-lightning:free",
            choices: [{ message: { content: "Jawaban [1]" }, finish_reason: "stop" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKey: "test-key",
      model: "nvidia/nemotron-3.5-lightning:free",
      baseURL: "https://openrouter.ai/api/v1",
      disableReasoning: true,
    });

    await adapter.generate(INPUT);

    const [, init] = fetchMock.mock.calls[0]!;
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.reasoning).toEqual({ enabled: false });
  });

  it("tidak mengirim parameter reasoning bila tidak diminta", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            model: "google/gemma-4-26b-a4b-it:free",
            choices: [{ message: { content: "Jawaban [1]" }, finish_reason: "stop" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKey: "test-key",
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    await adapter.generate(INPUT);

    const [, init] = fetchMock.mock.calls[0]!;
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.reasoning).toBeUndefined();
  });

  it("membaca pemakaian token termasuk token reasoning", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async (_input: RequestInfo | URL, _init?: RequestInit) =>
          new Response(
            JSON.stringify({
              model: "liquid/lfm-3-1.7b:free",
              choices: [{ message: { content: "" }, finish_reason: "length" }],
              usage: {
                completion_tokens: 1000,
                completion_tokens_details: { reasoning_tokens: 1000 },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          )
      )
    );

    const adapter = new OpenAILLMAdapter({
      apiKey: "test-key",
      model: "liquid/lfm-3-1.7b:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    const output = await adapter.generate(INPUT);
    expect(output.finishReason).toBe("length");
    expect(output.usage).toEqual({ completionTokens: 1000, reasoningTokens: 1000 });
  });

  it("meneruskan pesan error JSON dari provider", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async (_input: RequestInfo | URL, _init?: RequestInit) =>
          new Response(JSON.stringify({ error: { message: "No auth credentials found" } }), {
            status: 401,
          })
      )
    );

    const adapter = new OpenAILLMAdapter({
      apiKey: "salah",
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    await expect(adapter.generate(INPUT)).rejects.toThrow("No auth credentials found");
  });

  it("menampilkan metadata raw saat provider upstream rate-limited", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async (_input: RequestInfo | URL, _init?: RequestInit) =>
          new Response(
            JSON.stringify({
              error: {
                code: 429,
                message: "Provider returned error",
                metadata: {
                  raw: "google/gemma-4-26b-a4b-it:free is temporarily rate-limited upstream",
                  provider_name: "Google AI Studio",
                },
              },
            }),
            { status: 429 }
          )
      )
    );

    const adapter = new OpenAILLMAdapter({
      apiKey: "test-key",
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    await expect(adapter.generate(INPUT)).rejects.toThrow(/temporarily rate-limited upstream/);
  });
});

describe("OpenAILLMAdapter dengan banyak API key", () => {
  const okResponse = () =>
    new Response(
      JSON.stringify({
        model: "google/gemma-4-26b-a4b-it:free",
        choices: [{ message: { content: "Jawaban [1]" }, finish_reason: "stop" }],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  it("merotasi key secara round-robin antar-permintaan", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => okResponse()
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKeys: ["key-1", "key-2", "key-3"],
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    await adapter.generate(INPUT);
    await adapter.generate(INPUT);
    await adapter.generate(INPUT);
    await adapter.generate(INPUT);

    const auths = fetchMock.mock.calls.map(
      ([, init]) => (init?.headers as Record<string, string>)?.Authorization
    );
    expect(auths).toEqual(["Bearer key-1", "Bearer key-2", "Bearer key-3", "Bearer key-1"]);
    expect(adapter.apiKeyCount).toBe(3);
  });

  it("mencoba key berikutnya saat key pertama kena 429", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      if (headers.Authorization === "Bearer key-1") {
        return new Response(JSON.stringify({ error: { message: "quota habis" } }), {
          status: 429,
        });
      }
      return okResponse();
    });
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKeys: ["key-1", "key-2"],
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    const output = await adapter.generate(INPUT);
    expect(output.text).toBe("Jawaban [1]");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("gagal dengan pesan jelas setelah semua key kena 429", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: "quota habis" } }), { status: 429 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKeys: ["key-1", "key-2"],
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    await expect(adapter.generate(INPUT)).rejects.toThrow(/semua 2 API key sudah dicoba/);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("tidak merotasi key untuk error 400", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: "bad request" } }), { status: 400 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const adapter = new OpenAILLMAdapter({
      apiKeys: ["key-1", "key-2"],
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    await expect(adapter.generate(INPUT)).rejects.toThrow(/bad request/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("menggabungkan apiKey tunggal di akhir pool dan membuang duplikat", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse())
    );

    const adapter = new OpenAILLMAdapter({
      apiKeys: ["key-1", "key-1", " key-2 "],
      apiKey: "key-3",
      model: "google/gemma-4-26b-a4b-it:free",
      baseURL: "https://openrouter.ai/api/v1",
    });

    expect(adapter.apiKeyCount).toBe(3);
  });

  it("menolak konstruksi tanpa API key sama sekali", () => {
    expect(
      () =>
        new OpenAILLMAdapter({
          model: "google/gemma-4-26b-a4b-it:free",
          baseURL: "https://openrouter.ai/api/v1",
        })
    ).toThrow(/minimal satu API key/);
  });
});
