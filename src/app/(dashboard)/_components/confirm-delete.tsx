"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ConfirmDeleteProps = {
  title: string;
  description: string;
  triggerLabel: string;
  successMessage: string;
  deleteAction: () => Promise<{ success: true } | { success: false; message: string }>;
  returnHref?: string;
};

export default function ConfirmDelete({ title, description, triggerLabel, successMessage, deleteAction, returnHref }: ConfirmDeleteProps) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function changeOpen(next: boolean) {
    if (inFlight.current) return;
    setError("");
    setOpen(next);
  }

  async function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError("");
    try {
      const result = await deleteAction();
      if (!result.success) {
        setError(result.message);
        return;
      }
      setOpen(false);
      toast.success(successMessage);
      if (returnHref) router.replace(returnHref);
      else router.refresh();
    } catch {
      setError("মুছে ফেলার ফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকা দেখুন।");
    } finally {
      setPending(false);
      inFlight.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" aria-label={triggerLabel} title={triggerLabel} className="min-h-11 rounded-xl border-rose-200 bg-white px-3 font-semibold text-rose-700 hover:bg-rose-50 hover:text-rose-800">
          <Trash2 aria-hidden="true" /> মুছুন
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel="ডায়ালগ বন্ধ করুন" className={cn(
        "max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 [&>button]:grid [&>button]:size-10 [&>button]:place-items-center",
        pending && "[&>button]:hidden",
      )}>
        <DialogTitle className="pr-10 text-xl font-bold leading-snug text-slate-900">{title}</DialogTitle>
        <DialogDescription className="leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{description}</DialogDescription>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={pending} className="min-h-11 rounded-xl">বাতিল</Button>
          </DialogClose>
          <Button type="button" onClick={confirm} disabled={pending} className="min-h-11 rounded-xl bg-rose-700 font-semibold text-white hover:bg-rose-800">
            {pending && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
            {pending ? "মুছে ফেলা হচ্ছে…" : "মুছে ফেলুন"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
