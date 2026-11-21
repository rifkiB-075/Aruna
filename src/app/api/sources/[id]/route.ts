import { requireRoleForApi, getUserId } from "@/modules/auth";
import { createClient } from "@/lib/db";
import { NextRequest } from "next/server";
import { patchActionSchema, putMetadataSchema, hasForbiddenFields } from "./schema";
import { approveSource, rejectSource, deactivateSource } from "@/modules/knowledge";
import { submitForReview } from "@/modules/approval";

/**
 * GET /api/sources/[id] - Detail satu source.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("sources")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      return Response.json({ error: "Source tidak ditemukan" }, { status: 404 });
    }

    return Response.json({ source: data });
  } catch (error) {
    console.error("Get source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * PATCH /api/sources/[id] - Action: approve/reject/deactivate
 * Hanya reviewer yang boleh melakukan action.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // RBAC: require reviewer role - langsung return kalau 401/403
  let user;
  try {
    user = await requireRoleForApi(["reviewer", "super_admin"]);
  } catch (e) {
    // requireRoleForApi throw Response untuk 401/403
    if (e instanceof Response) return e;
    throw e;
  }
  const userId = user.id;

  try {
    const { id } = await params;
    const body = await req.json();

    // Validasi input dengan Zod
    const parseResult = patchActionSchema.safeParse(body);
    if (!parseResult.success) {
      return Response.json(
        { error: "Validasi gagal", details: parseResult.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })) },
        { status: 400 }
      );
    }

    const { action, reviewNote } = parseResult.data;

    let result;
    switch (action) {
      case "approve":
        result = await approveSource(id);
        break;
      case "reject":
        if (!reviewNote) {
          return Response.json(
            { error: "reviewNote wajib untuk reject", field: "reviewNote" },
            { status: 400 }
          );
        }
        result = await rejectSource(id, reviewNote);
        break;
      case "deactivate":
        const supabase = await createClient();
        result = await deactivateSource(supabase, id, userId);
        break;
    }

    // Handle result
    if (!result?.success) {
      const errorMsg = result?.error || "Unknown error";

      // Parse error untuk kode status yang tepat
      if (errorMsg.includes("tidak ditemukan")) {
        return Response.json({ error: errorMsg }, { status: 404 });
      }
      if (errorMsg.includes("four-eyes") || errorMsg.includes("menyetujui dokumen sendiri")) {
        return Response.json({ error: errorMsg }, { status: 403 });
      }
      if (errorMsg.includes("bukan ready_for_review")) {
        return Response.json(
          { error: errorMsg, code: "INVALID_TRANSITION" },
          { status: 409 }
        );
      }
      // Default: 400 untuk validasi gagal
      return Response.json({ error: errorMsg }, { status: 400 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Patch source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * PUT /api/sources/[id] - Update metadata
 * Hanya editor yang boleh update metadata.
 * Status tidak boleh diubah langsung.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // RBAC: require editor role
  let user;
  try {
    user = await requireRoleForApi(["editor", "reviewer", "super_admin"]);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
  const userId = user.id;

  try {
    const { id } = await params;
    const body = await req.json();

    // Cek forbidden fields
    const forbidden = hasForbiddenFields(body);
    if (forbidden.length > 0) {
      return Response.json(
        { error: "Field tidak boleh diubah", fields: forbidden },
        { status: 400 }
      );
    }

    // Validasi input dengan Zod
    const parseResult = putMetadataSchema.safeParse(body);
    if (!parseResult.success) {
      return Response.json(
        { error: "Validasi gagal", details: parseResult.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })) },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Cek source exists dan ownership (editor hanya bisa edit miliknya)
    const { data: source, error: fetchError } = await supabase
      .from("sources")
      .select("id, uploaded_by, status")
      .eq("id", id)
      .single();

    if (fetchError || !source) {
      return Response.json({ error: "Source tidak ditemukan" }, { status: 404 });
    }

    // Editor hanya bisa edit miliknya, reviewer/super_admin bisa edit semua
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    const isEditor = profile?.role === "editor";
    if (isEditor && source.uploaded_by !== userId) {
      return Response.json(
        { error: "Tidak punya akses untuk mengubah source ini" },
        { status: 403 }
      );
    }

    // Prepare update data
    const updateData = parseResult.data;
    // Remove undefined values
    Object.keys(updateData).forEach((key) => {
      if (updateData[key as keyof typeof updateData] === undefined) {
        delete updateData[key as keyof typeof updateData];
      }
    });

    if (Object.keys(updateData).length === 0) {
      return Response.json({ error: "Tidak ada data untuk diupdate" }, { status: 400 });
    }

    const { error: updateError } = await supabase
      .from("sources")
      .update(updateData)
      .eq("id", id);

    if (updateError) {
      return Response.json({ error: updateError.message }, { status: 400 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Put source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * POST /api/sources/[id] - Submit ke review (draft -> ready_for_review)
 * Hanya uploader yang boleh submit.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // RBAC check
  let user;
  try {
    user = await requireRoleForApi(["editor", "reviewer", "super_admin"]);
  } catch (e) {
    if (e instanceof Response) return e;
    throw e;
  }
  const userId = user.id;

  try {
    const { id } = await params;
    const supabase = await createClient();

    // Cek ownership untuk editor
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    const isEditor = profile?.role === "editor";
    if (isEditor) {
      const { data: source } = await supabase
        .from("sources")
        .select("uploaded_by, status")
        .eq("id", id)
        .single();

      if (source && source.uploaded_by !== userId) {
        return Response.json(
          { error: "Hanya uploader yang bisa submit untuk review" },
          { status: 403 }
        );
      }
    }

    const result = await submitForReview(supabase, id, userId);

    if (!result.success) {
      const errorMsg = result.error || "Unknown error";

      if (errorMsg.includes("tidak ditemukan")) {
        return Response.json({ error: errorMsg }, { status: 404 });
      }
      if (errorMsg.includes("bukan draft")) {
        return Response.json(
          { error: errorMsg, code: "INVALID_TRANSITION" },
          { status: 409 }
        );
      }
      return Response.json({ error: errorMsg }, { status: 400 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Post source error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}