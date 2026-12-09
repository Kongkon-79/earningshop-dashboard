import { ArrowLeft, ArrowRight, RefreshCw, ReceiptText, ShieldAlert } from "lucide-react";
import Link from "next/link";
import LogoutModal from "@/components/modals/LogoutModal";
import { Button } from "@/components/ui/button";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { getAdminTransactions, transactionType, transactionsPerPage, type TransactionFilter, type WalletTransaction } from "./transaction-data";

type SearchParams = { type?: string | string[]; userId?: string | string[]; page?: string | string[] };
const objectId = /^[a-f0-9]{24}$/i;
const money = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const count = new Intl.NumberFormat("bn-BD");
const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const typeLabels = {
  all: "সব লেনদেন",
  task_reward: "টাস্ক/কাজের রিওয়ার্ড",
  generation_commission: "জেনারেশন কমিশন",
  referral_income: "রেফার বোনাস",
  subadmin_income: "সাব-অ্যাডমিন বোনাস",
  reselling_income: "রিসেলিং ইনকাম",
  other_work_income: "অন্যান্য কাজের ইনকাম",
  purchase_reward: "শপিং টোকেন (কেনাকাটার রিওয়ার্ড)",
  order_payment: "অর্ডারে টোকেন ব্যবহার",
  order_refund: "অর্ডার বাতিলে টোকেন ফেরত",
  withdrawal: "উইথড্র",
  adjustment: "ব্যালেন্স সমন্বয় (অ্যাডমিন)",
} satisfies Record<TransactionFilter, string>;

function transactionHref(type: TransactionFilter, userId: string, page: number) {
  const query = new URLSearchParams();
  if (type !== "all") query.set("type", type);
  if (userId) query.set("userId", userId);
  if (page > 1) query.set("page", String(page));
  return query.size ? "/transactions?" + query.toString() : "/transactions";
}

function signedAmount(item: WalletTransaction) {
  return item.type === "withdrawal" || item.type === "order_payment" || (item.type === "adjustment" && item.adjustmentType === "debit")
    ? -item.amount : item.amount;
}

function TransactionRow({ item }: { item: WalletTransaction }) {
  const amount = signedAmount(item);
  const timestamp = item.createdAt ? Date.parse(item.createdAt) : NaN;
  const label = item.type === "adjustment" && item.adjustmentType
    ? item.adjustmentType === "credit" ? "ব্যালেন্সে যোগ" : "ব্যালেন্স থেকে বিয়োগ"
    : typeLabels[item.type];
  const status = item.status === "pending" ? "পেন্ডিং" : item.status === "paid" ? "পেইড" : item.status === "rejected" ? "প্রত্যাখ্যাত" : "";

  return (
    <li className="flex min-w-0 flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5">
      <div className="min-w-0 space-y-1.5 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-semibold text-slate-900">{label}</p>
          {item.type === "generation_commission" && item.level != null && (
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-900">লেভেল {count.format(item.level)}</span>
          )}
          {status && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">{status}</span>}
        </div>
        <p className="flex flex-wrap gap-x-2 text-sm text-slate-600">
          <span>{item.user?.fullName || "নাম পাওয়া যায়নি"}</span>
          {item.user?.email && <bdi>{item.user.email}</bdi>}
          {!item.user?.fullName && !item.user?.email && <span>ইউজার আইডি <bdi dir="ltr">{item.userId}</bdi></span>}
          {Number.isFinite(timestamp) && <time dateTime={item.createdAt ?? undefined}>{dateFormat.format(timestamp)}</time>}
        </p>
        {item.type === "withdrawal" && item.source === "token" && <p className="text-xs font-semibold text-indigo-800">টোকেন উইথড্র</p>}
        {item.type === "withdrawal" && (item.serviceCharge != null || item.netAmount != null) && (
          <p className="text-xs text-slate-600">
            সার্ভিস চার্জ {item.serviceCharge == null ? "—" : "৳" + money.format(item.serviceCharge)}
            {item.netAmount != null && <> · হাতে পেয়েছেন ৳{money.format(item.netAmount)}</>}
          </p>
        )}
        {item.note && <p className="whitespace-pre-line text-sm text-slate-600">নোট: {item.note}</p>}
      </div>
      <p className={cn("shrink-0 text-base font-bold tabular-nums", amount < 0 ? "text-rose-700" : "text-emerald-800")}>
        {amount < 0 ? "−" : "+"}৳{money.format(Math.abs(amount))}
      </p>
    </li>
  );
}

function ErrorState({ status }: { status: number }) {
  const forbidden = status === 403;
  const expired = status === 401;
  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
      <span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-800">
        {forbidden || expired ? <ShieldAlert aria-hidden="true" className="size-5" /> : <ReceiptText aria-hidden="true" className="size-5" />}
      </span>
      <p role="alert" className="font-semibold">
        {forbidden ? "লেনদেন দেখতে reports.read অনুমতি প্রয়োজন。" : expired ? "সেশন শেষ হয়েছে। আবার লগইন করুন।" : "লেনদেন লোড করা যায়নি।"}
      </p>
      {expired ? (
        <LogoutModal callbackUrl="/login">
          <Button type="button" variant="outline" className="min-h-11 rounded-xl">আবার লগইন করুন</Button>
        </LogoutModal>
      ) : (
        <Button asChild variant="outline" className="min-h-11 rounded-xl">
          <a href="/transactions"><RefreshCw aria-hidden="true" className="size-4" /> আবার চেষ্টা করুন</a>
        </Button>
      )}
    </div>
  );
}

