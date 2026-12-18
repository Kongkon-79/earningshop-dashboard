import { Banknote, ChartNoAxesColumnIncreasing, ClipboardCheck, RefreshCw, ShieldAlert, TrendingUp, UsersRound } from "lucide-react";
import LogoutModal from "@/components/modals/LogoutModal";
import { Button } from "@/components/ui/button";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { getAdminReport } from "./report-data";

const countFormat = new Intl.NumberFormat("bn-BD");
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const sectionClass = "mx-auto w-full max-w-[69rem] space-y-4 pt-[var(--dashboard-gutter)] [container-type:inline-size] sm:space-y-6";
const buttonClass = "min-h-11 rounded-xl border-slate-300 bg-white text-slate-800 hover:bg-slate-50";

function formatAmount(amount: number) {
  return `${amount < 0 ? "−" : ""}৳${amountFormat.format(Math.abs(amount))}`;
}

function ReportLoadError({ status, adminId }: { status: number; adminId?: string }) {
  const expired = status === 401;
  const forbidden = status === 403;
  const Icon = forbidden || expired ? ShieldAlert : ChartNoAxesColumnIncreasing;

  return (
    <div className="flex min-h-48 min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
      <span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-800">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p role="alert" className="font-semibold">
        {forbidden ? "রিপোর্ট দেখার অনুমতি প্রয়োজন।" : expired ? "সেশন শেষ হয়েছে। আবার লগইন করুন।" : "রিপোর্ট লোড করা যায়নি।"}
      </p>
      {forbidden && (
        <div className="space-y-1 text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
          {adminId ? (
            <>
              <p>সুপার অ্যাডমিন <strong>অ্যাডমিন অনুমতি</strong> পেজ থেকে <strong>রিপোর্ট দেখা</strong> (<bdi>reports.read</bdi>) অনুমতি দিতে পারবেন।</p>
              <p>অ্যাডমিন আইডি <bdi dir="ltr" className="select-all font-semibold text-slate-800">{adminId}</bdi></p>
            </>
          ) : <p>সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।</p>}
        </div>
      )}
      {expired ? (
        <LogoutModal callbackUrl="/login">
          <Button type="button" variant="outline" className={buttonClass}>আবার লগইন করুন</Button>
        </LogoutModal>
      ) : (
        <Button asChild variant="outline" className={buttonClass}>
          <a href="/reports"><RefreshCw aria-hidden="true" /> আবার চেষ্টা করুন</a>
        </Button>
      )}
    </div>
  );
}

