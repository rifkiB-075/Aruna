import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { getAdminAnalytics, recordChatTelemetry } from "./index";

interface MockResult {
  data: unknown;
  error: { message: string } | null;
}

interface MockCall {
  table: string;
  operation: "select" | "insert" | "update";
  select?: string;
  filters: Array<{ op: string; args: unknown[] }>;
  payload?: Record<string, unknown>;
}

interface Builder {
  select: (value: string) => Builder;
  gte: (...args: unknown[]) => Builder;
  order: (...args: unknown[]) => Builder;
  limit: (...args: unknown[]) => Builder;
  eq: (...args: unknown[]) => Builder;
  in: (...args: unknown[]) => Builder;
  maybeSingle: () => Promise<MockResult>;
  single: () => Promise<MockResult>;
  insert: (value: Record<string, unknown>) => Builder;
  update: (value: Record<string, unknown>) => Builder;
  then: <T1 = MockResult, T2 = never>(
    onfulfilled?: ((value: MockResult) => T1 | PromiseLike<T1>) | null,
    onrejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null
  ) => Promise<T1 | T2>;
}

function createMockClient(results: Record<string, MockResult>) {
  const calls: MockCall[] = [];

  const makeBuilder = (
    table: string,
    operation: MockCall["operation"],
    payload?: Record<string, unknown>
  ): Builder => {
    const call: MockCall = { table, operation, filters: [], payload };
    calls.push(call);
    const result = (): MockResult =>
      results[`${table}:${operation}`] ?? { data: null, error: null };

    const builder: Builder = {
      select: (value) => {
        call.select = value;
        return builder;
      },
      gte: (...args) => {
        call.filters.push({ op: "gte", args });
        return builder;
      },
      order: (...args) => {
        call.filters.push({ op: "order", args });
        return builder;
      },
      limit: (...args) => {
        call.filters.push({ op: "limit", args });
        return builder;
      },
      eq: (...args) => {
        call.filters.push({ op: "eq", args });
        return builder;
      },
      in: (...args) => {
        call.filters.push({ op: "in", args });
        return builder;
      },
      maybeSingle: () => Promise.resolve(result()),
      single: () => Promise.resolve(result()),
      insert: (value) => {
        call.payload = value;
        return builder;
      },
      update: (value) => {
        call.payload = value;
        return builder;
      },
      then: (onfulfilled, onrejected) =>
        Promise.resolve(result()).then(onfulfilled, onrejected),
    };

    return builder;
  };

  const client = {
    from: (table: string) => ({
      select: (value: string) => makeBuilder(table, "select").select(value),
      insert: (value: Record<string, unknown>) => makeBuilder(table, "insert", value),
      update: (value: Record<string, unknown>) => makeBuilder(table, "update", value),
    }),
  } as unknown as SupabaseClient;

  return { client, calls };
}

describe("getAdminAnalytics", () => {
  it("memetakan kolom skema yang sebenarnya", async () => {
    const { client } = createMockClient({
      "chat_events:select": {
        data: [
          { status: "answered", topic: "KTP-el" },
          { status: "answered", topic: "KTP-el" },
          { status: "fallback", topic: null },
        ],
        error: null,
      },
      "unanswered_questions:select": {
        data: [
          {
            id: "u1",
            redacted_question: "Apa syarat [NIK_ATAU_KK]?",
            count: 2,
            created_at: "2026-11-24T00:00:00.000Z",
            follow_up: "reviewing",
          },
        ],
        error: null,
      },
      "answer_reports:select": {
        data: [
          {
            id: "r1",
            reason_redacted: "Biayanya beda",
            status: "done",
            created_at: "2026-11-23T00:00:00.000Z",
          },
        ],
        error: null,
      },
    });

    const result = await getAdminAnalytics(client);

    expect(result).toEqual({
      totalChats: 3,
      answeredCount: 2,
      unansweredCount: 1,
      answeredRate: 67,
      topTopics: [{ topic: "KTP-el", count: 2 }],
      unansweredQuestions: [
        {
          id: "u1",
          question: "Apa syarat [NIK_ATAU_KK]?",
          count: 2,
          created_at: "2026-11-24T00:00:00.000Z",
          status: "reviewing",
        },
      ],
      reports: [
        {
          id: "r1",
          reason: "Biayanya beda",
          status: "done",
          created_at: "2026-11-23T00:00:00.000Z",
        },
      ],
    });
  });

  it("melempar error bila query gagal", async () => {
    const { client } = createMockClient({
      "chat_events:select": { data: null, error: { message: "kolom tidak ada" } },
    });

    await expect(getAdminAnalytics(client)).rejects.toThrow(
      "Gagal membaca statistik percakapan"
    );
  });
});

describe("recordChatTelemetry", () => {
  const baseInput = {
    question: "3171010101010001 mau tanya syarat KTP",
    status: "fallback" as const,
    sourceIds: ["sumber-1"],
    retrievalScore: 0.2,
    diagnosticStatus: "fallback_skor_rendah",
  };

  it("menyimpan metrik dan knowledge gap yang sudah disamarkan", async () => {
    const { client, calls } = createMockClient({
      "sources:select": {
        data: [{ service_types: { name: "KTP-EL" } }],
        error: null,
      },
      "chat_events:insert": { data: null, error: null },
      "unanswered_questions:select": { data: null, error: null },
      "unanswered_questions:insert": { data: null, error: null },
    });

    await recordChatTelemetry(baseInput, client);

    const event = calls.find((call) => call.table === "chat_events" && call.operation === "insert");
    expect(event?.payload).toMatchObject({
      topic: "KTP-EL",
      status: "fallback",
      source_ids: ["sumber-1"],
      retrieval_score: 0.2,
    });

    const gap = calls.find(
      (call) => call.table === "unanswered_questions" && call.operation === "insert"
    );
    expect(gap?.payload?.redacted_question).toBe(
      "[NIK_ATAU_KK] mau tanya syarat KTP"
    );
    expect(gap?.payload?.redacted_question).not.toContain("3171010101010001");
  });

  it("tidak menjadikan gangguan teknis sebagai knowledge gap", async () => {
    const { client, calls } = createMockClient({
      "sources:select": { data: null, error: null },
      "chat_events:insert": { data: null, error: null },
    });

    await recordChatTelemetry(
      { ...baseInput, diagnosticStatus: "gangguan" },
      client
    );

    expect(calls.some((call) => call.table === "unanswered_questions")).toBe(false);
  });

  it("menambah count knowledge gap yang sudah ada", async () => {
    const { client, calls } = createMockClient({
      "sources:select": { data: null, error: null },
      "chat_events:insert": { data: null, error: null },
      "unanswered_questions:select": {
        data: { id: "u1", count: 2 },
        error: null,
      },
      "unanswered_questions:update": { data: null, error: null },
    });

    await recordChatTelemetry(
      { ...baseInput, question: "Syarat KTP?" },
      client
    );

    const update = calls.find(
      (call) => call.table === "unanswered_questions" && call.operation === "update"
    );
    expect(update?.payload).toEqual({ count: 3, follow_up: "new" });
  });
});
