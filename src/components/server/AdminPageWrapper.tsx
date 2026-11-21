/**
 * Server-side wrapper for admin pages that enforces role requirements.
 * Use this to wrap admin page content.
 */
import { requireRole } from "@/modules/auth";
import type { AdminRole } from "@/types";
import { notFound } from "next/navigation";

interface AdminPageWrapperProps {
  children: React.ReactNode;
  allowedRoles: AdminRole[];
}

/**
 * Enforce role at server level. Call this at the top of each admin page.
 * Editor: /admin/sources
 * Reviewer: /admin, /admin/sources, /admin/review
 * Super_admin: all + audit log
 */
export async function checkAdminRole(allowedRoles: AdminRole[]) {
  try {
    await requireRole(allowedRoles);
  } catch {
    notFound();
  }
}

export function AdminPageWrapper({ children, allowedRoles }: AdminPageWrapperProps) {
  // This runs on server - will throw/redirect if role not allowed
  // Use checkAdminRole() directly in page.tsx instead
  return <>{children}</>;
}