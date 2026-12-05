"use client";

import { Check, LoaderCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import { reviewWithdrawal } from "./withdraw-actions";
import type { Withdrawal } from "./withdraw-data";

type ReviewMode = "paid" | "reject";

const primaryButton = "min-h-11 rounded-xl bg-emerald-700 px-3.5 font-semibold text-white hover:bg-emerald-800";
const rejectButton = "min-h-11 rounded-xl border-rose-200 bg-white px-3.5 font-semibold text-rose-700 hover:bg-rose-50 hover:text-rose-800";
const fieldClass = "min-w-0 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 shadow-sm placeholder:text-slate-500 focus-visible:border-emerald-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-700";

type WithdrawReviewProps = {
  withdrawal: Pick<Withdrawal, "_id" | "amount" | "phoneNumber">;
  paymentLabel: string;
  requester?: string;
};

export default function WithdrawReview({ withdrawal, paymentLabel, requester }: WithdrawReviewProps) {
  const router = useRouter();
  const [mode, setMode] = useState<ReviewMode>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const paid = mode === "paid";

  function openReview(action: ReviewMode, button: HTMLButtonElement) {
    if (inFlight.current) return;
    trigger.current = button;
    setError("");
    setMode(action);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode || inFlight.current) return;

    const form = new FormData(event.currentTarget);
    const input = paid
      ? { action: mode, paymentReference: String(form.get("paymentReference") ?? "").trim() }
      : { action: mode, note: String(form.get("note") ?? "").trim() };
    if (paid && !input.paymentReference) {
      setError("পেমেন্ট রেফারেন্স দিন।");
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError("");

    try {
      const result = await reviewWithdrawal(withdrawal._id, input);
      if (result.success) {
        toast.success(paid ? "রিকোয়েস্ট পেইড হয়েছে।" : "রিকোয়েস্ট প্রত্যাখ্যান করা হয়েছে।");
        setMode(undefined);
      } else if (result.stale) {
        toast.error(result.message);
        setMode(undefined);
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("রিকোয়েস্টের স্ট্যাটাস নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকা যাচাই করুন।");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
      <Button type="button" className={primaryButton} onClick={(event) => openReview("paid", event.currentTarget)}>
        <Check aria-hidden="true" /> পেইড
      </Button>
      <Button type="button" variant="outline" className={rejectButton} onClick={(event) => openReview("reject", event.currentTarget)}>
        <X aria-hidden="true" /> রিজেক্ট
      </Button>

      <Dialog open={Boolean(mode)} onOpenChange={(open) => { if (!open && !inFlight.current) setMode(undefined); }}>
        {mode && (
          <DialogContent
            lang="bn"
            closeLabel="বন্ধ করুন"
            onCloseAutoFocus={(event) => {
              if (!trigger.current?.isConnected) return;
              event.preventDefault();
              trigger.current.focus();
            }}
            className={cn(
              "max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-md overflow-y-auto overscroll-y-contain rounded-2xl border-slate-200 bg-[#fbfaf7] p-4 text-slate-900 motion-reduce:animate-none sm:rounded-2xl sm:p-6",
              "[&>button]:right-2 [&>button]:top-2 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center",
              busy && "[&>button]:hidden",
            )}
          >
            <div className="min-w-0 space-y-1.5 pr-9">
              <DialogTitle className="text-xl font-bold leading-snug">
                {paid ? "পেইড চিহ্নিত করুন" : "রিকোয়েস্ট প্রত্যাখ্যান করুন"}
              </DialogTitle>
              <DialogDescription className="leading-relaxed text-slate-600">
                {paid
                  ? "নিচের নম্বরে পেমেন্ট সম্পন্ন হলে সেই লেনদেনের রেফারেন্স দিন।"
                  : "প্রত্যাখ্যান করলে এই রিকোয়েস্টের জন্য আটকে থাকা টাকা ইউজারের উপলব্ধ ব্যালেন্সে ফিরে যাবে।"}
              </DialogDescription>
            </div>

            <dl className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-sm [overflow-wrap:anywhere]">
              {requester && <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-slate-600">রিকোয়েস্ট করেছেন</dt><dd className="min-w-0 font-semibold">{requester}</dd></div>}
              <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-slate-600">পরিমাণ</dt><dd className="font-bold text-emerald-800">{formatProductPrice(withdrawal.amount)}</dd></div>
              <div className="flex flex-wrap justify-between gap-x-3"><dt className="text-slate-600">{paymentLabel} নম্বর</dt><dd className="select-all font-semibold"><bdi dir="ltr">{withdrawal.phoneNumber}</bdi></dd></div>
            </dl>

            <form onSubmit={submit} aria-busy={busy} className="min-w-0 space-y-4">
              {paid ? (
                <label className="block space-y-1.5 text-sm font-medium text-slate-800">
                  <span>পেমেন্ট রেফারেন্স <span aria-hidden="true" className="text-rose-700">*</span></span>
                  <Input name="paymentReference" autoComplete="off" placeholder="লেনদেনের ট্রানজেকশন আইডি" maxLength={100} required disabled={busy} className={cn(fieldClass, "h-11 md:text-base")} />
                </label>
              ) : (
                <label className="block space-y-1.5 text-sm font-medium text-slate-800">
                  <span>প্রত্যাখ্যানের কারণ <span className="font-normal text-slate-500">(ঐচ্ছিক)</span></span>
                  <textarea name="note" rows={3} placeholder="যেমন অ্যাকাউন্ট নম্বরটি মেলেনি" maxLength={500} disabled={busy} className={cn(fieldClass, "resize-y py-2.5")} />
                </label>
              )}
              {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <DialogClose asChild>
                  <Button type="button" variant="outline" disabled={busy} className="min-h-11 rounded-xl border-slate-300 bg-white px-3.5">বাতিল</Button>
                </DialogClose>
                <Button type="submit" disabled={busy} className={cn(primaryButton, !paid && "bg-rose-700 hover:bg-rose-800")}>
                  {busy && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
                  {busy ? "সংরক্ষণ হচ্ছে…" : paid ? "পেইড নিশ্চিত করুন" : "প্রত্যাখ্যান করুন"}
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
