"use client";

import { BadgeCheck, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import { updateOrder } from "./order-actions";
import type { AdminOrder, OrderAction } from "./order-data";
import { PaymentBadge, linkClass, orderStatusLabels, paymentLabels } from "./order-ui";

const labels = {
  approve: { button: "নিশ্চিত করুন", title: "অর্ডার নিশ্চিত করুন", success: "অর্ডার নিশ্চিত হয়েছে।" },
  ship: { button: "পাঠানো হয়েছে", title: "অর্ডার পাঠানো হয়েছে?", success: "অর্ডার পাঠানোর স্ট্যাটাস আপডেট হয়েছে।" },
  deliver: { button: "ডেলিভারি সম্পন্ন করুন", title: "ডেলিভারি নিশ্চিত করুন", success: "অর্ডারের ডেলিভারি সম্পন্ন হয়েছে।" },
  cancel: { button: "অর্ডার বাতিল করুন", title: "অর্ডারটি বাতিল করবেন?", success: "অর্ডার বাতিল হয়েছে।" },
} satisfies Record<OrderAction, { button: string; title: string; success: string }>;

const primary = "inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-900 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60";
const danger = "inline-flex min-h-11 items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60";

type OrderControlsProps = {
  order: Pick<AdminOrder, "_id" | "orderStatus" | "paymentMethod" | "paymentStatus" | "totalPrice" | "senderPhone" | "transactionId">;
  compact?: boolean;
};

export default function OrderControls({ order, compact = false }: OrderControlsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<OrderAction>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const saving = useRef(false);
  const opener = useRef<HTMLElement>();
  const awaitingCash = order.paymentMethod === "cod" && order.paymentStatus === "pending";
  const paidOrCash = awaitingCash || order.paymentStatus === "verified";
  const isMobilePayment = order.paymentMethod !== "cod" && order.paymentMethod !== "token";
  const needsPaymentCheck = isMobilePayment && order.orderStatus === "pending" && order.paymentStatus === "pending";

  const actions: OrderAction[] = [];
  if (order.orderStatus === "pending") actions.push("approve");
  if (order.orderStatus === "confirmed" && paidOrCash) actions.push("ship");
  if ((order.orderStatus === "confirmed" || order.orderStatus === "shipped") && paidOrCash) actions.push("deliver");
  if (order.orderStatus === "pending" || order.orderStatus === "confirmed") actions.push("cancel");

  function openAction(action: OrderAction, trigger: HTMLElement) {
    if (saving.current || refreshing) return;
    opener.current = trigger;
    setError("");
    setMode(action);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode || saving.current || !actions.includes(mode)) return;
    const fields = new FormData(event.currentTarget);
    const payload = mode === "approve"
      ? { action: mode, expectedDeliveryDate: fields.get("expectedDeliveryDate") }
      : mode === "deliver" && awaitingCash
        ? { action: mode, cashCollected: fields.has("cashCollected") }
        : { action: mode };
    if (mode === "deliver" && awaitingCash && !fields.has("cashCollected")) {
      setError("ডেলিভারি সম্পন্ন করতে টাকা সংগ্রহের বিষয়টি নিশ্চিত করুন।");
      return;
    }
    saving.current = true;
    setPending(true);
    setError("");

    try {
      const result = await updateOrder(order._id, payload);
      if (!result.success) {
        if (result.stale) {
          setMode(undefined);
          toast.error(result.message);
          startRefresh(() => router.refresh());
        } else {
          setError(result.message);
        }
        return;
      }
      setMode(undefined);
      if (mode === "approve" && result.emailSent === false) {
        toast.warning("অর্ডার নিশ্চিত হয়েছে। নিশ্চিতকরণের ইমেইল পাঠানো যায়নি।");
      } else {
        toast.success(labels[mode].success);
      }
      startRefresh(() => router.refresh());
    } catch {
      setError("অর্ডার আপডেট করা যায়নি। আবার চেষ্টা করার আগে স্ট্যাটাস দেখুন।");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  const verifying = mode === "approve" && needsPaymentCheck;
  if (!compact && !actions.length) return null;

  return (
    <div className={compact ? "grid justify-items-start gap-2" : "flex flex-wrap gap-2"}>
      {compact ? (
        <>
          {needsPaymentCheck && (
            <button
              type="button"
              disabled={pending || refreshing}
              className={cn(primary, "gap-2 bg-emerald-700 shadow-sm hover:bg-emerald-800")}
              onClick={(event) => openAction("approve", event.currentTarget)}
            >
              <BadgeCheck aria-hidden="true" className="size-4" /> পেমেন্ট যাচাই
            </button>
          )}
          {order.paymentStatus === "verified" && (
            <PaymentBadge paymentMethod={order.paymentMethod} paymentStatus={order.paymentStatus} />
          )}
          {actions.length > 0 && (
            <div className="relative w-full">
              <select
                aria-label="অর্ডারের স্ট্যাটাস পরিবর্তন করুন"
                className={cn(linkClass, "block w-full appearance-none pr-9 text-slate-900 shadow-sm disabled:opacity-60")}
                value=""
                disabled={pending || refreshing}
                onChange={(event) => {
                  const action = actions.find((value) => value === event.target.value);
                  if (action) openAction(action, event.currentTarget);
                }}
              >
                <option value="">{orderStatusLabels[order.orderStatus]}</option>
                {actions.map((action) => <option key={action} value={action}>{labels[action].button}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            </div>
          )}
        </>
      ) : (
        actions.map((action) => (
          <button key={action} type="button" disabled={pending || refreshing} className={action === "cancel" ? danger : primary}
            onClick={(event) => openAction(action, event.currentTarget)}>
            {labels[action].button}
          </button>
        ))
      )}
      <Dialog open={Boolean(mode)} onOpenChange={(open) => { if (!open && !saving.current) setMode(undefined); }}>
        {mode && (
          <DialogContent
            closeLabel="অর্ডারের ডায়ালগ বন্ধ করুন"
            onCloseAutoFocus={(event) => {
              if (!opener.current?.isConnected) return;
              event.preventDefault();
              opener.current.focus();
            }}
            className={cn("max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-4 sm:rounded-2xl sm:p-6", pending && "[&>button]:hidden")}
          >
            <DialogTitle className="pr-6 leading-snug">{verifying ? "পেমেন্ট যাচাই ও অর্ডার নিশ্চিত করুন" : labels[mode].title}</DialogTitle>
            <DialogDescription>
              {mode === "approve"
                ? order.paymentMethod === "cod" || order.paymentMethod === "token"
                  ? "গ্রাহকের জন্য সম্ভাব্য ডেলিভারির তারিখ দিন।"
                  : "লেনদেন যাচাই করে সম্ভাব্য ডেলিভারির তারিখ দিন।"
                : mode === "ship" ? "অর্ডারটি পাঠানো হয়ে থাকলে স্ট্যাটাস আপডেট করুন।"
                : mode === "deliver" ? "গ্রাহক পণ্য পেলে ডেলিভারি সম্পন্ন করুন।"
                : order.paymentMethod === "token" ? "বাতিল করলে ব্যবহৃত টোকেন ব্যাকএন্ড থেকে ফেরত যাবে।" : "বাতিল করলে অর্ডারের স্ট্যাটাস বাতিল হয়ে যাবে।"}
            </DialogDescription>
            {verifying && (
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm [overflow-wrap:anywhere]">
                <div><dt className="text-slate-600">পেমেন্ট মাধ্যম</dt><dd className="font-semibold">{paymentLabels[order.paymentMethod]}</dd></div>
                <div><dt className="text-slate-600">মোট টাকা</dt><dd className="font-semibold">{formatProductPrice(order.totalPrice)}</dd></div>
                {order.senderPhone && <div><dt className="text-slate-600">প্রেরকের নম্বর</dt><dd><bdi dir="ltr" className="select-all font-semibold">{order.senderPhone}</bdi></dd></div>}
                {order.transactionId && <div><dt className="text-slate-600">ট্রানজ্যাকশন আইডি</dt><dd><bdi dir="ltr" className="select-all font-semibold">{order.transactionId}</bdi></dd></div>}
              </dl>
            )}
            <form onSubmit={submit} aria-busy={pending} className="space-y-4">
              {mode === "approve" && (
                <label className="block text-sm font-semibold text-slate-800">
                  সম্ভাব্য ডেলিভারির তারিখ
                  <input name="expectedDeliveryDate" type="date" required disabled={pending} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base focus-visible:outline-teal-700" />
                </label>
              )}
              {mode === "deliver" && awaitingCash && (
                <label className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">
                  <input type="checkbox" name="cashCollected" required disabled={pending} className="size-4 accent-teal-800" />
                  গ্রাহকের কাছ থেকে টাকা সংগ্রহ করা হয়েছে
                </label>
              )}
              {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <DialogClose asChild><button type="button" disabled={pending} className={linkClass}>ফিরে যান</button></DialogClose>
                <button type="submit" disabled={pending} className={mode === "cancel" ? danger : primary}>
                  {pending ? "আপডেট হচ্ছে…" : verifying ? "যাচাই করে নিশ্চিত করুন" : labels[mode].button}
                </button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
