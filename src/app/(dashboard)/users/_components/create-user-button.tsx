"use client";

import { UserRoundPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { createUserAccount } from "./user-account-actions";

const fieldClass = "mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700";
const primaryClass = "min-h-11 rounded-xl bg-emerald-800 px-4 font-semibold text-white hover:bg-emerald-900";

export default function CreateUserButton() {
  const router = useRouter();
  const saving = useRef(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function changeOpen(next: boolean) {
    if (saving.current) return;
    setError("");
    setOpen(next);
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const form = new FormData(event.currentTarget);

    saving.current = true;
    setPending(true);
    setError("");
    try {
      const result = await createUserAccount(form);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setOpen(false);
      toast.success("নতুন ইউজার তৈরি হয়েছে।");
      router.replace("/users");
    } catch {
      setError("ইউজার তৈরির ফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকা দেখুন।");
    } finally {
      setPending(false);
      saving.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" className={primaryClass}>
          <UserRoundPlus aria-hidden="true" /> নতুন ইউজার
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel="ইউজার ফর্ম বন্ধ করুন" className={cn(
        "max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 [&>button]:grid [&>button]:size-10 [&>button]:place-items-center",
        pending && "[&>button]:hidden",
      )}>
        <DialogTitle className="pr-10 text-xl font-bold leading-snug text-slate-900">নতুন ইউজার</DialogTitle>
        <DialogDescription>ইমেইল ও পাসওয়ার্ড দিয়ে একটি ইউজার অ্যাকাউন্ট তৈরি করুন।</DialogDescription>
        <form onSubmit={create} aria-busy={pending} className="space-y-4">
          <fieldset disabled={pending} className="grid min-w-0 gap-3.5">
            <label className="text-sm font-semibold text-slate-800">
              পূর্ণ নাম <span aria-hidden="true" className="text-rose-700">*</span>
              <input name="fullName" required autoComplete="off" placeholder="ইউজারের পূর্ণ নাম" className={fieldClass} />
            </label>
            <label className="text-sm font-semibold text-slate-800">
              ইমেইল <span aria-hidden="true" className="text-rose-700">*</span>
              <input name="email" type="email" required autoComplete="off" placeholder="name@example.com" className={fieldClass} />
            </label>
            <label className="text-sm font-semibold text-slate-800">
              ফোন নম্বর <span className="font-normal text-slate-500">(ঐচ্ছিক)</span>
              <input name="phoneNumber" type="tel" autoComplete="off" placeholder="01XXXXXXXXX" className={fieldClass} />
            </label>
            <label className="text-sm font-semibold text-slate-800">
              পাসওয়ার্ড <span aria-hidden="true" className="text-rose-700">*</span>
              <input name="password" type="password" required minLength={6} autoComplete="new-password" placeholder="অন্তত ৬ অক্ষর" className={fieldClass} />
            </label>
          </fieldset>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending} className="min-h-11 rounded-xl">বাতিল</Button>
            </DialogClose>
            <Button type="submit" disabled={pending} className={primaryClass}>
              {pending ? "তৈরি হচ্ছে…" : "ইউজার তৈরি করুন"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
