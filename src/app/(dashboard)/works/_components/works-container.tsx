import { ArrowLeft, ArrowRight, ClipboardList } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { getManagedWorks, workKindMeta, worksPerPage, type WorkKind } from "./work-data";
import { RetryWorks, WorkArchive, WorkEditor } from "./work-form";
import { formatWorkDate, formatWorkReward } from "./work-format";

const countFormatter = new Intl.NumberFormat("bn-BD");
const formatCount = (value: number) => countFormatter.format(value);

const pageNumber = new Intl.NumberFormat("bn-BD");
const pageLinkClass = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

export default async function WorksContainer({ tasksPage = 1, kind = "task" }: { tasksPage?: number; kind?: WorkKind }) {
  const { noun, path } = workKindMeta[kind];
  const worksHref = (page: number) => (page > 1 ? `${path}?tasksPage=${page}` : path);
  const { accessToken } = await getDashboardUser();
  const result = await getManagedWorks(accessToken, tasksPage, kind);

  if (result.kind === "denied") {
    return <p role="alert" className="mt-[var(--dashboard-gutter)] rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-900">কাজ ব্যবস্থাপনার অনুমতি পাওয়া যায়নি।</p>;
  }

  const items = result.kind === "ready" ? result.items : [];
  const pageCount = Math.max(1, Math.ceil((result.kind === "ready" ? result.total : 0) / worksPerPage));
  if (result.kind === "ready" && tasksPage > pageCount) redirect(worksHref(pageCount));

  return (
    <section aria-label="কাজ ব্যবস্থাপনা" className="space-y-4 pt-[var(--dashboard-gutter)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {kind === "work"
            ? "বাইরের কাজ এখানে যোগ করে রাখুন। এগুলোর শেষ তারিখ নেই, সবসময় সদস্যদের কাছে থাকবে এবং তারা উইথড্র স্ক্রিনশট জমা দিতে পারবে।"
            : "আপনার নিজের দেওয়া টাস্ক। প্রতিটির শেষ তারিখ থাকবে, তারিখ পার হলে সদস্যরা আর দেখবে না।"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {kind === "work" && (
            <Link href="/submissions?kind=work" className={pageLinkClass}>
              উইথড্র জমা যাচাই <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
          <WorkEditor kind={kind} />
        </div>
      </div>

      {items.length > 0 ? (
        <ul aria-label="কাজের তালিকা" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {items.map((work) => {
            const active = work.status === "active";
            const status = active ? "সক্রিয়" : work.status === "inactive" ? "নিষ্ক্রিয়" : work.status;
            const date = formatWorkDate(work.createdAt);

            return (
              <li key={work.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
                <div className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h2 className="min-w-0 font-bold leading-snug text-slate-900">{work.title}</h2>
                    <span className={cn(
                      "max-w-full rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                      active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-600",
                    )}>
                      {status}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-relaxed text-slate-600">
                    {kind === "task" ? (
                      <>
                        <span>{formatWorkReward(work.reward)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={cn("whitespace-nowrap", work.quantity > 0 && work.usedSlots >= work.quantity && "font-semibold text-rose-700")}>
                          {work.quantity > 0
                            ? `জমা ${formatCount(work.usedSlots)} / ${formatCount(work.quantity)}${work.usedSlots >= work.quantity ? " (পূর্ণ)" : ""}`
                            : `জমা ${formatCount(work.usedSlots)} · সীমাহীন`}
                        </span>
                      </>
                    ) : (
                      // Permanent কাজ has no reward or limit: just how many withdraw proofs came in.
                      <span className="whitespace-nowrap">জমা {formatCount(work.usedSlots)}</span>
                    )}
                    {kind === "task" && formatWorkDate(work.deadlineAt) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">শেষ: {formatWorkDate(work.deadlineAt)}</span>
                      </>
                    )}
                    {date && (
                      <>
                        <span aria-hidden="true">·</span>
                        <time dateTime={work.createdAt} lang="en" className="whitespace-nowrap">{date}</time>
                      </>
                    )}
                  </p>
                </div>
                <div className="ml-auto flex shrink-0 gap-2">
                  <WorkEditor work={work} kind={kind} />
                  <WorkArchive work={work} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
          <ClipboardList aria-hidden="true" className="size-7 text-slate-500" />
          <p className="text-sm font-semibold text-slate-700">
            {result.kind === "ready" ? `এখনো কোনো ${noun} যোগ করা হয়নি।` : `${noun}ের তালিকা লোড করা যায়নি।`}
          </p>
          {result.kind === "error" && <RetryWorks />}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="কাজের তালিকার পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {tasksPage > 1 && (
            <Link href={worksHref(tasksPage - 1)} className={pageLinkClass} prefetch={false}>
              <ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ
            </Link>
          )}
          <span aria-current="page" className="text-sm text-slate-600">পেজ {pageNumber.format(tasksPage)} / {pageNumber.format(pageCount)}</span>
          {tasksPage < pageCount && (
            <Link href={worksHref(tasksPage + 1)} className={pageLinkClass} prefetch={false}>
              পরের পেজ <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
