import { createClient } from "@/lib/supabase/server";
import type { AdminRole } from "@/types";

export interface CitizenAccount {
  id: string;
  email: string;
  created_at: string;
  last_active_at: string | null;
}

/**
 * Hasil pemeriksaan akses riwayat chat, dibedakan supaya UI tidak
 * menampilkan ajakan "Masuk" kepada pengguna yang sebenarnya sudah login
 * sebagai staf/admin (T-080). Riwayat tetap khusus akun warga (ADR 0005).
 */
export type ChatHistoryAccess =
  | { kind: "citizen"; account: CitizenAccount }
  | { kind: "anonymous" }
  | { kind: "admin"; role?: AdminRole }
  | { kind: "authenticated_without_citizen_account" };

export async function getChatHistoryAccess(): Promise<ChatHistoryAccess> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { kind: "anonymous" };

  // Akun admin/staf punya baris di profiles dan bukan akun warga.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    return { kind: "admin", role: (profile.role as AdminRole | undefined) ?? undefined };
  }

  const { data: account } = await supabase
    .from("citizen_accounts")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!account) return { kind: "authenticated_without_citizen_account" };

  return { kind: "citizen", account: account as CitizenAccount };
}

/**
 * Get akun warga (citizen) yang sedang login.
 * Return null bila tidak login atau user adalah admin.
 */
export async function getCitizenAccount(): Promise<CitizenAccount | null> {
  const access = await getChatHistoryAccess();
  return access.kind === "citizen" ? access.account : null;
}

/**
 * Check apakah user saat ini adalah warga (bukan admin, bukan anonim).
 */
export async function isCitizen(): Promise<boolean> {
  const account = await getCitizenAccount();
  return account !== null;
}

export async function updateLastActive(accountId: string): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from("citizen_accounts")
    .update({ last_active_at: new Date().toISOString() })
    .eq("id", accountId);
}
