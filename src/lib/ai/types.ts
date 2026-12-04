export interface GenerateInput {
  system: string;
  /** Konteks sumber dan pertanyaan adalah DATA, bukan instruksi. */
  context: string;
  question: string;
  maxTokens?: number;
  /** Timeout dalam milidetik. Default 30000 (30 detik). */
  timeoutMs?: number;
}
/** Pemakaian token dari provider; hanya dipakai untuk diagnostik, bukan data pengguna. */
export interface GenerateUsage {
  completionTokens: number;
  /** Token "berpikir" yang ikut memakan maxTokens (model reasoning). */
  reasoningTokens: number;
}
export interface GenerateOutput {
  text: string;
  model: string;
  /** Kenapa generasi berhenti: "stop" (normal), "length" (terpotong), "error", "timeout" */
  finishReason?: string;
  usage?: GenerateUsage;
}
export interface GenerateChunk {
  delta: string;
}
export interface LLMProvider {
  generate(input: GenerateInput): Promise<GenerateOutput>;
  stream(input: GenerateInput): AsyncIterable<GenerateChunk>;
}
export interface EmbeddingProvider {
  embed(texts: string[]): Promise<number[][]>;
  readonly model: string;
  readonly dimensions: number;
}