export default async function TransactionsContainer({ searchParams }: { searchParams?: SearchParams }) {
  const admin = await getDashboardUser();
  const type = transactionType.safeParse(searchParams?.type).data ?? "all";
  const userIdValue = typeof searchParams?.userId === "string" ? searchParams.userId.trim() : "";
  const invalidUserId = Boolean(userIdValue) && !objectId.test(userIdValue);
  const userId = invalidUserId ? "" : userIdValue;
  const pageValue = typeof searchParams?.page === "string" && /^[1-9]\d*$/.test(searchParams.page) ? Number(searchParams.page) : 1;
  const page = Number.isSafeInteger(pageValue * transactionsPerPage) ? pageValue : 1;
  const result = invalidUserId ? null : await getAdminTransactions(admin.accessToken, { page, type, userId });
  const lastPage = result?.ok ? Math.max(1, Math.ceil(result.meta.total / result.meta.limit)) : 1;
  const items = result?.ok ? result.items : [];

  return (
    <section lang="bn" aria-labelledby="transactions-title" className="mx-auto w-full max-w-[69rem] space-y-4 pt-[var(--dashboard-gutter)] sm:space-y-5">
      <header className="space-y-1">
        <h1 id="transactions-title" className="text-xl font-bold sm:text-2xl">ওয়ালেট লেনদেন</h1>
        <p className="text-sm leading-relaxed text-slate-600">সব ইউজারের টাকার হিসাবের খাতা: কে কবে কোন কারণে কত টাকা পেয়েছে বা তুলেছে। ধরন বা ইউজার আইডি দিয়ে খুঁজতে পারবেন। কোনো ইউজারের ব্যালেন্স নিয়ে প্রশ্ন উঠলে এখান থেকে মিলিয়ে দেখুন।</p>
      </header>

      <form action="/transactions" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-[minmax(10rem,1fr)_minmax(14rem,1.5fr)_auto] sm:items-end sm:p-4">
        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-slate-800">
          লেনদেনের ধরন
          <select name="type" defaultValue={type} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700">
            {transactionType.options.map((value) => <option key={value} value={value}>{typeLabels[value]}</option>)}
          </select>
        </label>
        <label className="min-w-0 space-y-1.5 text-sm font-semibold text-slate-800">
          ইউজার আইডি <span className="font-normal text-slate-500">(ঐচ্ছিক)</span>
          <input name="userId" defaultValue={userIdValue} placeholder="২৪ অক্ষরের ইউজার আইডি" dir="ltr" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" />
        </label>
        <Button type="submit" className="min-h-11 rounded-xl bg-emerald-700 px-5 font-semibold text-white hover:bg-emerald-800">ফিল্টার করুন</Button>
      </form>

      {invalidUserId ? (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">ইউজার আইডি ২৪ অক্ষরের MongoDB ID হতে হবে।</div>
      ) : result?.ok ? (
        <>
          <p role="status" className="text-sm text-slate-600">মোট {count.format(result.meta.total)}টি রেকর্ড</p>
          {items.length ? (
            <ul aria-label="ওয়ালেট লেনদেনের তালিকা" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {items.map((item) => <TransactionRow key={item._id} item={item} />)}
            </ul>
          ) : (
            <div role="status" className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
              <ReceiptText aria-hidden="true" className="size-7 text-slate-400" />
              <p className="font-semibold text-slate-800">কোনো লেনদেন পাওয়া যায়নি</p>
              <p className="text-sm text-slate-600">অন্য ফিল্টার বেছে আবার দেখুন।</p>
            </div>
          )}
          {lastPage > 1 && (
            <nav aria-label="লেনদেনের পৃষ্ঠা" className="flex flex-wrap items-center justify-center gap-3">
              {page > 1 && <Link href={transactionHref(type, userId, page - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-teal-900"><ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ</Link>}
              <span aria-current="page" className="text-sm text-slate-600">{count.format(page)} / {count.format(lastPage)}</span>
              {page < lastPage && <Link href={transactionHref(type, userId, page + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-teal-900">পরের পেজ <ArrowRight aria-hidden="true" className="size-4" /></Link>}
            </nav>
          )}
        </>
      ) : (
        <ErrorState status={result?.status ?? 502} />
      )}
    </section>
  );
}
