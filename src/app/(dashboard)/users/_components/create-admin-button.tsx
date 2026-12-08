"use client";

import { MailPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { inviteAdminAccount } from "./user-account-actions";

const fieldClass = "mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700";
const primaryClass = "min-h-11 rounded-xl bg-emerald-800 px-4 font-semibold text-white hover:bg-emerald-900";

export default function CreateAdminButton() {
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

    saving.current = true;
    setPending(true);
    setError("");
    try {
      const result = await inviteAdminAccount(new FormData(event.currentTarget));
      if (!result.success) {
        setError(result.message);
        return;
      }
      setOpen(false);
      toast.success("Admin অ্যাকাউন্ট তৈরি হয়েছে। লগইন তথ্য ইমেইলে পাঠানো হয়েছে।");
      router.refresh();
    } catch {
      setError("Admin তৈরি নিশ্চিত করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setPending(false);
      saving.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11 rounded-xl border-teal-200 text-teal-900 hover:bg-teal-50">
          <MailPlus aria-hidden="true" />
          নতুন admin
        </Button>
      </DialogTrigger>
      <DialogContent
        closeLabel="Admin তৈরির ফর্ম বন্ধ করুন"
        className={cn(
          "max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 [&>button]:grid [&>button]:size-10 [&>button]:place-items-center",
          pending && "[&>button]:hidden",
        )}
      >
        <DialogTitle className="pr-10 text-xl font-bold leading-snug text-slate-900">
          নতুন admin তৈরি
        </DialogTitle>
        <DialogDescription>
          শুধু ইমেইল দিন। নিরাপদ অস্থায়ী পাসওয়ার্ড তৈরি করে এই ঠিকানায় admin dashboard-এর লগইন লিংকসহ পাঠানো হবে।
        </DialogDescription>
        <form onSubmit={create} aria-busy={pending} className="mt-4 space-y-4">
          <fieldset disabled={pending} className="grid min-w-0 gap-3.5">
            <label className="text-sm font-semibold text-slate-800">
              ইমেইল ঠিকানা <span aria-hidden="true" className="text-rose-700">*</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@example.com"
                className={fieldClass}
              />
            </label>
          </fieldset>
          <p className="rounded-xl bg-teal-50 p-3 text-sm leading-relaxed text-teal-900">
            অ্যাকাউন্ট তৈরি ও ইমেইল পাঠানো—দুটিই সফল হলেই admin অ্যাকাউন্ট চালু হবে।
          </p>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending} className="min-h-11 rounded-xl">
                বাতিল
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending} className={primaryClass}>
              {pending ? "তৈরি হচ্ছে…" : "Admin তৈরি ও ইমেইল পাঠান"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}