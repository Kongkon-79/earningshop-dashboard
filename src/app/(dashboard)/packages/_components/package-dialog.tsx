"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PackageActionResult } from "./package-actions";

export const packageFieldClass = "w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 shadow-sm outline-none placeholder:text-slate-500 focus-visible:border-emerald-700 focus-visible:ring-1 focus-visible:ring-emerald-700";
export const packagePrimaryButton = "min-h-11 rounded-xl bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800";
export const packageOutlineButton = "min-h-11 rounded-xl border-slate-300 bg-white px-3.5 text-slate-800 hover:bg-slate-50";

type PackageDialogProps = {
  trigger: ReactNode;
  title: string;
  description: string;
  submitLabel: string;
  onSubmit: (form: FormData) => Promise<PackageActionResult>;
  children?: ReactNode;
  destructive?: boolean;
  successHref?: string;
};

export default function PackageDialog({
  trigger, title, description, submitLabel, onSubmit, children, destructive, successHref,
}: PackageDialogProps) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = new FormData(event.currentTarget);
    inFlight.current = true;
    setBusy(true);
    setError("");

    try {
      const result = await onSubmit(form);
      if (result.success) {
        toast.success(result.message);
        setOpen(false);
        if (successHref) router.push(successHref);
      } else if (result.stale) {
        toast.error(result.message);
        setOpen(false);
        router.refresh();
      } else {
        setError(result.message);
      }
    } catch {
      setError("পরিবর্তনের ফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকাটি দেখুন।");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (inFlight.current) return;
      setError("");
      setOpen(nextOpen);
    }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        lang="bn"
        closeLabel="বন্ধ করুন"
        className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[36rem] overflow-y-auto overscroll-y-contain rounded-2xl border-slate-200 bg-[#fbfaf7] p-4 text-slate-900 motion-reduce:animate-none sm:p-6 [&>button]:right-2 [&>button]:top-2 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center"
      >
        <div className="min-w-0 space-y-1.5 pr-9">
          <DialogTitle className="break-words text-xl font-bold leading-snug">{title}</DialogTitle>
          <DialogDescription className="leading-relaxed text-slate-600">{description}</DialogDescription>
        </div>
        <form onSubmit={submit} aria-busy={busy} className="min-w-0 space-y-4">
          {children && <fieldset disabled={busy} className="min-w-0 space-y-3.5">{children}</fieldset>}
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={busy} className={packageOutlineButton}>বাতিল</Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={busy}
              className={cn(packagePrimaryButton, destructive && "bg-rose-700 hover:bg-rose-800")}
            >
              {busy && <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
              {busy ? "অপেক্ষা করুন" : submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
