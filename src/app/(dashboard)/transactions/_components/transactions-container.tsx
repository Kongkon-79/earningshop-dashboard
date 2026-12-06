import { ArrowRight, Banknote, ChartNoAxesColumnIncreasing } from "lucide-react";
import Link from "next/link";

export default function TransactionsContainer() {
  return (
    <section aria-labelledby="admin-transactions-title" className="mx-auto max-w-3xl pt-[var(--dashboard-gutter)]">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 id="admin-transactions-title" className="text-xl font-bold">লেনদেন</h2>
        <p className="text-sm leading-relaxed text-slate-600">লেনদেনের সারসংক্ষেপ রিপোর্টে আর পেমেন্টের রেকর্ড উইথড্র তালিকায় দেখুন।</p>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/reports" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline-teal-700">
            <ChartNoAxesColumnIncreasing aria-hidden="true" className="size-4" /> রিপোর্ট <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link href="/withdraw" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline-teal-700">
            <Banknote aria-hidden="true" className="size-4" /> উইথড্র রিকোয়েস্ট
          </Link>
        </div>
      </div>
    </section>
  );
}
