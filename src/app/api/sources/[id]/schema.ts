import { z } from "zod";

/**
 * Schema untuk PATCH /api/sources/[id] - action approval
 */
export const patchActionSchema = z.object({
  action: z.enum(["approve", "reject", "deactivate"]),
  reviewNote: z.string().max(1000).optional(),
});

export type PatchActionInput = z.infer<typeof patchActionSchema>;

/**
 * Schema untuk PUT /api/sources/[id] - update metadata
 * Hanya field yang boleh diubah oleh editor.
 * Field sistem (id, uploaded_at, checksum, uploaded_by, status, review_status) ditolak.
 */
export const putMetadataSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  service_type_id: z.string().uuid().optional(),
  effective_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD")
    .optional(),
  document_number: z.string().max(100).optional(),
  document_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format: YYYY-MM-DD")
    .optional(),
  source_url: z.string().url().optional().nullable(),
  topic_key: z.string().max(100).optional().nullable(),
  responsible_person: z.string().max(200).optional().nullable(),
});

export type PutMetadataInput = z.infer<typeof putMetadataSchema>;

// Field sistem yang tidak boleh diubah melalui API
const FORBIDDEN_FIELDS = [
  "id",
  "uploaded_at",
  "checksum",
  "uploaded_by",
  "status",
  "review_status",
  "processing",
  "approved_by",
  "reviewed_by",
  "reviewed_at",
  "review_note",
  "version",
  "version_number",
  "replaces_source_id",
];

export function hasForbiddenFields(input: Record<string, unknown>): string[] {
  return FORBIDDEN_FIELDS.filter((field) => field in input);
}