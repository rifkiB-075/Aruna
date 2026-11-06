import { requireAdminOr404 } from "@/modules/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Any admin role (editor, reviewer, super_admin) can access admin area
  // Individual pages enforce stricter role requirements via requireRole
  await requireAdminOr404();
  return <div>{children}</div>;
}
