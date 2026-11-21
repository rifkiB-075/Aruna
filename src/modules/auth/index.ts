import { notFound } from "next/navigation";
import type { AdminRole } from "@/types";
import { createClient } from "@/lib/supabase/server";

export interface AuthUser {
  id: string;
  email?: string;
  role: AdminRole;
}

export interface SessionInfo {
  email?: string;
  /** null = sudah login tetapi bukan admin (mis. akun warga) */
  role: AdminRole | null;
}

/**
 * Info sesi untuk UI: sudah login atau belum, dan role admin bila ada.
 * Berbeda dari getCurrentUser yang mengembalikan null untuk non-admin.
 */
export async function getSessionInfo(): Promise<SessionInfo | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    email: user.email,
    role: (profile?.role as AdminRole | undefined) ?? null,
  };
}

/**
 * Get current authenticated user + role dari profiles.
 * Return null bila tidak autentikasi atau tidak punya role (bukan admin).
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    // Ambil role dari profiles
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile?.role) return null;

    return {
      id: user.id,
      email: user.email,
      role: profile.role as AdminRole,
    };
  } catch {
    // Supabase tidak dikonfigurasi / error koneksi → treat as not authenticated
    return null;
  }
}

const ALL_ADMIN_ROLES: AdminRole[] = ["editor", "reviewer", "super_admin"];

/**
 * Require authenticated admin dengan role tertentu.
 * Fail-closed: 404 bila tidak autentikasi atau role tidak cocok.
 */
export async function requireRole(allowed: AdminRole[]): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    notFound();
  }

  if (!allowed.includes(user.role)) {
    notFound();
  }

  return user;
}

/**
 * Require admin role, return 404 untuk anonim maupun non-admin.
 * Fail-closed: tidak mengungkap apakah route admin ada.
 * Tanpa argumen: izinkan semua role admin.
 */
export async function requireAdminOr404(allowed: AdminRole[] = ALL_ADMIN_ROLES): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    notFound();
  }

  if (!allowed.includes(user.role)) {
    notFound();
  }

  return user;
}

/**
 * Check apakah user punya salah satu role.
 */
export async function hasRole(allowed: AdminRole[]): Promise<boolean> {
  const user = await getCurrentUser();
  return user !== null && allowed.includes(user.role);
}

/**
 * Get user ID only, return null bila tidak autentikasi.
 * Untuk API routes yang perlu cek 401/403 manual.
 */
export async function getUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

/**
 * Check role untuk API, return user atau throw Response 401/403.
 */
export async function requireRoleForApi(allowed: AdminRole[]): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!allowed.includes(user.role)) {
    throw Response.json({ error: "Forbidden" }, { status: 403 });
  }

  return user;
}
