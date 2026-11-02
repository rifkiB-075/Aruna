import { requireAdminOr404 } from "@/modules/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminOr404();
  return <div>{children}</div>;
}
