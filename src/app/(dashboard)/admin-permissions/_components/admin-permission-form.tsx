"use client";

import { useRef, useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveAdminPermissions } from "./admin-permission-actions";
import { adminPermissionOptions } from "./admin-permission-options";

export default function AdminPermissionForm() {
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof saveAdminPermissions>>>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    submitting.current = true;
    setSaving(true);
    setResult(undefined);
    try {
      const saved = await saveAdminPermissions(fields);
      setResult(saved);
      if (saved.success) form.reset();
    } catch {
      setResult({ success: false, message: "অনুমতি সংরক্ষণ করা যায়নি। সুপার অ্যাডমিন সেশনটি যাচাই করুন।" });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={saving} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="permission-admin-id" className="block text-sm font-semibold text-slate-900">অ্যাডমিন আইডি</label>
          <Input id="permission-admin-id" name="adminId" dir="ltr" required autoComplete="off" spellCheck={false}
            aria-describedby="permission-admin-help" placeholder="অ্যাডমিনের ইউজার আইডি" className="min-h-11 rounded-xl border-slate-300" />
          <p id="permission-admin-help" className="text-sm text-slate-600">যে অ্যাডমিনকে অনুমতি দেবেন, তার ২৪ অক্ষরের ইউজার আইডি দিন।</p>
        </div>

        <fieldset className="min-w-0 space-y-2">
          <legend className="mb-2 font-semibold">কার্যকর অনুমতি</legend>
          <p className="pb-1 text-sm text-slate-600">নির্বাচিত তালিকাই সংরক্ষিত হবে। আগের যেসব অনুমতি রাখতে চান, সেগুলোও বেছে নিন।</p>
          {adminPermissionOptions.map(({ value, label, description }) => (
            <label key={value} className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50">
              <input type="checkbox" name="permissions" value={value} className="mt-0.5 size-4 shrink-0 accent-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700" />
              <span className="min-w-0">
                <span className="block font-semibold text-slate-900">{label}</span>
                <span className="block text-sm leading-relaxed text-slate-600">{description}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {result && (
          <p role={result.success ? "status" : "alert"} className={`rounded-xl px-3 py-2 text-sm ${result.success ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>
            {result.message}
          </p>
        )}
        <Button type="submit" className="min-h-11 w-full whitespace-normal rounded-xl bg-teal-900 px-4 text-white hover:bg-teal-800 sm:w-auto">
          <ShieldCheck aria-hidden="true" />
          {saving ? "সংরক্ষণ হচ্ছে…" : "অনুমতির তালিকা সংরক্ষণ করুন"}
        </Button>
      </fieldset>
    </form>
  );
}
