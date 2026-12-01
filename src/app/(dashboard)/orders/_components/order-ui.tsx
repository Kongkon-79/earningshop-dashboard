import { Inbox } from "lucide-react";
import Link from "next/link";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import type { AdminOrder, OrderStatus } from "./order-data";

export const orderStatusLabels = {
  pending: "অপেক্ষমাণ",
  confirmed: "নিশ্চিত",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারি হয়েছে",
  cancelled: "বাতিল",
} satisfies Record<OrderStatus, string>;

export const paymentLabels = { cod: "ক্যাশ অন ডেলিভারি", token: "টোকেন", bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট" };
export const paymentStatuses = { pending: "যাচাইয়ের অপেক্ষায়", verified: "যাচাই হয়েছে", refunded: "ফেরত দেওয়া হয়েছে" };
export const orderZones = { inside_dhaka: "ঢাকার ভেতরে", outside_dhaka: "ঢাকার বাইরে" };

const badge = {
  pending: "bg-amber-50 text-amber-900",
  confirmed: "bg-blue-50 text-blue-800",
  shipped: "bg-indigo-50 text-indigo-800",
  delivered: "bg-emerald-50 text-emerald-900",
  cancelled: "bg-red-50 text-red-800",
};

const date = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" });

export function orderDate(value?: string | null) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? undefined : date.format(time);
}

export function formatTokens(tokens: number) {
  return `${tokens.toLocaleString("bn-BD")} টোকেন`;
}

export function orderTotal(order: Pick<AdminOrder, "paymentMethod" | "tokensSpent" | "totalPrice">) {
  return order.paymentMethod === "token" ? formatTokens(order.tokensSpent) : formatProductPrice(order.totalPrice);
}

export const linkClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";
export const orderCard = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

export function OrderBadge({ status }: { status: OrderStatus }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", badge[status])}>{orderStatusLabels[status]}</span>;
}

export function OrdersNotice({ status, retryHref, adminId }: { status?: number; retryHref?: string; adminId?: string }) {
  const messages: Record<number, string> = {
    401: "সেশন শেষ হয়েছে। আবার লগইন করুন।",
    403: "এই অ্যাকাউন্টে অর্ডার দেখার অনুমতি পাওয়া যায়নি।",
    404: "অর্ডারটি পাওয়া যায়নি।",
  };
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
      <Inbox aria-hidden="true" className="size-7 text-slate-500" />
      <p role={status ? "alert" : "status"} className="font-semibold text-slate-700">
        {status ? messages[status] ?? "অর্ডারের তথ্য লোড করা যায়নি।" : "এই তালিকায় কোনো অর্ডার নেই।"}
      </p>
      {status === 403 && (
        <div className="max-w-md space-y-1.5 text-sm text-slate-600">
          {adminId ? (
            <>
              <p>এই অ্যাডমিন আইডির জন্য সুপার অ্যাডমিনকে <span className="font-semibold">orders.manage</span> অনুমতি দিতে বলুন।</p>
              <p>অ্যাডমিন আইডি <bdi className="select-all break-all font-semibold text-slate-800">{adminId}</bdi></p>
            </>
          ) : <p>সুপার অ্যাডমিন অ্যাকাউন্টের স্ট্যাটাস যাচাই করে আবার লগইন করুন।</p>}
        </div>
      )}
      {status === 401 ? <Link href="/login" className={linkClass}>লগইন করুন</Link>
        : status && (status === 403 || status >= 500) && retryHref ? <a href={retryHref} className={linkClass}>আবার চেষ্টা করুন</a> : null}
    </div>
  );
}
