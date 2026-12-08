import { redirect } from "next/navigation";
import { getDashboardUser } from "./dashboard-auth";
import { getMyAdminPermissions } from "./backend-admin-permissions";

export async function requireDashboardPermission(permission: string) {
  const user = await getDashboardUser();
  if (user.role === "superadmin") return user;

  const permissions = await getMyAdminPermissions(user.accessToken);
  if (!permissions?.includes(permission)) redirect("/referral");
  return user;
}
