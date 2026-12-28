import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { getDashboardUser } from "@/lib/dashboard-auth";
import ChangePasswordForm from "./_components/change-password-form";

export default async function ChangePasswordPage() {
  const user = await getDashboardUser();
  if (!["admin", "superadmin"].includes(user.role)) {
    return (
      <section className="max-w-xl space-y-2 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="font-bold">পাসওয়ার্ড রিসেট</h2>
        <p className="text-sm text-slate-600">সুপার অ্যাডমিন অ্যাকাউন্টে নতুন পাসওয়ার্ড সেট করতে ইমেইল দিয়ে রিসেট করুন।</p>
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center font-semibold text-teal-800 hover:underline">পাসওয়ার্ড রিসেট করুন</Link>
      </section>
    );
  }

  return (
    <div className="grid max-w-5xl items-start gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)]">
      <ChangePasswordForm />
      <aside className="rounded-2xl border border-teal-200 bg-teal-50 p-4 sm:p-5">
        <ShieldCheck aria-hidden="true" className="size-6 text-teal-800" />
        <h2 className="mt-2 font-bold text-teal-950">অ্যাকাউন্ট সুরক্ষা</h2>
        <p className="mt-1 text-sm leading-relaxed text-teal-950">
          অন্য কোনো অ্যাকাউন্টে ব্যবহার করেননি, এমন একটি পাসওয়ার্ড বেছে নিন।
        </p>
        <Link href="/forgot-password" className="mt-2 inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-teal-900 underline-offset-4 hover:underline focus-visible:outline-teal-700">
          বর্তমান পাসওয়ার্ড ভুলে গেছেন?
        </Link>
      </aside>
    </div>
  );
}
