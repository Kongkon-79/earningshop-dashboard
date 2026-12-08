import ProductsContainer from "./_components/products-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function ProductsPage({ searchParams }: { searchParams?: { page?: string | string[] } }) {
  await requireDashboardPermission("products.manage");
  const value = searchParams?.page;
  const page = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.max(1, Number(value)) : 1;

  return <ProductsContainer page={page} />;
}
