import { ArrowRight, Wallet } from "lucide-react";
import Link from "next/link";
import { getReportTotals } from "@/lib/backend-dashboard";
import { getDashboardUser } from "@/lib/dashboard-auth";

const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const linkClass = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline-teal-700";

export default async function BalanceContainer() {
  const { accessToken } = await getDashboardUser();
  const result = await getReportTotals(accessToken);
  const amounts = result.ok ? [
    { label: "কাজের মোট রিওয়ার্ড", value: result.data.taskRewards },
    { label: "জেনারেশন কমিশন", value: result.data.generationCommission },
    ...(result.data.referralBonus == null ? [] : [{ label: "এর মধ্যে সরাসরি রেফারেল বোনাস", value: result.data.referralBonus }]),
    ...(result.data.resellingIncome == null ? [] : [{ label: "রিসেলিং ইনকাম", value: result.data.resellingIncome }]),
    ...(result.data.otherWorkIncome == null ? [] : [{ label: "অন্যান্য কাজের ইনকাম", value: result.data.otherWorkIncome }]),
    ...(result.data.subAdminIncome == null ? [] : [{ label: "সাব-অ্যাডমিন ইনকাম", value: result.data.subAdminIncome }]),
    ...(result.data.purchaseReward == null ? [] : [{ label: "শপিং টোকেন (ক্রয় রিওয়ার্ড)", value: result.data.purchaseReward }]),
    ...(result.data.tokenBalance == null ? [] : [{ label: "উপলব্ধ টোকেন ব্যালেন্স", value: result.data.tokenBalance }]),
    ...(result.data.orderWalletUsed == null ? [] : [{ label: "অর্ডারে ব্যবহৃত টোকেন", value: -result.data.orderWalletUsed }]),
    ...(result.data.adjustmentCredits == null ? [] : [{ label: "অ্যাডমিনের ব্যালেন্স যোগ", value: result.data.adjustmentCredits }]),
    ...(result.data.adjustmentDebits == null ? [] : [{ label: "অ্যাডমিনের ব্যালেন্স বিয়োগ", value: -result.data.adjustmentDebits }]),
    { label: "পেন্ডিং উইথড্র", value: result.data.pendingWithdrawals },
    { label: "পরিশোধিত উইথড্র", value: result.data.paidWithdrawals },
  ] : [];

  return (
    <section aria-labelledby="wallet-balance-title" className="mx-auto max-w-4xl space-y-4 pt-[var(--dashboard-gutter)]">
      <div className="flex flex-wrap items-start gap-3 rounded-2xl bg-slate-900 p-4 text-white sm:p-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10"><Wallet aria-hidden="true" className="size-5" /></span>
        <div className="min-w-0">
          <h2 id="wallet-balance-title" className="font-semibold">ইউজারদের মোট উপলব্ধ ওয়ালেট ব্যালেন্স</h2>
          {result.ok && <p className="mt-1 text-2xl font-bold tabular-nums [overflow-wrap:anywhere] sm:text-3xl">৳{amountFormat.format(result.data.balance)}</p>}
        </div>
      </div>

      {result.ok ? (
        <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 sm:px-6">
          {amounts.map(({ label, value }) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
              <dt className="text-sm font-semibold text-slate-700">{label}</dt>
              <dd className="ml-auto min-w-0 text-right font-semibold tabular-nums [overflow-wrap:anywhere]">৳{amountFormat.format(value)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p role="alert" className="text-sm font-semibold text-slate-700">
            {result.status === 403 ? "ওয়ালেটের মোট হিসাব দেখতে reports.read অনুমতি প্রয়োজন।"
              : result.status === 401 ? "সেশন শেষ হয়েছে। আবার লগইন করুন।" : "ওয়ালেটের হিসাব লোড করা যায়নি।"}
          </p>
          <a href="/balance" className={`mt-2 ${linkClass}`}>আবার চেষ্টা করুন</a>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/reports" className={linkClass}>পুরো রিপোর্ট <ArrowRight aria-hidden="true" className="size-4" /></Link>
        <Link href="/withdraw" className={linkClass}>উইথড্র রিকোয়েস্ট</Link>
      </div>
    </section>
  );
}
