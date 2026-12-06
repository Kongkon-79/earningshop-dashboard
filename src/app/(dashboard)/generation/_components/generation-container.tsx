import { GitBranch, Link2, UsersRound } from "lucide-react";
import Link from "next/link";
import {
  generationNumbers, getGenerationLevel, getGenerationSummary, getGenerationTree, type GenerationNumber,
} from "@/lib/backend-generations";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { generationHref, referralHref } from "../../_components/dashboard-links";
import DashboardListState from "../../_components/dashboard-list-state";
import GenerationMembers from "../../_components/generation-members";
import GenerationTree from "./generation-tree";

const levelLabels: Record<GenerationNumber, string> = {
  1: "১ম জেনারেশন",
  2: "২য় জেনারেশন",
  3: "৩য় জেনারেশন",
  4: "৪র্থ জেনারেশন",
  5: "৫ম জেনারেশন",
};
const numberFormat = new Intl.NumberFormat("bn-BD");

export default async function GenerationContainer({ level }: { level?: GenerationNumber }) {
  const { accessToken } = await getDashboardUser();
  const [tree, summary, selected] = await Promise.all([
    level === undefined ? getGenerationTree(accessToken) : null,
    level === undefined ? null : getGenerationSummary(accessToken),
    level === undefined ? null : getGenerationLevel(accessToken, level),
  ]);
  const counts = new Map(tree?.map(({ level, members }) => [level, members.length] as const)
    ?? summary?.levels.map(({ level, totalMembers }) => [level, totalMembers] as const));
  const totalMembers = tree?.reduce((total, { members }) => total + members.length, 0) ?? summary?.totalMembers;
  if (selected) counts.set(selected.level, selected.members.length);

  const visibleLevels = selected ? [selected] : tree;
  const hasMembers = visibleLevels?.some(({ members }) => members.length > 0);
  const filters = [
    { label: "পুরো ট্রি", level: undefined },
    ...generationNumbers.map((number) => ({ label: levelLabels[number], level: number })),
  ];
  const emptyMessage = level === undefined
    ? "এখনও আপনার রেফারেল ট্রিতে কোনো সদস্য নেই।"
    : "এই জেনারেশনে কোনো সদস্য নেই।";

  return (
    <div className="space-y-4 pt-[var(--dashboard-gutter)] sm:space-y-5">
      <section aria-label="জেনারেশন সারাংশ" className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-teal-800">
            <GitBranch aria-hidden="true" className="size-5" />
          </span>
          <dl className="min-w-0">
            <dt className="text-sm font-medium text-teal-900">পাঁচ জেনারেশনে মোট সদস্য</dt>
            <dd className="text-2xl font-bold tabular-nums text-teal-950">
              {totalMembers === undefined ? <><span aria-hidden="true">—</span><span className="sr-only">সংখ্যা পাওয়া যায়নি</span></> : numberFormat.format(totalMembers)}
            </dd>
          </dl>
        </div>
        <Link href={referralHref} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-200 bg-white px-3 text-sm font-semibold text-teal-900 hover:bg-teal-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
          <Link2 aria-hidden="true" className="size-4 shrink-0" /> রেফারেল লিংক
        </Link>
      </section>

      <nav aria-label="জেনারেশন বেছে নিন" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        {filters.map(({ label, level: filter }) => {
          const active = filter === level;
          const count = filter === undefined ? undefined : counts.get(filter);
          return (
            <Link
              key={label}
              href={filter === undefined ? generationHref : `${generationHref}?level=${filter}`}
              aria-current={active ? "page" : undefined}
              prefetch={false}
              className={cn(
                "flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700",
                active ? "border-teal-900 bg-teal-900 text-white" : "border-slate-200 bg-white text-slate-800 hover:border-teal-300 hover:bg-teal-50",
              )}
            >
              <span>{label}</span>
              {filter !== undefined && (
                <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums", active ? "bg-white/15" : "bg-teal-50 text-teal-900")}>
                  {count === undefined ? <><span aria-hidden="true">—</span><span className="sr-only">সংখ্যা পাওয়া যায়নি</span></> : <>{numberFormat.format(count)}<span className="sr-only"> জন</span></>}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <section aria-labelledby="generation-members-title" className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 id="generation-members-title" className="text-lg font-bold text-slate-900">
          {level === undefined ? "রেফারেল ট্রি" : `${levelLabels[level]}ের সদস্য`}
        </h2>
        {hasMembers && visibleLevels ? (
          selected ? <GenerationMembers members={selected.members} /> : <GenerationTree levels={visibleLevels} />
        ) : (
          <DashboardListState
            icon={<UsersRound className="size-5" />}
            message={visibleLevels ? emptyMessage : "জেনারেশনের সদস্য লোড করা যায়নি।"}
            retry={!visibleLevels}
          />
        )}
      </section>
    </div>
  );
}
