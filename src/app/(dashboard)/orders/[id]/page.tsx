import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";
import { formatProductPrice } from "@/lib/product-catalog";
import OrderControls from "../_components/order-controls";
import { getAdminOrder } from "../_components/order-data";
import {
  OrderBadge, OrdersNotice, formatTokens, linkClass, orderCard, orderDate, orderTotal, orderZones, paymentLabels, paymentStatuses,
} from "../_components/order-ui";

export default async function OrderPage({ params }: { params: { id: string } }) {
  const { accessToken, id, role } = await requireDashboardPermission("orders.manage");
  const result = await getAdminOrder(accessToken, params.id);
  const order = result.ok ? result.result.data : null;
  return (
    <section aria-label="অর্ডারের বিস্তারিত" className="space-y-4 pt-[var(--dashboard-gutter)]">
      <Link href="/orders" className={linkClass}><ArrowLeft aria-hidden="true" className="size-4" /> অর্ডার তালিকা</Link>
      {order ? (
        <>
          <div className={orderCard + " space-y-4"}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="break-all text-lg font-bold">অর্ডার <bdi>#{order._id}</bdi></h2>
                <p className="text-sm text-slate-600">{orderDate(order.createdAt)}</p>
              </div>
              <OrderBadge status={order.orderStatus} />
            </div>
            <OrderControls
              key={order.orderStatus + order.paymentStatus}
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
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className={orderCard}>
              <h3 className="mb-2 font-bold">প্রোডাক্ট</h3>
              <ul className="divide-y divide-slate-100">
                {order.items.map((item, index) => (
                  <li key={index} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <span className="min-w-0 break-words">{item.name} × {item.quantity.toLocaleString("bn-BD")}</span>
                    <strong>{order.paymentMethod === "token" && item.unitTokenPrice != null ? formatTokens(item.unitTokenPrice * item.quantity) : formatProductPrice(item.unitPrice * item.quantity)}</strong>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1.5 border-t border-slate-200 pt-3 text-sm">
                {(order.paymentMethod !== "token" || order.deliveryCharge > 0) && (
                  <div className="flex justify-between gap-3"><dt>ডেলিভারি চার্জ</dt><dd>{formatProductPrice(order.deliveryCharge)}</dd></div>
                )}
                {order.walletAmountUsed > 0 && (
                  <>
                    <div className="flex justify-between gap-3"><dt>টোকেন ব্যালেন্স ব্যবহৃত</dt><dd>{formatProductPrice(order.walletAmountUsed)}</dd></div>
                    <div className="flex justify-between gap-3"><dt>অর্ডারে ছাড় (সার্ভিস চার্জ ৳{order.walletServiceCharge.toLocaleString("bn-BD", { maximumFractionDigits: 2 })} বাদে)</dt><dd>−{formatProductPrice(order.walletCredit)}</dd></div>
                  </>
                )}
                <div className="flex justify-between gap-3 font-bold text-teal-900"><dt>{order.paymentStatus === "refunded" ? "ফেরত দেওয়া টোকেন" : "অর্ডারের মোট"}</dt><dd>{orderTotal(order)}</dd></div>
                {order.purchaseReward > 0 && order.orderStatus !== "cancelled" && (
                  <div className="flex justify-between gap-3 text-emerald-800"><dt>প্রদত্ত শপিং টোকেন</dt><dd>+{formatProductPrice(order.purchaseReward)}</dd></div>
                )}
                {order.rewardTokens > 0 && order.orderStatus !== "cancelled" && <div className="flex justify-between gap-3"><dt>{order.orderStatus === "delivered" ? "প্রদত্ত রিওয়ার্ড" : "ডেলিভারির পর রিওয়ার্ড"}</dt><dd>{formatTokens(order.rewardTokens)}</dd></div>}
              </dl>
            </div>
            <div className={orderCard + " space-y-4"}>
              <section>
                <h3 className="mb-2 font-bold">ডেলিভারি তথ্য</h3>
                <div className="space-y-1 break-words text-sm text-slate-700">
                  <p className="font-semibold">{order.customerName}</p>
                  <p>{order.phoneNumber} · {order.email}</p>
                  <p className="whitespace-pre-line">{order.deliveryAddress}</p>
                  {order.note && (
                    <p className="whitespace-pre-line rounded-md bg-amber-50 px-2 py-1 text-amber-900">
                      <span className="font-semibold">কাস্টমারের নোট:</span> {order.note}
                    </p>
                  )}
                  {order.deliveryZone && <p>{orderZones[order.deliveryZone]}</p>}
                  {orderDate(order.expectedDeliveryDate) && <p>সম্ভাব্য ডেলিভারি {orderDate(order.expectedDeliveryDate)}</p>}
                </div>
              </section>
              <section className="border-t border-slate-200 pt-3">
                <h3 className="mb-2 font-bold">পেমেন্ট তথ্য</h3>
                <div className="space-y-1 break-words text-sm text-slate-700">
                  <p>{paymentLabels[order.paymentMethod]} · {paymentStatuses[order.paymentStatus]}</p>
                  {order.senderPhone && <p>পেমেন্ট পাঠানোর নম্বর <bdi className="select-all font-semibold">{order.senderPhone}</bdi></p>}
                  {order.transactionId && <p>ট্রানজ্যাকশন আইডি <bdi className="select-all font-semibold">{order.transactionId}</bdi></p>}
                </div>
              </section>
            </div>
          </div>
        </>
      ) : <OrdersNotice status={result.ok ? 502 : result.status} retryHref={`/orders/${params.id}`} adminId={role === "admin" ? id : undefined} />}
    </section>
  );
}
