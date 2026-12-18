"use client";

import { LoaderCircle, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { adjustUserWallet, getUserWalletBalance, type UserWalletBalance } from "./user-wallet-actions";

const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const walletBreakdown = [
  ["কাজের রিওয়ার্ড", "taskRewards"],
  ["জেনারেশন কমিশন", "generationCommission"],
  ["সরাসরি রেফারেল", "referralBonus"],
  ["রিসেলিং ইনকাম", "resellingIncome"],
  ["অন্যান্য কাজের ইনকাম", "otherWorkIncome"],
  ["সাব-অ্যাডমিন ইনকাম", "subAdminIncome"],
  ["শপিং টোকেন", "purchaseReward"],
  ["উপলব্ধ টোকেন ব্যালেন্স", "tokenBalance"],
  ["অর্ডারে ব্যবহৃত টোকেন", "orderWalletUsed"],
  ["ব্যালেন্স যোগ", "adjustmentCredits"],
  ["ব্যালেন্স বিয়োগ", "adjustmentDebits"],
  ["পেন্ডিং উইথড্র", "pendingWithdrawals"],
  ["পেইড উইথড্র", "paidWithdrawals"],
] as const;

export default function UserWalletDialog({
  userId,
  fullName,
  label = "ব্যালেন্স",
}: {
  userId: string;
  fullName: string;
  label?: string;
}) {
  const router = useRouter();
  const pending = useRef(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wallet, setWallet] = useState<UserWalletBalance | null>(null);
  const [error, setError] = useState("");

  async function changeOpen(next: boolean) {
    if (pending.current) return;
    setOpen(next);
    setError("");
    if (!next) return;
    setLoading(true);
    setWallet(null);
    try {
      const result = await getUserWalletBalance(userId);
      if (result.success) setWallet(result.wallet);
      else setError(result.message);
    } catch {
      setError("ব্যালেন্স লোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const form = event.currentTarget;
      const result = await adjustUserWallet(userId, new FormData(form));
      if (!result.success) {
        setError(result.message);
        return;
      }
      setWallet(result.wallet);
      form.reset();
      toast.success("ইউজারের ব্যালেন্স সমন্বয় হয়েছে।");
      router.refresh();
    } catch {
      setError("পরিবর্তনের ফল নিশ্চিত করা যায়নি। ব্যালেন্স আবার লোড করে দেখুন।");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11 rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:min-h-10">
          <Wallet aria-hidden="true" className="size-4" /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent
        lang="bn"
        closeLabel="ব্যালেন্স ডায়ালগ বন্ধ করুন"
        className={cn("max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-md gap-4 overflow-y-auto rounded-2xl border-slate-200 bg-white p-4 sm:p-6 [&>button]:grid [&>button]:size-10 [&>button]:place-items-center", saving && "[&>button]:hidden")}
      >
        <div className="space-y-1 pr-10">
          <DialogTitle className="text-xl font-bold text-slate-900">ইউজার ব্যালেন্স</DialogTitle>
          <DialogDescription className="break-all text-slate-600">{fullName}</DialogDescription>
        </div>

        <div className="rounded-xl bg-slate-900 p-4 text-white">
          <p className="text-sm text-slate-300">বর্তমান ব্যালেন্স</p>
          <p aria-live="polite" className="mt-1 text-2xl font-bold tabular-nums">
            {loading ? "লোড হচ্ছে…" : wallet === null ? "—" : "৳ " + amountFormat.format(wallet.balance)}
          </p>
        </div>

        {wallet && (
          <dl className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm sm:grid-cols-3">
            {walletBreakdown.map(([label, key]) => {
              const amount = wallet[key];
              return amount == null ? null : (
                <div key={key} className="min-w-0 rounded-lg bg-slate-50 p-2.5">
                  <dt className="text-xs leading-snug text-slate-600">{label}</dt>
                  <dd className="mt-1 break-words font-semibold tabular-nums text-slate-900">৳{amountFormat.format(amount)}</dd>
                </div>
              );
            })}
          </dl>
        )}

        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm leading-relaxed text-rose-800">{error}</p>}

        <form onSubmit={submit} aria-busy={saving} className="space-y-4">
          <fieldset disabled={loading || saving || wallet === null} className="space-y-3">
            <label className="block space-y-1.5 text-sm font-semibold text-slate-800">
              সমন্বয়ের ধরন
              <select name="type" required defaultValue="credit" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
                <option value="credit">ব্যালেন্স যোগ করুন</option>
                <option value="debit">ব্যালেন্স থেকে বাদ দিন</option>
              </select>
            </label>
            <label className="block space-y-1.5 text-sm font-semibold text-slate-800">
              পরিমাণ (৳)
              <Input name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required placeholder="যেমন 100" className="min-h-11 rounded-xl border-slate-300 font-normal" />
            </label>
            <label className="block space-y-1.5 text-sm font-semibold text-slate-800">
              নোট <span className="font-normal text-slate-500">(ঐচ্ছিক)</span>
              <textarea name="note" rows={3} maxLength={500} placeholder="সমন্বয়ের কারণ লিখুন" className="w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" />
            </label>
          </fieldset>
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving} className="min-h-11 rounded-xl">বন্ধ করুন</Button>
            </DialogClose>
            <Button type="submit" disabled={loading || saving || wallet === null} className="min-h-11 rounded-xl bg-emerald-700 font-semibold text-white hover:bg-emerald-800">
              {saving && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
              {saving ? "সংরক্ষণ হচ্ছে…" : "ব্যালেন্স আপডেট করুন"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
