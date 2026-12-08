import WithdrawContainer, { type WithdrawSearchParams } from "./_components/withdraw-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function WithdrawPage({ searchParams }: { searchParams?: WithdrawSearchParams }) {
  await requireDashboardPermission("withdrawals.manage");
  return <WithdrawContainer searchParams={searchParams} />;
}
