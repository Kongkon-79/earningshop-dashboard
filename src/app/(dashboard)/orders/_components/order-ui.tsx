import { Inbox } from "lucide-react";
import Link from "next/link";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import type { AdminOrder, OrderStatus } from "./order-data";
import OrderAccessNotice from "./order-access-notice";

export const orderStatusLabels = {
  pending: "নতুন",
  confirmed: "নিশ্চিত",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারি হয়েছে",
  cancelled: "বাতিল",
} satisfies Record<OrderStatus, string>;

export const paymentLabels = { cod: "ক্যাশ অন ডেলিভারি", token: "টোকেন", bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট" };
export const paymentStatuses = { pending: "যাচাইয়ের অপেক্ষায়", verified: "যাচাই হয়েছে", refunded: "ফেরত দেওয়া হয়েছে" };
export const orderZones = { inside_dhaka: "ঢাকার ভেতরে", outside_dhaka: "ঢাকার বাইরে" };

const badgeClass = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-relaxed";
const orderBadgeStyle = {
  pending: "border-amber-200 bg-amber-50 text-amber-900",
  confirmed: "border-sky-200 bg-sky-50 text-sky-800",
  shipped: "border-indigo-200 bg-indigo-50 text-indigo-800",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-900",
  cancelled: "border-red-200 bg-red-50 text-red-800",
} satisfies Record<OrderStatus, string>;
const paymentBadgeStyle = {
  pending: "border-amber-200 bg-amber-50 text-amber-900",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-900",
  refunded: "border-slate-200 bg-slate-50 text-slate-700",
} satisfies Record<AdminOrder["paymentStatus"], string>;

const dateFormats = {
  date: new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" }),
  dateTime: new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }),
};

export function orderDate(value?: string | null, format: keyof typeof dateFormats = "date") {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? undefined : dateFormats[format].format(time);
}

export function formatTokens(tokens: number) {
  return `${tokens.toLocaleString("bn-BD")} টোকেন`;
}

export function orderTotal(order: Pick<AdminOrder, "paymentMethod" | "tokensSpent" | "totalPrice" | "walletCredit">) {
  if (order.paymentMethod === "token") {
    return order.tokensSpent > 0
      ? formatTokens(order.tokensSpent)
      : `${formatProductPrice(order.walletCredit || order.totalPrice)} (টোকেন)`;
  }
  return formatProductPrice(order.totalPrice);
}

export const linkClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";
export const orderCard = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

export function OrderBadge({ status }: { status: OrderStatus }) {
  return <span className={cn(badgeClass, orderBadgeStyle[status])}>{orderStatusLabels[status]}</span>;
}

export function PaymentBadge({ paymentMethod, paymentStatus }: Pick<AdminOrder, "paymentMethod" | "paymentStatus">) {
  let label: string = paymentStatuses[paymentStatus];
  if (paymentStatus === "verified") label = "পেমেন্ট যাচাই হয়েছে";
  if (paymentStatus === "pending" && paymentMethod === "cod") label = "ক্যাশ বাকি";
  return <span className={cn(badgeClass, paymentBadgeStyle[paymentStatus])}>{label}</span>;
}

export function OrdersNotice({ status, retryHref, adminId }: { status?: number; retryHref?: string; adminId?: string }) {
  if (status === 403) return <OrderAccessNotice adminId={adminId} retryHref={retryHref} />;

  const messages: Record<number, string> = {
    401: "সেশন শেষ হয়েছে। আবার লগইন করুন।",
    404: "অর্ডারটি পাওয়া যায়নি।",
  };
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
      <Inbox aria-hidden="true" className="size-7 text-slate-500" />
      <p role={status ? "alert" : "status"} className="font-semibold text-slate-700">
        {status ? messages[status] ?? "অর্ডারের তথ্য লোড করা যায়নি।" : "এই তালিকায় কোনো অর্ডার নেই।"}
      </p>
      {status === 401 ? <Link href="/login" className={linkClass}>লগইন করুন</Link>
        : status && status >= 500 && retryHref ? <a href={retryHref} className={linkClass}>আবার চেষ্টা করুন</a> : null}
    </div>
  );
}
