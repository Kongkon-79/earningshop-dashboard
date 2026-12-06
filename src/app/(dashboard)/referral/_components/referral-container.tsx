import { ArrowRight, UsersRound } from "lucide-react";
import Link from "next/link";
import { getGenerationLevel } from "@/lib/backend-generations";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { generationHref } from "../../_components/dashboard-links";
import DashboardListState from "../../_components/dashboard-list-state";
import DashboardReferralCard from "../../_components/dashboard-referral-card";
import GenerationMembers from "../../_components/generation-members";

export default async function ReferralContainer() {
  const user = await getDashboardUser();
  const directReferrals = await getGenerationLevel(user.accessToken, 1);

  return (
    <div className="grid gap-[var(--dashboard-gutter)] pt-[var(--dashboard-gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="grid min-w-0 content-start gap-3 sm:gap-4">
        <DashboardReferralCard referralCode={user.referralCode} />
      </div>

      <section aria-labelledby="direct-referrals-title" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="direct-referrals-title" className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
            সরাসরি রেফারেল
          </h2>
          <span className="inline-flex min-h-8 shrink-0 items-center justify-center rounded-full bg-teal-50 px-2.5 text-sm font-bold tabular-nums text-teal-900">
            {directReferrals ? (
              <>{directReferrals.members.length.toLocaleString("bn-BD")}<span className="sr-only"> জন</span></>
            ) : (
              <><span aria-hidden="true">—</span><span className="sr-only">রেফারেলের সংখ্যা পাওয়া যায়নি</span></>
            )}
          </span>
        </div>

        {directReferrals?.members.length ? (
          <GenerationMembers members={directReferrals.members} />
        ) : (
          <DashboardListState
            icon={<UsersRound className="size-5" />}
            message={directReferrals ? "এখনও কেউ আপনার রেফারেল লিংকে যোগ দেননি।" : "সরাসরি রেফারেল লোড করা যায়নি।"}
            retry={!directReferrals}
          />
        )}

        <Link href={generationHref} className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg text-sm font-semibold text-teal-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
          জেনারেশন ট্রি দেখুন <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>
    </div>
  );
}
