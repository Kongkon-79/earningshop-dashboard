import TransactionsContainer from "./_components/transactions-container";

import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function TransactionsPage({ searchParams }: {
  searchParams?: { type?: string | string[]; userId?: string | string[]; page?: string | string[] };
}) {
  await requireDashboardPermission("reports.read");
  return <TransactionsContainer searchParams={searchParams} />;
}
