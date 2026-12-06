import { cache } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { createAuthOptions, isAdminRole } from "./auth";
import { getAccountProfile } from "./backend-profile";

export const getDashboardUser = cache(async () => {
  const session = await getServerSession(createAuthOptions());
  if (!session?.user?.accessToken || !isAdminRole(session.user.role)) {
    redirect("/login");
  }
  return session.user;
});

export const getDashboardProfile = cache(async () => {
  const user = await getDashboardUser();
  const profile = await getAccountProfile(user.accessToken, user.role === "superadmin" ? user.id : undefined);
  return profile?.id === user.id ? profile : null;
});

export async function getActiveDashboardAdmin() {
  const user = await getDashboardUser();
  const profile = await getDashboardProfile().catch(() => null);
  return profile?.role === user.role && profile.status === "active" ? user : null;
}
