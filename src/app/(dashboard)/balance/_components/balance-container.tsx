import { ArrowRight, Wallet } from "lucide-react";
import Link from "next/link";

export default function BalanceContainer() {
  return (
    <section aria-labelledby="reward-balance-title" className="mt-[var(--dashboard-gutter)] max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <Wallet aria-hidden="true" className="size-6 text-teal-800" />
      <h2 id="reward-balance-title" className="mt-2 font-bold text-slate-900">কাজের রিওয়ার্ড</h2>
      <p className="mt-1 text-sm text-slate-600">প্রত্যেক ইউজার নিজের ড্যাশবোর্ডে রিওয়ার্ড ব্যালেন্স দেখতে পারেন।</p>
      <Link href="/submissions?status=approved" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-teal-800 hover:underline focus-visible:outline-teal-700">
        অনুমোদিত জমা দেখুন <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
