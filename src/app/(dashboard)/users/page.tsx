import { ArrowLeft, ArrowRight, Ban, Search, UnlockKeyhole, UsersRound, Wallet, X } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { getAdminUsers, usersPerPage } from "./_components/admin-users";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold";
const pageLinkClass = `${actionClass} border-slate-200 bg-white text-teal-800 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700`;

function usersHref(query: string, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/users?${params}` : "/users";
}

export default async function UsersPage({ searchParams }: {
  searchParams?: { q?: string | string[]; page?: string | string[] };
}) {
  const query = typeof searchParams?.q === "string" ? searchParams.q.trim().slice(0, 100) : "";
  const value = searchParams?.page;
  const page = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.max(1, Number(value)) : 1;
  const { accessToken } = await getDashboardUser();
  const result = await getAdminUsers(accessToken, query, page);
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / usersPerPage));
  if (result && page > totalPages) redirect(usersHref(query, totalPages));

  return (
    <div className="space-y-4 pt-[var(--dashboard-gutter)] [container-type:inline-size] sm:space-y-5">
      <form
        action="/users"
        role="search"
        aria-label="ইউজার খুঁজুন"
        className="flex min-h-12 w-full max-w-lg items-center rounded-2xl border border-slate-200 bg-white/75 pr-2 shadow-sm focus-within:ring-2 focus-within:ring-teal-700"
      >
        <button type="submit" aria-label="সার্চ করুন" className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
          <Search aria-hidden="true" className="size-5" />
        </button>
        <input
          key={query}
          type="search"
          name="q"
          aria-label="নাম, ইমেইল বা রেফারেল কোড"
          placeholder="নাম, ইমেইল বা রেফারেল কোড"
          defaultValue={query}
          maxLength={100}
          className="min-h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <Link href="/users" aria-label="সার্চ মুছুন" className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
            <X aria-hidden="true" className="size-4" />
          </Link>
        )}
      </form>

      {result?.users.length ? (
        <>
          <ul aria-label="ইউজারদের তালিকা" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {result.users.map((user) => {
              const isLocked = user.status === "suspended";
              const status = user.status === "active" ? "সক্রিয়" : isLocked ? "স্থগিত" : "অজানা";
              const timestamp = user.createdAt ? Date.parse(user.createdAt) : NaN;
              const LockIcon = isLocked ? UnlockKeyhole : Ban;
              return (
                <li key={user._id} className="flex min-w-0 flex-col gap-3 p-4 sm:px-5 sm:py-5 [@container(min-width:43rem)]:flex-row [@container(min-width:43rem)]:items-center [@container(min-width:43rem)]:justify-between">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-100 text-base font-bold text-slate-700 sm:size-12">
                      {Array.from(user.fullName)[0]?.toLocaleUpperCase()}
                    </span>
                    <div className="min-w-0 space-y-0.5 [overflow-wrap:anywhere]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="min-w-0 text-base font-bold leading-snug text-slate-900">{user.fullName}</p>
                        <span className={cn(
                          "rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-relaxed",
                          user.status === "active" ? "border-emerald-200 bg-emerald-50 text-emerald-800" :
                            isLocked ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-700",
                        )}>
                          {status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600"><bdi>{user.email}</bdi></p>
                      <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-slate-600 sm:text-sm">
                        {user.referralCode && <p>কোড <bdi className="font-semibold">{user.referralCode}</bdi></p>}
                        {Number.isFinite(timestamp) && <time dateTime={user.createdAt ?? undefined}>{dateFormat.format(timestamp)}</time>}
                      </div>
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2 [@container(min-width:43rem)]:justify-end">
                    <span className="min-w-0 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-bold tabular-nums text-slate-700 [overflow-wrap:anywhere]">
                      {user.balance == null ? <><span aria-hidden="true">—</span><span className="sr-only">ব্যালেন্সের তথ্য পাওয়া যায়নি</span></> : `৳ ${amountFormat.format(user.balance)}`}
                    </span>
                    <button type="button" disabled aria-describedby="user-actions-help" className={`${actionClass} cursor-not-allowed border-slate-200 bg-white text-slate-600`}>
                      <Wallet aria-hidden="true" className="size-4" /> ব্যালেন্স
                    </button>
                    <button type="button" disabled aria-describedby="user-actions-help" className={`${actionClass} cursor-not-allowed border-red-200 bg-white text-red-700`}>
                      <LockIcon aria-hidden="true" className="size-4" /> {isLocked ? "আনলক" : "লক"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p id="user-actions-help" className="text-sm leading-relaxed text-slate-600">ব্যালেন্স অ্যাডজাস্ট ও লক/আনলক এখান থেকে এখনো চালু হয়নি।</p>
        </>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
          <UsersRound aria-hidden="true" className="size-7 text-slate-500" />
          <p className="text-sm font-semibold text-slate-700">
            {result ? query ? "এই সার্চে কোনো ইউজার পাওয়া যায়নি।" : "এখনো কোনো ইউজার নেই।" : "ইউজার তালিকা লোড করা যায়নি।"}
          </p>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="ইউজার তালিকার পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 && (
            <Link href={usersHref(query, page - 1)} prefetch={false} className={pageLinkClass}>
              <ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ
            </Link>
          )}
          <span className="text-sm text-slate-600">পেজ {amountFormat.format(page)} / {amountFormat.format(totalPages)}</span>
          {page < totalPages && (
            <Link href={usersHref(query, page + 1)} prefetch={false} className={pageLinkClass}>
              পরের পেজ <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
