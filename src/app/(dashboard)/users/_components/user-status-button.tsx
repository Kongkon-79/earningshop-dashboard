"use client";

import { Ban, LoaderCircle, UnlockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { changeUserStatus } from "./user-status-action";

type StatusButtonProps = {
  id: string;
  email: string;
  fullName: string;
  locked: boolean;
  canManage: boolean;
};

export default function UserStatusButton({ id, email, fullName, locked, canManage }: StatusButtonProps) {
  const router = useRouter();
  const lock = useRef(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const Icon = locked ? UnlockKeyhole : Ban;
  const label = locked ? "আনলক" : "লক";

  function changeOpen(next: boolean) {
    if (lock.current) return;
    setError("");
    setOpen(next);
  }

  async function confirmStatus() {
    if (!canManage || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");

    try {
      const result = await changeUserStatus({ id, email, status: locked ? "active" : "suspended" });
      if (!result.success) {
        setError(result.message);
        return;
      }

      setOpen(false);
      toast.success(locked ? "ইউজারের স্ট্যাটাস সক্রিয় হয়েছে।" : "ইউজারের স্ট্যাটাস স্থগিত হয়েছে।");
      router.refresh();
    } catch {
      setError("স্ট্যাটাস আপডেট নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকা দেখুন।");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={!canManage}
          aria-label={`${fullName} ${label} করুন`}
          title={canManage ? undefined : "এই অ্যাকাউন্টের স্ট্যাটাস এখানে বদলানো যায় না।"}
          className={cn(
            "min-h-11 rounded-xl bg-white px-3 text-sm font-semibold sm:min-h-10",
            locked ? "border-emerald-200 text-emerald-800 hover:bg-emerald-50" : "border-rose-200 text-rose-700 hover:bg-rose-50",
          )}
        >
          <Icon aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>

      <DialogContent
        lang="bn"
        closeLabel="স্ট্যাটাস মডাল বন্ধ করুন"
        className={cn(
          "max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-sm gap-4 overflow-y-auto rounded-2xl border-slate-200 bg-white p-4 sm:p-6 [&>button]:grid [&>button]:size-10 [&>button]:place-items-center",
          busy && "[&>button]:hidden",
        )}
      >
        <div className="space-y-2 pr-10">
          <DialogTitle className="text-xl font-bold leading-snug text-slate-900">ইউজার {label} করবেন?</DialogTitle>
          <DialogDescription className="leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
            <strong className="text-slate-900">{fullName}</strong>-এর স্ট্যাটাস {locked ? "সক্রিয়" : "স্থগিত"} হবে।
          </DialogDescription>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm leading-relaxed text-red-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={busy} className="min-h-11 rounded-xl">বাতিল</Button>
          </DialogClose>
          <Button
            type="button"
            onClick={confirmStatus}
            disabled={busy}
            className={cn("min-h-11 rounded-xl font-semibold text-white", locked ? "bg-emerald-700 hover:bg-emerald-800" : "bg-rose-700 hover:bg-rose-800")}
          >
            {busy && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
            {busy ? "আপডেট হচ্ছে…" : `${label} করুন`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
