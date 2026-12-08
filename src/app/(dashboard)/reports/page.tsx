import ReportsContainer from "./_components/reports-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function ReportsPage() {
  await requireDashboardPermission("reports.read");
  return <ReportsContainer />;
}
