"use client";

import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { deleteVideo, loadVideo, saveVideo } from "./video-actions";
import type { ManagedVideo } from "./video-data";

const focusClass = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const buttonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold disabled:opacity-60 ${focusClass}`;
const primary = `${buttonClass} bg-emerald-800 text-white shadow-sm hover:bg-emerald-900`;
const secondary = `${buttonClass} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50`;
const danger = `${buttonClass} border border-red-200 bg-white text-red-700 shadow-sm hover:bg-red-50`;
const dialogClass = "w-[calc(100%_-_1.5rem)] max-h-[calc(100dvh_-_1.5rem)] rounded-2xl bg-[#faf9f5] sm:rounded-2xl motion-reduce:animate-none [&>button]:grid [&>button]:size-11 [&>button]:place-items-center";
const fieldClass = "mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700";

const fieldNames = ["title", "description", "videoUrl", "thumbnailUrl", "status"] as const;

export function VideoEditor({ video }: { video?: ManagedVideo }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<ManagedVideo>();
  const [detailError, setDetailError] = useState("");
  const detailRequest = useRef(0);
  const status = details?.status ?? "active";

  async function readDetails(id: string) {
    const request = ++detailRequest.current;
    setDetails(undefined);
    setDetailError("");
    try {
      const result = await loadVideo(id);
      if (request !== detailRequest.current) return;
      if (result.success) setDetails(result.video);
      else setDetailError(result.message);
    } catch {
      if (request === detailRequest.current) setDetailError("ভিডিওর বিস্তারিত লোড করা যায়নি।");
    }
  }

  function changeOpen(next: boolean) {
    if (pending) return;
    if (next) {
      setError("");
      if (video) void readDetails(video.id);
    } else {
      detailRequest.current++;
    }
    setOpen(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (video && !details)) return;

    const fields = new FormData(event.currentTarget);
    if (details) {
      for (const name of fieldNames) {
        if (String(fields.get(name)).trim() === details[name].trim()) fields.delete(name);
      }
      if (Array.from(fields.keys()).length === 0) {
        setOpen(false);
        return;
      }
    }

    setError("");
    setPending(true);
    try {
      const result = await saveVideo(video?.id ?? null, fields);
      if (!result.success) {
        setError(result.message);
        return;
      }

      setOpen(false);
      toast.success(video ? "ভিডিও আপডেট হয়েছে।" : "নতুন ভিডিও যোগ হয়েছে।");
      if (!video) router.replace("/videos");
    } catch {
      setError("ভিডিও সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        {video ? (
          <button type="button" aria-label={`${video.title} সম্পাদনা করুন`} title="সম্পাদনা করুন" className={secondary}>
            <Pencil aria-hidden="true" className="size-4" />
          </button>
        ) : (
          <button id="new-video" type="button" className={primary}>
            <Plus aria-hidden="true" className="size-5" />
            নতুন ভিডিও
          </button>
        )}
      </DialogTrigger>
      <DialogContent closeLabel="ভিডিও ফর্ম বন্ধ করুন" className={`${dialogClass} flex max-w-xl flex-col gap-0 overflow-hidden p-0`}>
        <div className="shrink-0 border-b border-slate-200 px-4 pb-3 pt-4 pr-16 sm:px-6 sm:pr-16">
          <DialogTitle className="text-xl font-bold leading-snug text-slate-900">
            {video ? "ভিডিও সম্পাদনা" : "নতুন ভিডিও"}
          </DialogTitle>
          <DialogDescription className="sr-only">ভিডিওর তথ্য ও লিংক দিয়ে সংরক্ষণ করুন।</DialogDescription>
        </div>

        {video && !details ? (
          <div className="space-y-3 px-4 py-4 text-sm text-slate-700 sm:px-6">
            <p role={detailError ? "alert" : "status"}>{detailError || "ভিডিওর বিস্তারিত লোড হচ্ছে…"}</p>
            {detailError && <button type="button" className={secondary} onClick={() => void readDetails(video.id)}>আবার চেষ্টা করুন</button>}
          </div>
        ) : (
        <form onSubmit={submit} noValidate aria-busy={pending} className="flex min-h-0 flex-col">
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            <fieldset disabled={pending} className="grid min-w-0 gap-3.5 sm:gap-4">
              <label className="block text-sm font-semibold text-slate-800">
                ভিডিওর নাম
                <input name="title" placeholder="যেমন, কীভাবে কাজ জমা দেবেন" defaultValue={details?.title} required className={fieldClass} />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                বর্ণনা
                <textarea name="description" placeholder="ভিডিওতে কী দেখানো হয়েছে লিখুন" defaultValue={details?.description} rows={3} className={`${fieldClass} min-h-20 resize-y`} />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                YouTube / ভিডিও লিংক
                <input name="videoUrl" type="url" dir="ltr" placeholder="https://www.youtube.com/watch?v=..." defaultValue={details?.videoUrl} required className={fieldClass} />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                থাম্বনেইল লিংক (ঐচ্ছিক)
                <input name="thumbnailUrl" type="url" dir="ltr" placeholder="https://example.com/thumbnail.jpg" defaultValue={details?.thumbnailUrl} className={fieldClass} />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                স্ট্যাটাস
                <select name="status" defaultValue={status} className={fieldClass}>
                  <option value="active">সক্রিয়</option>
                  <option value="inactive">নিষ্ক্রিয়</option>
                  {status !== "active" && status !== "inactive" && <option value={status}>{status}</option>}
                </select>
              </label>
            </fieldset>
          </div>

          <div className="shrink-0 space-y-2 border-t border-slate-200 bg-[#faf9f5] px-4 py-3 sm:px-6">
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-800">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <DialogClose asChild>
                <button type="button" disabled={pending} className={secondary}>বাতিল</button>
              </DialogClose>
              <button type="submit" disabled={pending} className={primary}>
                {pending ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
              </button>
            </div>
          </div>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function VideoDelete({ video }: { video: ManagedVideo }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (pending) return;

    setError("");
    setPending(true);
    try {
      const result = await deleteVideo(video.id);
      if (!result.success) {
        setError(result.message);
        return;
      }

      setOpen(false);
      toast.success("ভিডিও মুছে ফেলা হয়েছে।");
      requestAnimationFrame(() => document.getElementById("new-video")?.focus());
    } catch {
      setError("ভিডিও মুছে ফেলা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (pending) return;
      if (next) setError("");
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`${video.title} মুছে ফেলুন`} title="মুছে ফেলুন" className={danger}>
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </DialogTrigger>
      <DialogContent closeLabel="মুছে ফেলার ডায়ালগ বন্ধ করুন" className={`${dialogClass} max-w-md overflow-y-auto p-4 sm:p-6`}>
        <DialogTitle className="pr-12 text-lg font-bold leading-snug text-slate-900">ভিডিওটি মুছে ফেলবেন?</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
          <strong>{video.title}</strong> স্থায়ীভাবে ভিডিও তালিকা থেকে মুছে যাবে।
        </DialogDescription>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <button type="button" disabled={pending} className={secondary}>বাতিল</button>
          </DialogClose>
          <button type="button" disabled={pending} onClick={remove} className={`${buttonClass} bg-red-700 text-white hover:bg-red-800`}>
            {pending ? "মুছে ফেলা হচ্ছে…" : "মুছে ফেলুন"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function RetryVideos() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())} className={secondary}>
      <RefreshCw aria-hidden="true" className="size-4" />
      {pending ? "লোড হচ্ছে…" : "আবার চেষ্টা করুন"}
    </button>
  );
}
