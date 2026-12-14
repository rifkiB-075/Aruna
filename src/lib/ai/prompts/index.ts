/** Registry prompt berversi. Versi aktif dipilih lewat AI_SYSTEM_PROMPT_VERSION (src/lib/config). */
import { SYSTEM_PROMPT_V1 } from "./system.v1";
import { SYSTEM_PROMPT_V2 } from "./system.v2";
import { SYSTEM_PROMPT_V3 } from "./system.v3";
import { SYSTEM_PROMPT_V4 } from "./system.v4";
import { SYSTEM_PROMPT_V5 } from "./system.v5";

export { wrapAsData, NO_CONTEXT_MARKER } from "./delimiters";
export {
  NORMALIZE_QUERY_PROMPT_V1,
  NORMALIZE_QUERY_PROMPT_VERSION,
  normalizedQuerySchema,
  type NormalizedQuery,
} from "./normalize-query.v1";

export type SystemPromptVersion = "system.v1" | "system.v2" | "system.v3" | "system.v4" | "system.v5";

/** Semua versi prompt yang tersedia; v1-v4 tidak diubah agar rollback selalu bisa. */
export const SYSTEM_PROMPTS: Record<SystemPromptVersion, string> = {
  "system.v1": SYSTEM_PROMPT_V1,
  "system.v2": SYSTEM_PROMPT_V2,
  "system.v3": SYSTEM_PROMPT_V3,
  "system.v4": SYSTEM_PROMPT_V4,
  "system.v5": SYSTEM_PROMPT_V5,
};

export function getSystemPrompt(version: SystemPromptVersion): string {
  const prompt = SYSTEM_PROMPTS[version];
  if (!prompt) {
    throw new Error(`Versi prompt tidak dikenal: ${version}`);
  }
  return prompt;
}
