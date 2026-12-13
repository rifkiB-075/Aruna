import { requireRole } from "@/modules/auth";
import KuisClient from "./kuis-client";

export default async function KuisAdminPage() {
  const user = await requireRole(["editor", "reviewer", "super_admin"]);
  return <KuisClient role={user.role} userId={user.id} />;
}
