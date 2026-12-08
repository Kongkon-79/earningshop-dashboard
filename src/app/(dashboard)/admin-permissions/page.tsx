import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { getAdminAccounts } from "./_components/admin-permission-actions";
import AdminPermissionForm from "./_components/admin-permission-form";

export default async function AdminPermissionsPage() {
  const user = await getDashboardUser();
  if (user.role !== "superadmin") redirect("/orders");
  const admins = await getAdminAccounts();

  return (
    <section aria-label="অ্যাডমিন অনুমতি" className="max-w-2xl pt-[var(--dashboard-gutter)]">
      <AdminPermissionForm initialAdmins={admins.success ? admins.admins : []} initialAdminLoadError={admins.success ? "" : admins.message} />
    </section>
  );
}
