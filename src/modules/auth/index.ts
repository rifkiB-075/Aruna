import { notFound } from "next/navigation";
import type { AdminRole } from "@/types";
import { createClient } from "@/lib/supabase/server";

export interface AuthUser {
  id: string;
  email?: string;
  role: AdminRole;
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
      .single();

    if (!profile) return null;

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

/**
 * Require authenticated admin dengan role tertentu.
 * Fail-closed: return null bila tidak autentikasi (caller decides), notFound bila role tidak cocok.
 * ponytail: custom error page, audit log login attempt.
 */
export async function requireRole(allowed: AdminRole[]): Promise<AuthUser | null> {
  const user = await getCurrentUser();

  if (!user) {
    // Tidak autentikasi → return null (caller handles)
    return null;
  }

  if (!allowed.includes(user.role)) {
    // Role tidak diizinkan → 404 (fail-closed, tidak expose info)
    notFound();
  }

  return user;
}

/**
 * Require admin role atau 404 (untuk admin layout yang harus hidden dari anon).
 * Fail-closed: 404 untuk anon dan role salah.
 */
export async function requireAdminOr404(allowed: AdminRole[]): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    // Tidak autentikasi → 404 (admin area tidak discoverable)
    notFound();
  }

  if (!allowed.includes(user.role)) {
    // Role tidak diizinkan → 404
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
