import { ArrowLeft, ArrowRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { formatWorkReward } from "../../works/_components/work-format";
import SubmissionReview, { ReloadSubmissions } from "./submission-review";
import UserWalletDialog from "../../users/_components/user-wallet-dialog";
import {
  getSubmissions,
  submissionsPerPage,
  type SubmissionFilter,
  type SubmissionKindFilter,
  type SubmissionStatus,
} from "./submission-data";

const statusText = {
  pending: { label: "যাচাইয়ের অপেক্ষায়", color: "bg-amber-50 text-amber-900" },
  approved: { label: "অনুমোদিত", color: "bg-emerald-50 text-emerald-900" },
  rejected: { label: "প্রত্যাখ্যাত", color: "bg-red-50 text-red-800" },
} satisfies Record<SubmissionStatus, { label: string; color: string }>;

const tabs = [
  ["pending", "অপেক্ষমাণ"],
  ["approved", "অনুমোদিত"],
  ["rejected", "প্রত্যাখ্যাত"],
  ["all", "সব জমা"],
] as const;

const kindTabs = [
  ["all", "সব ধরন"],
  ["work", "পার্মানেন্ট কাজ (উইথড্র)"],
  ["task", "টাস্ক"],
] as const;

const dates = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const numbers = new Intl.NumberFormat("bn-BD");
const linkClass = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700";

function listHref(filter: SubmissionFilter, kind: SubmissionKindFilter = "all", page = 1) {
  const query = new URLSearchParams();
  if (filter !== "pending") query.set("status", filter);
  if (kind !== "all") query.set("kind", kind);
  if (page > 1) query.set("page", String(page));
  return "/submissions" + (query.size ? "?" + query.toString() : "");
}

function formatDate(value?: string) {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? dates.format(time) : null;
}

export default async function SubmissionsContainer({
  filter,
  kind = "all",
  page,
}: {
  filter: SubmissionFilter;
  kind?: SubmissionKindFilter;
  page: number;
}) {
  const { accessToken, role } = await getDashboardUser();
  const isSuperadmin = role === "superadmin";
  const result = await getSubmissions(accessToken, filter, page, kind);
  const totalPages = result.ok ? Math.max(1, Math.ceil(result.total / submissionsPerPage)) : 1;
  if (result.ok && page > totalPages) redirect(listHref(filter, kind, totalPages));

  return (
    <section aria-label="কাজের জমা যাচাই" className="space-y-4 pt-[var(--dashboard-gutter)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="জমার স্ট্যাটাস" className="flex flex-wrap gap-2">
          {tabs.map(([status, label]) => (
            <Link key={status} href={listHref(status, kind)} prefetch={false} aria-current={status === filter ? "page" : undefined} className={cn(
              linkClass,
              status === filter && "border-teal-900 bg-teal-900 text-white hover:bg-teal-800",
            )}>
              {label}
            </Link>
          ))}
        </nav>

        <nav aria-label="কাজের ধরন" className="flex flex-wrap gap-2">
          {kindTabs.map(([itemKind, label]) => (
            <Link key={itemKind} href={listHref(filter, itemKind)} prefetch={false} aria-current={itemKind === kind ? "page" : undefined} className={cn(
              linkClass,
              itemKind === kind && "border-emerald-800 bg-emerald-800 text-white hover:bg-emerald-900",
            )}>
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {result.ok && result.items.length > 0 ? (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {result.items.map((submission) => {
            const status = statusText[submission.status];
            const created = formatDate(submission.createdAt);
            const reviewed = formatDate(submission.reviewedAt);
            const isPermanentWork = submission.kind === "work";
            return (
              <li key={submission.id} className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1 basis-60 space-y-1 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900">{submission.taskTitle}</h2>
                    <span className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-semibold",
                      isPermanentWork ? "bg-teal-50 text-teal-900" : "bg-slate-100 text-slate-700",
                    )}>
                      {isPermanentWork ? "পার্মানেন্ট কাজ" : "টাস্ক"}
                    </span>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", status.color)}>{status.label}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
                    <span>{submission.userName ?? "ইউজারের নাম পাওয়া যায়নি"}</span>
                    {created && <time dateTime={submission.createdAt}>জমা {created}</time>}
                    {isPermanentWork ? (
                      <>
                        {submission.claimedAmount !== undefined && (
                          <span className="font-semibold text-amber-800">দাবি: {formatWorkReward(submission.claimedAmount)}</span>
                        )}
                        {submission.status === "approved" && (submission.approvedAmount ?? submission.reward) !== undefined && (
                          <span className="font-semibold text-emerald-800">
                            অনুমোদিত: {formatWorkReward(submission.approvedAmount ?? submission.reward ?? 0)}
                          </span>
                        )}
                      </>
                    ) : (
                      submission.reward !== undefined && <span className="font-semibold text-teal-800">{formatWorkReward(submission.reward)}</span>
                    )}
                  </div>
                  {reviewed && <p className="text-xs text-slate-600">যাচাই <time dateTime={submission.reviewedAt}>{reviewed}</time></p>}
                  {submission.note && <p className="whitespace-pre-line text-sm text-slate-700">{submission.note}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SubmissionReview submission={submission} isSuperadmin={isSuperadmin} />
                  {submission.userId && (
                    <UserWalletDialog
                      userId={submission.userId}
                      fullName={submission.userName ?? submission.userId}
                      label="ব্যালেন্স যোগ করুন"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
          <ClipboardCheck aria-hidden="true" className="size-7 text-slate-500" />
          <p role={result.ok ? "status" : "alert"} className="text-sm font-semibold text-slate-700">
            {result.ok
              ? "এই স্ট্যাটাসে কোনো জমা পাওয়া যায়নি।"
              : result.status === 403
                ? "জমার তালিকা দেখার অনুমতি পাওয়া যায়নি।"
                : result.status === 401
                  ? "সেশন শেষ হয়েছে। আবার লগইন করুন।"
                  : "জমার তালিকা লোড করা যায়নি।"}
          </p>
          {!result.ok && result.status !== 403 && result.status !== 401 && <ReloadSubmissions />}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="জমার তালিকার পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 && <Link href={listHref(filter, kind, page - 1)} prefetch={false} className={linkClass}><ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ</Link>}
          <span aria-current="page" className="text-sm text-slate-600">পেজ {numbers.format(page)} / {numbers.format(totalPages)}</span>
          {page < totalPages && <Link href={listHref(filter, kind, page + 1)} prefetch={false} className={linkClass}>পরের পেজ <ArrowRight aria-hidden="true" className="size-4" /></Link>}
        </nav>
      )}
    </section>
  );
}
