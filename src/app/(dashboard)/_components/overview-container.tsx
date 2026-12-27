import { ArrowRight, Banknote, ClipboardCheck, Inbox, UsersRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { getAdminOverview } from "@/lib/dashboard-overview";
import { cn } from "@/lib/utils";
import { getAdminWithdrawals, getWithdrawerNames } from "../withdraw/_components/withdraw-data";

const numberFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });

function OverviewPanel({ id, title, href, linkLabel, children }: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-h-44 min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id={id} className="min-w-0 text-lg font-bold leading-snug text-slate-900 [overflow-wrap:anywhere] sm:text-xl">{title}</h2>
        <Link
          href={href}
          aria-label={linkLabel}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-1 text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
        >
          সব দেখুন <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {children}
    </section>
  );
}

function addCounts(main: number | null, work: number | null) {
  if (main === null && work === null) return null;
  return (main ?? 0) + (work ?? 0);
}

const payoutLabels: Record<string, string> = { bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট" };

export default async function OverviewContainer() {
  const { accessToken } = await getDashboardUser();
  const [overview, withdrawals] = await Promise.all([
    getAdminOverview(accessToken),
    getAdminWithdrawals(accessToken, 1, "pending", 4),
  ]);
  const { totalUsers, pendingCount, pendingSubmissions, pendingOrders, pendingPackagePurchases, pendingWorkWithdrawals, pendingWorkWithdrawalCount } = overview;
  const pendingWithdrawals = withdrawals.ok ? withdrawals.data : null;
  const names = pendingWithdrawals ? await getWithdrawerNames(accessToken, pendingWithdrawals) : null;
  const metrics = [
    { label: "মোট ইউজার", value: totalUsers, icon: UsersRound, highlight: true },
    { label: "পেন্ডিং জমা", value: pendingCount, icon: ClipboardCheck },
    { label: "পেন্ডিং উইথড্র", value: addCounts(overview.pendingWithdrawals ?? (withdrawals.ok ? withdrawals.meta.total : null), pendingWorkWithdrawalCount), icon: Banknote },
    { label: "নতুন অর্ডার", value: pendingOrders, icon: Inbox },
  ];

  return (
    <div className="space-y-5 pt-[var(--dashboard-gutter)] [container-type:inline-size] sm:space-y-7">
      <dl aria-label="প্ল্যাটফর্মের সারসংক্ষেপ" className="grid gap-3 sm:gap-4 [@container(min-width:20rem)]:grid-cols-2 [@container(min-width:55rem)]:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, highlight }) => (
          <div
            key={label}
            className={cn(
              "flex min-h-32 min-w-0 flex-col justify-between gap-3 rounded-2xl border p-4 shadow-sm sm:min-h-40 sm:p-6",
              highlight ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900",
            )}
          >
            <dt className={cn("flex items-start justify-between gap-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere]", highlight ? "text-slate-300" : "text-slate-600")}>
              <span className="min-w-0 pt-1">{label}</span>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full sm:size-11", highlight ? "bg-white/15 text-white" : "bg-teal-50 text-teal-800")}>
                <Icon aria-hidden="true" className="size-5" />
              </span>
            </dt>
            <dd className="text-2xl font-bold leading-tight tabular-nums [overflow-wrap:anywhere] sm:text-3xl">
              {value === null ? (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">তথ্য পাওয়া যায়নি</span>
                </>
              ) : numberFormat.format(value)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 [@container(min-width:43rem)]:grid-cols-2">
        <OverviewPanel
          id="pending-submissions-title"
          title="পেন্ডিং টাস্ক জমা"
          href="/submissions"
          linkLabel="জমা যাচাই পেজ দেখুন"
        >
          {pendingSubmissions?.length ? (
            <ul className="mt-2 divide-y divide-slate-100">
              {pendingSubmissions.map((submission) => (
                <li key={submission._id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
                  <div className="min-w-0 flex-1 basis-36 [overflow-wrap:anywhere]">
                    <p className="font-semibold leading-snug text-slate-900">{submission.taskTitle}</p>
                    {submission.userId?.fullName && <p className="mt-0.5 text-sm text-slate-600">{submission.userId.fullName}</p>}
                  </div>
                  {submission.reward != null && (
                    <span className="ml-auto min-w-0 max-w-full text-right text-sm font-semibold tabular-nums text-emerald-800 [overflow-wrap:anywhere]">
                      ৳ {numberFormat.format(submission.reward)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {pendingSubmissions ? "যাচাইয়ের অপেক্ষায় কোনো জমা নেই।" : "পেন্ডিং জমার তথ্য পাওয়া যায়নি।"}
            </p>
          )}
        </OverviewPanel>

        <OverviewPanel
          id="withdraw-requests-title"
          title="উইথড্র রিকোয়েস্ট"
          href="/withdraw?status=pending"
          linkLabel="উইথড্র পেজ দেখুন"
        >
          {pendingWorkWithdrawals?.length || pendingWithdrawals?.length ? (
            <ul className="mt-2 divide-y divide-slate-100">
              {pendingWorkWithdrawals?.map((submission) => (
                <li key={submission._id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
                  <div className="min-w-0 flex-1 basis-36 [overflow-wrap:anywhere]">
                    <p className="font-semibold leading-snug text-slate-900">{submission.userId?.fullName || "কাজ থেকে উইথড্র"}</p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      কাজ: {submission.taskTitle}
                      {submission.phoneNumber && <> · {payoutLabels[submission.paymentMethod ?? ""] ?? ""} <bdi dir="ltr">{submission.phoneNumber}</bdi></>}
                    </p>
                  </div>
                  <span className="ml-auto min-w-0 text-right text-sm font-semibold tabular-nums text-emerald-800 [overflow-wrap:anywhere]">
                    {submission.reward ? `৳ ${numberFormat.format(submission.reward)}` : "পরিমাণ অনুমোদনে"}
                  </span>
                </li>
              ))}
              {pendingWithdrawals?.map(({ _id, userId, phoneNumber, amount }) => (
                <li key={_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
                  <div className="min-w-0 flex-1 basis-36 [overflow-wrap:anywhere]">
                    <p className="font-semibold leading-snug text-slate-900">{names?.get(userId) ?? "উইথড্র রিকোয়েস্ট"}</p>
                    <p className="mt-0.5 text-sm text-slate-600"><bdi dir="ltr">{phoneNumber}</bdi></p>
                  </div>
                  <span className="ml-auto min-w-0 text-right text-sm font-semibold tabular-nums text-emerald-800 [overflow-wrap:anywhere]">
                    ৳ {numberFormat.format(amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {withdrawals.ok || pendingWorkWithdrawals ? "পেন্ডিং উইথড্র নেই।" : withdrawals.status === 403
                ? "রিকোয়েস্ট দেখতে withdrawals.manage অনুমতি প্রয়োজন।" : "উইথড্র রিকোয়েস্টের তথ্য পাওয়া যায়নি।"}
            </p>
          )}
        </OverviewPanel>
      </div>
      {pendingPackagePurchases !== null && (
        <Link href="/packages" prefetch={false} className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 focus-visible:outline-teal-700">
          <span>যাচাইয়ের অপেক্ষায় প্যাকেজ পারচেজ</span>
          <span className="inline-flex items-center gap-2 text-emerald-800">
            {numberFormat.format(pendingPackagePurchases)} <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        </Link>
      )}
    </div>
  );
}
