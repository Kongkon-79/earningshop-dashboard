"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { approveOtherWork, rejectOtherWork } from "./other-work-actions";

/** Amount + approve on the same card: one click approves and adds the balance. */
export default function OtherWorkReview({ id, claimed }: { id: string; claimed: number | null }) {
  const router = useRouter();
  const [amount, setAmount] = useState(claimed && claimed > 0 ? String(claimed) : "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);

  async function run(kind: "approve" | "reject") {
    if (busy) return;
    const value = Math.round(Number(amount) * 100) / 100;
    if (kind === "approve" && !(value > 0)) {
      toast.error("ব্যালেন্সে কত টাকা যোগ হবে লিখুন।");
      return;
    }
    setBusy(kind);
    try {
      const result = kind === "approve" ? await approveOtherWork(id, value, note) : await rejectOtherWork(id, note);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(kind === "approve" ? `অনুমোদন হয়েছে, ৳${value} ব্যালেন্সে যোগ হয়েছে।` : "সাবমিশন প্রত্যাখ্যাত।");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-2 rounded-xl bg-slate-50 p-3">
      <label className="text-xs font-semibold text-slate-700">
        ব্যালেন্সে যোগ (৳)
        <input value={amount} onChange={(event) => setAmount(event.currentTarget.value)} inputMode="decimal" dir="ltr" className="mt-1 block h-10 w-28 rounded-lg border border-slate-300 bg-white px-2 text-sm" />
      </label>
      <label className="min-w-40 flex-1 text-xs font-semibold text-slate-700">
        নোট
        <input value={note} onChange={(event) => setNote(event.currentTarget.value)} maxLength={500} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" />
      </label>
      <Button type="button" disabled={Boolean(busy)} onClick={() => run("approve")} className="h-10 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
        {busy === "approve" && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />} অনুমোদন ও ব্যালেন্স যোগ
      </Button>
      <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => run("reject")} className="h-10 rounded-lg border-rose-200 text-rose-700 hover:bg-rose-50">
        {busy === "reject" && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />} প্রত্যাখ্যান
      </Button>
    </div>
  );
}
