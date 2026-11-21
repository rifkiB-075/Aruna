import { requireAdminOr404 } from "@/modules/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Semua role admin (editor, reviewer, super_admin) boleh masuk area admin.
  // Halaman individual menegakkan role yang lebih ketat lewat requireRole.
  await requireAdminOr404();

  // Sidebar dan <main> disediakan satu kali oleh LayoutSwitcher di root layout.
  return <>{children}</>;
}
