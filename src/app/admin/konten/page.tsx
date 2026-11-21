import { requireRole } from "@/modules/auth";
import KontenClient from "./konten-client";

export default async function KontenPage() {
  const user = await requireRole(["editor", "reviewer", "super_admin"]);
  return <KontenClient role={user.role} userId={user.id} />;
}