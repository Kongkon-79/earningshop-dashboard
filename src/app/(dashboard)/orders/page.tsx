import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { getAdminOrders, ordersPerPage, readOrderFilter, type OrderFilter } from "./_components/order-data";
import { OrderBadge, OrdersNotice, linkClass, orderDate, orderStatusLabels, orderTotal, paymentLabels } from "./_components/order-ui";

const filters = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"] as const;

function ordersHref(filter: OrderFilter, page = 1) {
  const query = new URLSearchParams();
  if (filter !== "all") query.set("status", filter);
  if (page > 1) query.set("page", String(page));
  return query.size ? "/orders?" + query.toString() : "/orders";
}

export default async function OrdersPage({ searchParams }: { searchParams?: { status?: string; page?: string } }) {
  const { accessToken, id, role } = await getDashboardUser();
  const filter = readOrderFilter(searchParams?.status);
  const rawPage = searchParams?.page;
  const page = typeof rawPage === "string" && /^\d{1,6}$/.test(rawPage) ? Math.max(Number(rawPage), 1) : 1;
  const orders = await getAdminOrders(accessToken, page, filter);
  const lastPage = orders.ok ? Math.max(1, Math.ceil(orders.result.meta.total / ordersPerPage)) : 1;
  if (orders.ok && page > lastPage) redirect(ordersHref(filter, lastPage));

  return (
    <section aria-label="অর্ডার ব্যবস্থাপনা" className="space-y-4 pt-[var(--dashboard-gutter)]">
      <nav aria-label="অর্ডারের স্ট্যাটাস" className="flex flex-wrap gap-2">
        {filters.map((status) => (
          <Link key={status} href={ordersHref(status)} prefetch={false} aria-current={status === filter ? "page" : undefined}
            className={cn(linkClass, status === filter && "border-teal-900 bg-teal-900 text-white hover:bg-teal-800")}>
            {status === "all" ? "সব অর্ডার" : orderStatusLabels[status]}
          </Link>
        ))}
      </nav>
      {orders.ok && orders.result.data.length ? (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {orders.result.data.map((order) => (
            <li key={order._id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0 flex-1 basis-48 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="min-w-0 break-words font-bold text-slate-900">{order.customerName}</h2>
                  <OrderBadge status={order.orderStatus} />
                </div>
                <p className="break-all text-sm text-slate-600">অর্ডার <bdi>#{order._id}</bdi></p>
                <p className="flex flex-wrap gap-x-2 text-sm text-slate-600">
                  <span>{order.userId ? "অ্যাকাউন্ট" : "অতিথি"}</span>
                  <span>{paymentLabels[order.paymentMethod]}</span>
                  {orderDate(order.createdAt) && <time dateTime={order.createdAt ?? undefined}>{orderDate(order.createdAt)}</time>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span className="font-semibold text-teal-900">{orderTotal(order)}</span>
                <Link href={`/orders/${order._id}`} prefetch={false} className={linkClass}>অর্ডার দেখুন</Link>
              </div>
            </li>
          ))}
        </ul>
      ) : <OrdersNotice status={orders.ok ? undefined : orders.status} retryHref={ordersHref(filter, page)} adminId={role === "admin" ? id : undefined} />}
      {lastPage > 1 && (
        <nav aria-label="অর্ডারের পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 && <Link href={ordersHref(filter, page - 1)} prefetch={false} className={linkClass}>আগের পেজ</Link>}
          <span aria-current="page" className="text-sm text-slate-600">{page.toLocaleString("bn-BD")} / {lastPage.toLocaleString("bn-BD")}</span>
          {page < lastPage && <Link href={ordersHref(filter, page + 1)} prefetch={false} className={linkClass}>পরের পেজ</Link>}
        </nav>
      )}
    </section>
  );
}
