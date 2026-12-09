"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { approveResell, rejectResell } from "./reselling-actions";

export default function ResellReview({ id, suggested }: { id: string; suggested: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState(suggested > 0 ? String(suggested) : "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);

  async function run(kind: "approve" | "reject") {
    if (busy) return;
    if (kind === "approve" && !(Number(amount) > 0)) {
      toast.error("ইনকামের পরিমাণ দিন।");
      return;
    }
    setBusy(kind);
    try {
      const result = kind === "approve"
        ? await approveResell(id, Math.round(Number(amount) * 100) / 100, note)
        : await rejectResell(id, note);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(kind === "approve" ? "সেল নিশ্চিত হয়েছে, ইনকাম যোগ হয়েছে।" : "সাবমিশন প্রত্যাখ্যাত।");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs font-semibold text-slate-700">
        ইনকাম (৳)
        <input value={amount} onChange={(event) => setAmount(event.currentTarget.value)} inputMode="decimal" dir="ltr" className="mt-1 block h-10 w-24 rounded-lg border border-slate-300 px-2 text-sm" />
      </label>
      <label className="min-w-40 flex-1 text-xs font-semibold text-slate-700">
        নোট
        <input value={note} onChange={(event) => setNote(event.currentTarget.value)} maxLength={500} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-2 text-sm" />
      </label>
      <Button type="button" disabled={Boolean(busy)} onClick={() => run("approve")} className="h-10 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
        {busy === "approve" && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />} সেল নিশ্চিত
      </Button>
      <Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => run("reject")} className="h-10 rounded-lg border-rose-200 text-rose-700 hover:bg-rose-50">
        {busy === "reject" && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />} প্রত্যাখ্যান
      </Button>
    </div>
  );
}
