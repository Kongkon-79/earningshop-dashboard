import { ArrowLeft, ArrowRight, Search, UsersRound, Wallet, X } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import ConfirmDelete from "../_components/confirm-delete";
import { getAdminUsers, usersPerPage } from "./_components/admin-users";
import CreateUserButton from "./_components/create-user-button";
import { deleteUserAccount } from "./_components/user-account-actions";
import UserStatusButton from "./_components/user-status-button";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const pageLinkClass = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700";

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
  const admin = await getDashboardUser();
  const canList = admin.role === "admin";
  const result = canList ? await getAdminUsers(admin.accessToken, query, page) : null;
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / usersPerPage));
  if (result && page > totalPages) redirect(usersHref(query, totalPages));

  const referralCodes = new Map(result?.users.map((user) => [user._id, user.referralCode]));
  const emptyMessage = !canList ? "ইউজার তালিকা দেখতে অ্যাডমিন অ্যাকাউন্টে লগইন করুন।"
    : !result ? "ইউজার তালিকা লোড করা যায়নি।"
      : query ? "এই সার্চে কোনো ইউজার পাওয়া যায়নি।" : "এখনো কোনো ইউজার নেই।";

  return (
    <div className="mx-auto max-w-[86rem] space-y-4 pt-[var(--dashboard-gutter)] [container-type:inline-size]">
      {canList && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form
            action="/users"
            role="search"
            aria-label="ইউজার খুঁজুন"
            className="flex min-h-11 w-full max-w-[27rem] items-center rounded-xl border border-slate-200 bg-[#faf9f5] pr-2 shadow-sm focus-within:ring-2 focus-within:ring-teal-700 sm:min-h-12"
          >
            <button type="submit" aria-label="সার্চ করুন" className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
              <Search aria-hidden="true" className="size-4" />
            </button>
            <input
              key={query}
              type="search"
              name="q"
              aria-label="নাম বা ইমেইল দিয়ে খুঁজুন"
              placeholder="নাম বা ইমেইল দিয়ে খুঁজুন"
              defaultValue={query}
              maxLength={100}
              className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none sm:min-h-12 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <Link href="/users" aria-label="সার্চ মুছুন" className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
                <X aria-hidden="true" className="size-4" />
              </Link>
            )}
          </form>
          <CreateUserButton />
        </div>
      )}

      {result?.users.length ? (
        <>
          <ul aria-label="ইউজারদের তালিকা" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {result.users.map((user) => {
              const isActive = user.status === "active";
              const isLocked = user.status === "suspended";
              const status = isActive ? "সক্রিয়" : isLocked ? "স্থগিত" : "অজানা";
              const referrerCode = user.referredBy ? referralCodes.get(user.referredBy) : undefined;
              const timestamp = user.createdAt ? Date.parse(user.createdAt) : NaN;
              return (
                <li key={user._id} className="flex min-w-0 flex-col gap-3 px-3.5 py-3.5 sm:px-4 sm:py-4 [@container(min-width:38rem)]:min-h-24 [@container(min-width:38rem)]:flex-row [@container(min-width:38rem)]:items-center [@container(min-width:38rem)]:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 sm:size-11">
                      {Array.from(user.fullName)[0]?.toLocaleUpperCase()}
                    </span>
                    <div className="min-w-0 space-y-0.5 [overflow-wrap:anywhere]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="min-w-0 text-sm font-bold leading-snug text-slate-900">{user.fullName}</p>
                        <span className={cn(
                          "rounded-full border px-2 py-0.5 text-xs font-semibold leading-snug",
                          isActive ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : isLocked ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-700",
                        )}>
                          {status}
                        </span>
                      </div>
                      <p className="text-sm leading-snug text-slate-600"><bdi>{user.email}</bdi></p>
                      <div className="flex flex-wrap items-baseline gap-x-2 text-xs leading-snug text-slate-500">
                        {user.referralCode && <span>কোড <bdi className="font-semibold">{user.referralCode}</bdi></span>}
                        {referrerCode && <span>দ্বারা <bdi className="font-semibold">{referrerCode}</bdi></span>}
                        {Number.isFinite(timestamp) && <time dateTime={user.createdAt ?? undefined}>{dateFormat.format(timestamp)}</time>}
                      </div>
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2 [@container(min-width:38rem)]:shrink-0 [@container(min-width:38rem)]:justify-end">
                    <span className="max-w-36 rounded-full bg-slate-50 px-3 py-1.5 text-sm font-bold tabular-nums text-slate-700 [overflow-wrap:anywhere]">
                      {user.balance == null ? <><span aria-hidden="true">—</span><span className="sr-only">ব্যালেন্সের তথ্য পাওয়া যায়নি</span></> : `৳ ${amountFormat.format(user.balance)}`}
                    </span>
                    <button type="button" disabled aria-describedby="user-balance-help" className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 shadow-sm sm:min-h-10">
                      <Wallet aria-hidden="true" className="size-4" /> ব্যালেন্স
                    </button>
                    <UserStatusButton
                      id={user._id}
                      email={user.email}
                      fullName={user.fullName}
                      locked={isLocked}
                      canManage={user.role === "user" && (isActive || isLocked)}
                    />
                    {user.role === "user" && user._id !== admin.id && (
                      <ConfirmDelete
                        title="ইউজার অ্যাকাউন্ট মুছে ফেলবেন?"
                        description={user.fullName + " (" + user.email + ") এর অ্যাকাউন্ট স্থায়ীভাবে মুছে যাবে।"}
                        triggerLabel={user.fullName + " এর অ্যাকাউন্ট মুছুন"}
                        successMessage="ইউজার অ্যাকাউন্ট মুছে ফেলা হয়েছে।"
                        deleteAction={deleteUserAccount.bind(null, user._id)}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p id="user-balance-help" className="text-xs leading-relaxed text-slate-600">ব্যালেন্স অ্যাডজাস্ট করতে অ্যাডমিন ব্যালেন্স API প্রয়োজন।</p>
        </>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
          <UsersRound aria-hidden="true" className="size-7 text-slate-500" />
          <p className="text-sm font-semibold text-slate-700">{emptyMessage}</p>
          {canList && !result && <a href={usersHref(query, page)} className={pageLinkClass}>আবার চেষ্টা করুন</a>}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="ইউজার তালিকার পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 && (
            <Link href={usersHref(query, page - 1)} prefetch={false} className={pageLinkClass}>
              <ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ
            </Link>
          )}
          <span aria-current="page" className="text-sm text-slate-600">{amountFormat.format(page)} / {amountFormat.format(totalPages)}</span>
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
