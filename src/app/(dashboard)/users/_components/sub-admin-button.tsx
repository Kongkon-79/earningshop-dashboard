"use client";

import { LoaderCircle, ShieldCheck, ShieldOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setSubAdmin } from "./sub-admin-action";

export default function SubAdminButton({ id, fullName, isSubAdmin }: { id: string; fullName: string; isSubAdmin: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const Icon = isSubAdmin ? ShieldOff : ShieldCheck;

  async function toggle() {
    const question = isSubAdmin
      ? `${fullName}-কে সাব-অ্যাডমিন থেকে সরাবেন?`
      : `${fullName}-কে সাব-অ্যাডমিন বানাবেন? তার ডাউনলাইনে প্রতিটি একাউন্ট এক্টিভ হলে সে সাব-অ্যাডমিন বোনাস পাবে।`;
    if (busy || !window.confirm(question)) return;
    setBusy(true);
    try {
      const result = await setSubAdmin({ id, isSubAdmin: !isSubAdmin });
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(isSubAdmin ? "সাব-অ্যাডমিন রোল সরানো হয়েছে।" : "সাব-অ্যাডমিন বানানো হয়েছে।");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={toggle}
      disabled={busy}
      className={cn("min-h-11 rounded-xl bg-white px-3 text-sm font-semibold sm:min-h-10",
        isSubAdmin ? "border-indigo-300 text-indigo-800 hover:bg-indigo-50" : "border-slate-200 text-slate-700 hover:bg-slate-50")}
    >
      {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Icon aria-hidden="true" />}
      {isSubAdmin ? "সাব-অ্যাডমিন ✓" : "সাব-অ্যাডমিন করুন"}
    </Button>
  );
}
