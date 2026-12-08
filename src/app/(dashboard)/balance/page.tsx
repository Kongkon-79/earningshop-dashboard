import BalanceContainer from "./_components/balance-container";

import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function BalancePage() {
  await requireDashboardPermission("reports.read");
  return <BalanceContainer />;
}
