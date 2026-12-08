import type { ComponentProps } from "react";
import PackagesContainer from "./_components/packages-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function PackagesPage({ searchParams }: Pick<ComponentProps<typeof PackagesContainer>, "searchParams">) {
  await requireDashboardPermission("packages.manage");
  return <PackagesContainer searchParams={searchParams} />;
}
