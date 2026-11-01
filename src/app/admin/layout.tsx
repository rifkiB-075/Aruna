import { requireAdminOr404 } from "@/modules/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminOr404(["editor", "reviewer", "super_admin"]);
  return <div>{children}</div>;
}
