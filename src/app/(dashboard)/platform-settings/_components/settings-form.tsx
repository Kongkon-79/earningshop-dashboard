"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveSettings } from "./settings-actions";

export type PlatformSettings = {
  serviceChargeRate: number;
  tokenWithdrawChargeRate: number;
  purchaseRewardRate: number;
  resellCommissionRate: number;
  minWithdrawal: number;
  tokenMinWithdrawal: number;
  noticeTitle: string;
  noticeText: string;
  noticeActive: boolean;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
};

const paymentFields = [
  { name: "bkashNumber", label: "বিকাশ নম্বর" },
  { name: "nagadNumber", label: "নগদ নম্বর" },
  { name: "rocketNumber", label: "রকেট নম্বর" },
] as const;

const field = "mt-1.5 block h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm";

export default function SettingsForm({ settings, isSuperadmin }: { settings: PlatformSettings; isSuperadmin: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await saveSettings(new FormData(event.currentTarget));
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success("সেটিংস সংরক্ষণ হয়েছে।");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold">চার্জ ও রিওয়ার্ড</h2>
        {!isSuperadmin && <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">শতাংশগুলো শুধু সুপার অ্যাডমিন বদলাতে পারবেন।</p>}
        <fieldset disabled={!isSuperadmin} className="grid gap-4 disabled:opacity-70 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold">
            সার্ভিস চার্জ (%)
            <input name="serviceChargeRate" type="number" min={0} max={100} step="0.01" defaultValue={settings.serviceChargeRate} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-600">ইনকাম উইথড্র ও অর্ডারে টোকেন ব্যবহারে কাটবে।</span>
          </label>
          <label className="text-sm font-semibold">
            টোকেন উইথড্র চার্জ (%)
            <input name="tokenWithdrawChargeRate" type="number" min={0} max={100} step="0.01" defaultValue={settings.tokenWithdrawChargeRate} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-600">টোকেন উইথড্র করলে এই % কেটে বাকিটা দেওয়া হবে।</span>
          </label>
          <label className="text-sm font-semibold">
            শপিং টোকেন (%)
            <input name="purchaseRewardRate" type="number" min={0} max={100} step="0.01" defaultValue={settings.purchaseRewardRate} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-600">স্থায়ী সদস্য প্রোডাক্ট কিনলে ডেলিভারির পর পাবে।</span>
          </label>
          <label className="text-sm font-semibold">
            রিসেলিং কমিশন (লাভের %)
            <input name="resellCommissionRate" type="number" min={0} max={100} step="0.01" defaultValue={settings.resellCommissionRate} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-600">প্রোডাক্টে হাতে কমিশন (৳) না দিলে লাভের (বিক্রয়মূল্য − ক্রয় মূল্য) এই % অটো হবে।</span>
          </label>
          </fieldset>
          <label className="text-sm font-semibold">
            সর্বনিম্ন উইথড্র (৳)
            <input name="minWithdrawal" type="number" min={0} step="0.01" defaultValue={settings.minWithdrawal} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-600">ইনকাম ব্যালেন্স থেকে উইথড্রর জন্য।</span>
          </label>
          <label className="text-sm font-semibold">
            টোকেন উইথড্রর সর্বনিম্ন (৳)
            <input name="tokenMinWithdrawal" type="number" min={0} step="0.01" required defaultValue={settings.tokenMinWithdrawal} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-600">টোকেন ব্যালেন্স থেকে উইথড্রর জন্য (১ টোকেন = ৳১)। এর কম টোকেন অর্ডারে ব্যবহার করা যাবে।</span>
          </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">পেমেন্ট নম্বর</h2>
          <p className="mt-1 text-sm text-slate-600">
            প্রোডাক্ট অর্ডার ও প্যাকেজ কেনার সময় ইউজার যে মাধ্যম বাছবে, এই নম্বরটাই দেখবে এবং এতে টাকা পাঠাবে। ঘর খালি রাখলে সেই মাধ্যম চেকআউটে দেখাবে না।
          </p>
        </div>
        {!isSuperadmin && <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">পেমেন্ট নম্বর শুধু সুপার অ্যাডমিন বদলাতে পারবেন।</p>}
        <fieldset disabled={!isSuperadmin} className="grid gap-4 disabled:opacity-70 sm:grid-cols-3">
          {paymentFields.map((item) => (
            <label key={item.name} className="text-sm font-semibold">
              {item.label}
              <input
                name={item.name}
                type="tel"
                inputMode="tel"
                dir="ltr"
                maxLength={20}
                pattern="\+?[0-9][0-9\s\-]{6,19}"
                placeholder="01XXXXXXXXX"
                defaultValue={settings[item.name]}
                className={field}
              />
            </label>
          ))}
        </fieldset>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold">নোটিশ বোর্ড (ইউজার ড্যাশবোর্ডে দেখাবে)</h2>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input name="noticeActive" type="checkbox" defaultChecked={settings.noticeActive} className="size-4" />
          নোটিশ দেখান
        </label>
        <label className="block text-sm font-semibold">
          শিরোনাম
          <input name="noticeTitle" maxLength={150} defaultValue={settings.noticeTitle} className={field} />
        </label>
        <label className="block text-sm font-semibold">
          নোটিশ
          <textarea name="noticeText" maxLength={2000} rows={4} defaultValue={settings.noticeText} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white p-3 text-sm" />
        </label>
      </section>

      <Button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-emerald-700 px-6 font-bold text-white hover:bg-emerald-800">
        {busy && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
        সংরক্ষণ করুন
      </Button>
    </form>
  );
}
