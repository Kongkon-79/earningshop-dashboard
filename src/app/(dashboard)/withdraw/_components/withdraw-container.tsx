import { Banknote, ChevronLeft, ChevronRight, RefreshCw, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import LogoutModal from "@/components/modals/LogoutModal";
import { Button } from "@/components/ui/button";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import { getAdminWithdrawals, getWithdrawerNames, readWithdrawalFilter, withdrawalsPerPage, type Withdrawal, type WithdrawalFilter } from "./withdraw-data";
import WithdrawReview from "./withdraw-review";
import UserWalletDialog from "../../users/_components/user-wallet-dialog";
import SubmissionReview from "../../submissions/_components/submission-review";
import { getSubmissions, type AdminSubmission } from "../../submissions/_components/submission-data";

const payoutLabels: Record<string, string> = { bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট" };

/** Client: কাজ withdraw screenshots wait here with the other pending withdrawals. */
function WorkWithdrawals({ items, isSuperadmin }: { items: AdminSubmission[]; isSuperadmin: boolean }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="work-withdraw-title" className="space-y-2">
      <h2 id="work-withdraw-title" className="text-base font-bold text-slate-900">
        কাজ থেকে উইথড্র · পেন্ডিং ({localeNumber.format(items.length)})
      </h2>
      <p className="text-sm text-slate-600">স্ক্রিনশট দেখে টাকার পরিমাণ দিয়ে অনুমোদন করুন। টাকা সরাসরি ইউজারের নম্বরে পাঠাবেন, সার্ভিস চার্জ নেই।</p>
      <ul className="min-w-0 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-emerald-200 bg-white">
        {items.map((submission) => {
          const date = submission.createdAt ? Date.parse(submission.createdAt) : NaN;
          return (
            <li key={submission.id} className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{submission.taskTitle}</span>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">পেন্ডিং</span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">কাজ · চার্জ নেই</span>
                </div>
                <p className="flex flex-wrap gap-x-1.5 text-sm text-slate-600">
                  <span className="font-medium text-slate-800">{submission.userName ?? submission.userId}</span>
                  {submission.payoutNumber && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{payoutLabels[submission.payoutMethod ?? ""] ?? submission.payoutMethod}</span>
                      <span aria-hidden="true">·</span>
                      <bdi dir="ltr" className="select-all tabular-nums">{submission.payoutNumber}</bdi>
                    </>
                  )}
                </p>
                {Number.isFinite(date) && <time dateTime={submission.createdAt} className="block text-sm text-slate-500">{dateFormat.format(date)}</time>}
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <SubmissionReview submission={submission} isSuperadmin={isSuperadmin} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export type WithdrawSearchParams = { status?: string | string[]; page?: string | string[] };

const filters = ["pending", "paid", "rejected", "all"] as const;
const statusLabels = { pending: "পেন্ডিং", paid: "পেইড", rejected: "রিজেক্টেড", all: "সব" };
const statusColors = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-rose-200 bg-rose-50 text-rose-800",
};
const paymentLabels = { hand_cash: "হ্যান্ড ক্যাশ", bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট", mobile_recharge: "মোবাইল রিচার্জ" };
const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const localeNumber = new Intl.NumberFormat("bn-BD");
const linkClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

function withdrawHref(filter: WithdrawalFilter, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/withdraw?${params}` : "/withdraw";
}

function WithdrawalRow({ withdrawal, requester }: { withdrawal: Withdrawal; requester?: string }) {
  const { _id, amount, serviceChargeRate, serviceCharge, netAmount, paymentMethod, phoneNumber, userId, createdAt, status, paymentReference, note } = withdrawal;
  const date = createdAt ? Date.parse(createdAt) : NaN;

  return (
    <li className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5 sm:py-[1.125rem]">
      <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="min-w-0 text-base font-bold leading-snug tabular-nums text-slate-900">{formatProductPrice(amount)}</h2>
          <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-normal", statusColors[status])}>
            {statusLabels[status]}
          </span>
        </div>
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm leading-snug text-slate-600">
          {requester ? (
            <span className="font-medium text-slate-800">{requester}</span>
          ) : (
            <span>ইউজার আইডি <bdi className="select-all text-slate-700">{userId}</bdi></span>
          )}
          <span aria-hidden="true">·</span>
          <span>{paymentLabels[paymentMethod]}{withdrawal.source === "token" ? " · টোকেন উইথড্র" : withdrawal.source === "work" ? " · কাজ থেকে (চার্জ নেই)" : ""}</span>
          <span aria-hidden="true">·</span>
          <bdi dir="ltr" className="select-all tabular-nums">{phoneNumber}</bdi>
        </p>
        {(serviceCharge != null || netAmount != null) && (
          <p className="flex flex-wrap gap-x-2 text-sm text-slate-600">
            {serviceCharge != null && <span>সার্ভিস চার্জ {formatProductPrice(serviceCharge)}{serviceChargeRate != null && ` (${localeNumber.format(serviceChargeRate)}%)`}</span>}
            {netAmount != null && <span>হাতে পাবেন <strong className="font-semibold text-emerald-800">{formatProductPrice(netAmount)}</strong></span>}
          </p>
        )}
        {Number.isFinite(date) && (
          <time dateTime={createdAt ?? undefined} className="block text-sm text-slate-500">{dateFormat.format(date)}</time>
        )}
        {status === "paid" && paymentReference && (
          <p className="text-sm text-slate-600">পেমেন্ট রেফারেন্স <bdi className="select-all font-semibold text-slate-800">{paymentReference}</bdi></p>
        )}
        {status === "rejected" && note && (
          <p className="whitespace-pre-line text-sm text-rose-800">কারণ {note}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
        {status === "pending" && (
          <WithdrawReview withdrawal={{ _id, amount, phoneNumber }} paymentLabel={paymentLabels[paymentMethod]} requester={requester} />
        )}
        {userId && (
          <UserWalletDialog
            userId={userId}
            fullName={requester ?? userId}
            label="ব্যালেন্স যোগ করুন"
          />
        )}
      </div>
    </li>
  );
}

function WithdrawNotice({ status, retryHref, adminId }: { status?: number; retryHref: string; adminId?: string }) {
  const needsAccess = status === 403;
  const needsLogin = status === 401;
  const Icon = needsAccess || needsLogin ? ShieldAlert : Banknote;
  const message = needsAccess
    ? "উইথড্র রিকোয়েস্ট পরিচালনার অনুমতি প্রয়োজন"
    : needsLogin
      ? "সেশন শেষ হয়েছে। আবার লগইন করুন।"
      : status
        ? "উইথড্র রিকোয়েস্ট লোড করা যায়নি।"
        : "এই তালিকায় কোনো উইথড্র রিকোয়েস্ট নেই।";
  return (
    <div className="flex min-h-48 min-w-0 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-7 text-center">
      <span className={cn("grid size-11 place-items-center rounded-xl", status ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-500")}>
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p role={status ? "alert" : "status"} className="font-semibold text-slate-900">{message}</p>
      {needsAccess && (
        <div className="space-y-1 text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
          {adminId ? (
            <>
              <p>সুপার অ্যাডমিন <strong>অ্যাডমিন অনুমতি</strong> পেজ থেকে <strong>উইথড্র পরিচালনা</strong> (<bdi>withdrawals.manage</bdi>) অনুমতি দিতে পারবেন।</p>
              <p>অ্যাডমিন আইডি <bdi dir="ltr" className="select-all font-semibold text-slate-800">{adminId}</bdi></p>
            </>
          ) : <p>সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।</p>}
        </div>
      )}
      {status && (
        <div className="flex flex-wrap justify-center gap-2">
          {(needsLogin || needsAccess) && (
            <LogoutModal callbackUrl="/login">
              <Button type="button" variant="outline" className={linkClass}>{needsLogin ? "আবার লগইন করুন" : "অ্যাকাউন্ট বদলান"}</Button>
            </LogoutModal>
          )}
          {!needsLogin && <a href={retryHref} className={linkClass}><RefreshCw aria-hidden="true" className="size-4" /> আবার চেষ্টা করুন</a>}
        </div>
      )}
    </div>
  );
}

export default async function WithdrawContainer({ searchParams }: { searchParams?: WithdrawSearchParams }) {
  const { accessToken, id, role } = await getDashboardUser();
  const filter = readWithdrawalFilter(searchParams?.status);
  const pageParam = searchParams?.page;
  const requestedPage = typeof pageParam === "string" && /^[1-9]\d*$/.test(pageParam) ? Number(pageParam) : 1;
  const page = Number.isSafeInteger(requestedPage * withdrawalsPerPage) ? requestedPage : 1;
  const result = await getAdminWithdrawals(accessToken, page, filter);
  const lastPage = result.ok ? Math.max(1, Math.ceil(result.meta.total / result.meta.limit)) : 1;
  if (result.ok && page > lastPage) redirect(withdrawHref(filter, lastPage));
  const names = result.ok ? await getWithdrawerNames(accessToken, result.data) : undefined;
  const showWork = filter === "pending" || filter === "all";
  const work = showWork ? await getSubmissions(accessToken, "pending", 1, "work") : null;

  return (
    <section aria-label="উইথড্র রিকোয়েস্ট পরিচালনা" className="mx-auto w-full max-w-[69rem] space-y-4 pt-[var(--dashboard-gutter)] sm:space-y-5">
      <nav aria-label="উইথড্র স্ট্যাটাস" className="flex flex-wrap gap-2">
        {filters.map((status) => (
          <Link
            key={status}
            href={withdrawHref(status)}
            prefetch={false}
            scroll={false}
            aria-current={status === filter ? "page" : undefined}
            className={cn(linkClass, "rounded-full", status === filter && "border-slate-900 bg-slate-900 text-white hover:border-slate-800 hover:bg-slate-800")}
          >
            {statusLabels[status]}
          </Link>
        ))}
      </nav>

      {work?.ok && <WorkWithdrawals items={work.items} isSuperadmin={role === "superadmin"} />}

      {result.ok && result.data.length ? (
        <ul className="min-w-0 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {result.data.map((withdrawal) => (
            <WithdrawalRow key={withdrawal._id} withdrawal={withdrawal} requester={names?.get(withdrawal.userId)} />
          ))}
        </ul>
      ) : (
        <WithdrawNotice status={result.ok ? undefined : result.status} retryHref={withdrawHref(filter, page)} adminId={role === "admin" ? id : undefined} />
      )}

      {lastPage > 1 && (
        <nav aria-label="উইথড্র রিকোয়েস্টের পৃষ্ঠা" className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>পৃষ্ঠা {localeNumber.format(page)} / {localeNumber.format(lastPage)}</span>
          <div className="flex flex-wrap gap-2">
            {page > 1 && (
              <Link href={withdrawHref(filter, page - 1)} prefetch={false} className={linkClass}>
                <ChevronLeft aria-hidden="true" className="size-4" /> আগের পৃষ্ঠা
              </Link>
            )}
            {page < lastPage && (
              <Link href={withdrawHref(filter, page + 1)} prefetch={false} className={linkClass}>
                পরের পৃষ্ঠা <ChevronRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </div>
        </nav>
      )}
    </section>
  );
}
