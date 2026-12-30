"use client";

import { LoaderCircle, UserCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { makeAdmin } from "./make-admin-action";

export default function MakeAdminButton({ id, fullName, email }: { id: string; fullName: string; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function promote() {
    const question = `${fullName} (${email})-কে অ্যাডমিন বানাবেন?\n\nসে মেম্বার থেকে অ্যাডমিন হয়ে যাবে এবং একই ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাডমিন ড্যাশবোর্ডে লগইন করতে পারবে। কোন পেজ দেখতে পারবে তা "অ্যাডমিন অনুমতি" থেকে ঠিক করুন।`;
    if (busy || !window.confirm(question)) return;
    setBusy(true);
    try {
      const result = await makeAdmin(id);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(`${fullName} এখন অ্যাডমিন। "অ্যাডমিন অনুমতি" থেকে তার অনুমতি ঠিক করুন।`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={promote}
      disabled={busy}
      className="min-h-11 rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-10"
    >
      {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <UserCog aria-hidden="true" />}
      অ্যাডমিন বানান
    </Button>
  );
}
