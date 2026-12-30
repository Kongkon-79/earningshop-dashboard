import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";
import { cn } from "@/lib/utils";
import OrderControls from "./_components/order-controls";
import { getAdminOrders, ordersPerPage, readOrderFilter, type AdminOrder, type OrderFilter } from "./_components/order-data";
import { OrderBadge, OrdersNotice, PaymentBadge, linkClass, orderDate, orderStatusLabels, orderTotal, paymentLabels } from "./_components/order-ui";

const filters = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"] as const;

function ordersHref(filter: OrderFilter, page = 1) {
  const query = new URLSearchParams();
  if (filter !== "all") query.set("status", filter);
  if (page > 1) query.set("page", String(page));
  return query.size ? "/orders?" + query.toString() : "/orders";
}

function OrderRow({ order }: { order: AdminOrder }) {
  const firstItem = order.items[0];
  const remainingItems = order.items.length - 1;
  const placedAt = orderDate(order.createdAt, "dateTime");

  return (
    <li className="grid min-w-0 gap-4 px-4 py-5 sm:px-5 md:grid-cols-[minmax(0,1fr)_12rem] md:items-start md:gap-6 xl:grid-cols-[minmax(0,1fr)_15rem] xl:px-6">
      <div className="min-w-0 space-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h2 className="min-w-0 max-w-full text-base font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">
            {firstItem ? (
              <>{firstItem.name} <span className="whitespace-nowrap">× {firstItem.quantity.toLocaleString("bn-BD")}</span></>
            ) : "অর্ডার"}
          </h2>
          {remainingItems > 0 && <span className="text-xs font-medium text-slate-600">আরও {remainingItems.toLocaleString("bn-BD")}টি পণ্য</span>}
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm font-semibold text-emerald-800">{orderTotal(order)}</span>
          <OrderBadge status={order.orderStatus} />
          {order.paymentStatus !== "verified" && <PaymentBadge paymentMethod={order.paymentMethod} paymentStatus={order.paymentStatus} />}
        </div>

        <div className="space-y-0.5 text-sm leading-relaxed text-slate-600">
          <p className="flex flex-wrap items-baseline gap-x-2 [overflow-wrap:anywhere]">
            <span className="font-medium text-slate-800">{order.customerName}</span>
            <bdi dir="ltr" className="tabular-nums">{order.phoneNumber}</bdi>
            <span className="text-xs text-slate-500">{order.userId ? "অ্যাকাউন্ট" : "অতিথি"}</span>
          </p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="min-w-0 whitespace-pre-line [overflow-wrap:anywhere]">{order.deliveryAddress}</span>
            {placedAt && <time dateTime={order.createdAt ?? undefined} className="text-xs text-slate-500">{placedAt}</time>}
          </p>
          {order.note && (
            <p className="whitespace-pre-line rounded-md bg-amber-50 px-2 py-1 text-amber-900 [overflow-wrap:anywhere]">
              <span className="font-semibold">নোট:</span> {order.note}
            </p>
          )}
        </div>

        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-slate-600 [overflow-wrap:anywhere]">
          <span>পেমেন্ট <strong className="text-slate-800">{paymentLabels[order.paymentMethod]}</strong></span>
          {order.senderPhone && <span>প্রেরকের নম্বর <bdi dir="ltr" className="select-all tabular-nums text-slate-800">{order.senderPhone}</bdi></span>}
          {order.transactionId && <span>ট্রানজ্যাকশন আইডি <bdi dir="ltr" className="select-all font-semibold text-slate-800">{order.transactionId}</bdi></span>}
        </p>
      </div>

      <div className="min-w-0 space-y-1.5 border-t border-slate-100 pt-3 md:border-t-0 md:pt-0">
        <OrderControls
          key={order.orderStatus + order.paymentStatus}
          compact
          order={{
            _id: order._id,
            orderStatus: order.orderStatus,
            paymentStatus: order.paymentStatus,
            paymentMethod: order.paymentMethod,
            totalPrice: order.totalPrice,
            senderPhone: order.senderPhone,
            transactionId: order.transactionId,
          }}
        />
        <Link href={`/orders/${order._id}`} prefetch={false} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
          বিস্তারিত দেখুন <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>
    </li>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams?: { status?: string; page?: string } }) {
  const { accessToken, id, role } = await requireDashboardPermission("orders.manage");
  const filter = readOrderFilter(searchParams?.status);
  const rawPage = searchParams?.page;
  const page = typeof rawPage === "string" && /^\d{1,6}$/.test(rawPage) ? Math.max(Number(rawPage), 1) : 1;
  const orders = await getAdminOrders(accessToken, page, filter);
  const lastPage = orders.ok ? Math.max(1, Math.ceil(orders.result.meta.total / ordersPerPage)) : 1;
  if (orders.ok && page > lastPage) redirect(ordersHref(filter, lastPage));

  return (
    <section aria-label="অর্ডার ব্যবস্থাপনা" className="mx-auto w-full max-w-[82rem] space-y-4 pt-[var(--dashboard-gutter)] sm:space-y-5">
      {orders.ok && (
        <nav aria-label="অর্ডারের স্ট্যাটাস" className="flex flex-wrap gap-2">
          {filters.map((status) => (
            <Link key={status} href={ordersHref(status)} prefetch={false} aria-current={status === filter ? "page" : undefined}
              className={cn(linkClass, "rounded-full px-3.5", status === filter && "border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800")}>
              {status === "all" ? "সব অর্ডার" : orderStatusLabels[status]}
            </Link>
          ))}
        </nav>
      )}
      {orders.ok && orders.result.data.length ? (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {orders.result.data.map((order) => <OrderRow key={order._id} order={order} />)}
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