export default async function ReportsContainer() {
  const { accessToken, id, role } = await getDashboardUser();
  const [report, overview] = await getAdminReport(accessToken);
  if (!report.ok) {
    return (
      <section aria-label="রিপোর্ট" className={sectionClass}>
        <ReportLoadError status={report.status} adminId={role === "admin" ? id : undefined} />
      </section>
    );
  }

  const data = report.data;
  const pendingCount = overview.ok ? countFormat.format(overview.data.pendingWithdrawals) : null;
  const paidCount = countFormat.format(data.paidWithdrawalCount);
  const metrics = [
    { label: "মোট ইউজার", value: overview.ok ? countFormat.format(overview.data.totalUsers) : null, icon: UsersRound },
    { label: "অনুমোদিত কাজ", value: countFormat.format(data.approvedSubmissions), icon: ClipboardCheck },
    {
      label: "সম্পন্ন উইথড্র",
      value: paidCount,
      detail: pendingCount === null
        ? `পেন্ডিং পরিমাণ ${formatAmount(data.pendingWithdrawals)}`
        : `পেন্ডিং ${pendingCount}টি · ${formatAmount(data.pendingWithdrawals)}`,
      icon: Banknote,
    },
    { label: "মোট উইথড্র পেমেন্ট", value: formatAmount(data.paidWithdrawals), icon: TrendingUp, highlight: true },
  ];
  const transactions: { label: string; amount: number; detail?: string }[] = [
    {
      label: "কাজের রিওয়ার্ড",
      amount: data.taskRewards,
      detail: data.transactionCounts?.taskRewards == null ? undefined : `${countFormat.format(data.transactionCounts.taskRewards)}টি রেকর্ড`,
    },
    { label: "উইথড্র", amount: -data.paidWithdrawals, detail: `${paidCount}টি সম্পন্ন` },
    {
      label: "জেনারেশন কমিশন",
      amount: data.generationCommission,
      detail: data.transactionCounts?.generationCommissions == null ? undefined : `${countFormat.format(data.transactionCounts.generationCommissions)}টি রেকর্ড`,
    },
    ...(data.referralBonus == null ? [] : [{ label: "রেফার ইনকাম (সরাসরি রেফার বোনাস)", amount: data.referralBonus }]),
    ...(data.subAdminIncome == null ? [] : [{ label: "সাব-অ্যাডমিন ইনকাম", amount: data.subAdminIncome }]),
    ...(data.resellingIncome == null ? [] : [{ label: "রিসেলিং ইনকাম", amount: data.resellingIncome }]),
    ...(data.otherWorkIncome == null ? [] : [{ label: "অন্যান্য কাজের ইনকাম", amount: data.otherWorkIncome }]),
    ...(data.purchaseReward == null ? [] : [{ label: "শপিং টোকেন (ক্রয় রিওয়ার্ড)", amount: data.purchaseReward }]),
    ...(data.orderWalletUsed == null ? [] : [{ label: "অর্ডারে ব্যবহৃত ওয়ালেট", amount: -data.orderWalletUsed }]),
    ...(data.adjustmentCredits == null ? [] : [{
      label: "অ্যাডমিনের ব্যালেন্স যোগ",
      amount: data.adjustmentCredits,
      detail: data.transactionCounts?.adjustmentCredits == null ? undefined : `${countFormat.format(data.transactionCounts.adjustmentCredits)}টি সমন্বয়`,
    }]),
    ...(data.adjustmentDebits == null ? [] : [{
      label: "অ্যাডমিনের ব্যালেন্স বিয়োগ",
      amount: -data.adjustmentDebits,
      detail: data.transactionCounts?.adjustmentDebits == null ? undefined : `${countFormat.format(data.transactionCounts.adjustmentDebits)}টি সমন্বয়`,
    }]),
    { label: "অর্ডারের যাচাইকৃত পেমেন্ট", amount: data.verifiedOrderPayments },
    { label: "প্যাকেজের যাচাইকৃত পেমেন্ট", amount: data.verifiedPackagePayments },
  ];

  return (
    <div className={sectionClass}>
      <dl aria-label="রিপোর্টের সারসংক্ষেপ" className="grid gap-3 sm:gap-4 [@container(min-width:20rem)]:grid-cols-2 [@container(min-width:54rem)]:grid-cols-4">
        {metrics.map(({ label, value, detail, icon: Icon, highlight }) => (
          <div
            key={label}
            className={cn(
              "flex min-h-28 min-w-0 flex-col gap-3 rounded-2xl border p-4 shadow-sm sm:min-h-36 sm:p-5",
              highlight ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900",
            )}
          >
            <dt className={cn("flex items-start justify-between gap-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere]", highlight ? "text-slate-300" : "text-slate-600")}>
              <span className="min-w-0 pt-1">{label}</span>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", highlight ? "bg-white/15 text-white" : "bg-teal-50 text-teal-800")}>
                <Icon aria-hidden="true" className="size-4" />
              </span>
            </dt>
            <dd className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
              <span className="block text-2xl font-bold leading-tight tabular-nums sm:text-3xl">
                {value ?? <><span aria-hidden="true">—</span><span className="sr-only">তথ্য পাওয়া যায়নি</span></>}
              </span>
              {detail && <span className="block text-sm leading-snug text-slate-600">{detail}</span>}
            </dd>
          </div>
        ))}
      </dl>

      {!overview.ok && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          <p className="min-w-0 [overflow-wrap:anywhere]">
            {overview.status === 403
              ? <>মোট ইউজার ও পেন্ডিং উইথড্রের সংখ্যা দেখতে <bdi className="font-semibold">dashboard.read</bdi> অনুমতি প্রয়োজন।</>
              : "মোট ইউজার ও পেন্ডিং উইথড্রের সংখ্যা লোড করা যায়নি।"}
          </p>
          {overview.status !== 403 && (
            <a href="/reports" className="inline-flex min-h-11 items-center font-semibold text-emerald-800 underline-offset-4 hover:underline focus-visible:outline-emerald-700">আবার চেষ্টা করুন</a>
          )}
        </div>
      )}

      {data.profit && (
        <section aria-labelledby="report-profit" className="min-w-0 overflow-hidden rounded-2xl border border-emerald-200 bg-white">
          <h2 id="report-profit" className="border-b border-emerald-100 bg-emerald-50 px-4 py-4 text-lg font-bold sm:px-5">
            মেইন অ্যাডমিন প্রফিট
          </h2>
          <dl className="divide-y divide-slate-100 text-sm">
            {[
              ["প্যাকেজ থেকে রেফার বোনাস প্রদান", -data.profit.packageReferralPaid],
              ["প্যাকেজ থেকে জেনারেশন প্রদান", -data.profit.packageGenerationPaid],
              ["প্যাকেজ থেকে সাব-অ্যাডমিন প্রদান", -data.profit.packageSubAdminPaid],
              ["প্যাকেজ থেকে কোম্পানির লাভ", data.profit.packageCompanyProfit],
              ["উইথড্র সার্ভিস চার্জ", data.profit.withdrawalServiceCharges],
              ["টোকেন/ওয়ালেট ব্যবহারের সার্ভিস চার্জ", data.profit.walletOrderServiceCharges],
            ].map(([label, amount]) => (
              <div key={label as string} className="flex justify-between gap-3 px-4 py-3 sm:px-5">
                <dt className="font-semibold">{label}</dt>
                <dd className={cn("font-semibold tabular-nums", (amount as number) < 0 ? "text-rose-700" : "text-emerald-800")}>{formatAmount(amount as number)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 bg-slate-900 px-4 py-4 text-white sm:px-5">
              <dt className="font-bold">মোট কোম্পানির প্রফিট</dt>
              <dd className="text-lg font-bold tabular-nums">{formatAmount(data.profit.totalCompanyProfit)}</dd>
            </div>
          </dl>
          {data.subAdmins != null && <p className="px-4 py-3 text-xs text-slate-600 sm:px-5">মোট সাব-অ্যাডমিন: {countFormat.format(data.subAdmins)}</p>}
        </section>
      )}

      <section aria-labelledby="report-transactions" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <h2 id="report-transactions" className="border-b border-slate-100 px-4 py-4 text-lg font-bold leading-snug sm:px-5">
          লেনদেনের ধরন অনুযায়ী
        </h2>
        <dl className="divide-y divide-slate-100">
          {transactions.map(({ label, amount, detail }) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-4 sm:px-5">
              <dt className="min-w-0 flex-1 basis-28 font-semibold leading-snug [overflow-wrap:anywhere]">
                {label}
                {detail && <span className="mt-1 block text-xs font-normal text-slate-600">{detail}</span>}
              </dt>
              <dd className={cn(
                "ml-auto min-w-0 max-w-full text-right text-sm font-semibold tabular-nums [overflow-wrap:anywhere]",
                amount < 0 ? "text-rose-700" : amount > 0 ? "text-emerald-800" : "text-slate-600",
              )}>
                {formatAmount(amount)}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
