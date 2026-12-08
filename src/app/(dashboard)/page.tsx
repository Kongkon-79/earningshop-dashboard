import OverviewContainer from "./_components/overview-container";

import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function UserDashboardPage() {
  await requireDashboardPermission("dashboard.read");
  return <OverviewContainer />;
}
