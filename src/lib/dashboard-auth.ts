import { cache } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { createAuthOptions, isAdminRole } from "./auth";

export const getDashboardUser = cache(async () => {
  const session = await getServerSession(createAuthOptions());
  if (!session?.user?.accessToken || !isAdminRole(session.user.role)) {
    redirect("/login");
  }
  return session.user;
});
