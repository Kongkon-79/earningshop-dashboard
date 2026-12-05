"use client";

import { Copy, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import LogoutModal from "@/components/modals/LogoutModal";
import { Button } from "@/components/ui/button";

export default function OrderAccessNotice({ adminId, retryHref }: { adminId?: string; retryHref?: string }) {
  async function copyAdminId() {
    if (!adminId) return;

    try {
      await navigator.clipboard.writeText(adminId);
      toast.success("অ্যাডমিন আইডি কপি হয়েছে।");
    } catch {
      toast.error("আইডিটি নির্বাচন করে কপি করুন।");
    }
  }

  return (
    <div className="flex min-w-0 max-w-3xl flex-col gap-3 rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:flex-row sm:gap-4 sm:p-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-800">
        <ShieldAlert aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-1 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold leading-snug text-slate-900">অর্ডার দেখার অনুমতি প্রয়োজন</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            {adminId ? (
              <>সুপার অ্যাডমিনকে <strong>অ্যাডমিন অনুমতি</strong> পেজে এই আইডির জন্য <strong>অর্ডার পরিচালনা</strong> অনুমতি দিতে বলুন।</>
            ) : "সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।"}
          </p>
        </div>

        {adminId && (
          <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2.5">
            <div className="min-w-0 flex-1 basis-44">
              <p className="text-xs font-medium text-slate-600">অ্যাডমিন আইডি</p>
              <bdi dir="ltr" className="block select-all break-all text-sm font-semibold text-slate-900">{adminId}</bdi>
            </div>
            <Button type="button" variant="outline" onClick={copyAdminId} className="min-h-11 rounded-lg bg-white">
              <Copy aria-hidden="true" /> আইডি কপি করুন
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <LogoutModal callbackUrl="/login">
            <Button type="button" className="min-h-11 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800">
              অ্যাকাউন্ট বদলান
            </Button>
          </LogoutModal>
          {retryHref && (
            <Button asChild variant="outline" className="min-h-11 rounded-xl bg-white">
              <a href={retryHref}><RefreshCw aria-hidden="true" /> আবার চেষ্টা করুন</a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
