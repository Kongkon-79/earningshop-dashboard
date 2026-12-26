"use client";

import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import ProductPhoto from "../../products/_components/product-photo";
import { productImageHint } from "../../products/_components/product-image";
import { archiveWork, loadWork, saveWork } from "./work-actions";
import { workKindMeta, type ManagedWork, type WorkKind } from "./work-data";
import { workDateInputValue } from "./work-format";

const focusClass = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const buttonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold disabled:opacity-60 ${focusClass}`;
const primary = `${buttonClass} bg-emerald-800 text-white shadow-sm hover:bg-emerald-900`;
const secondary = `${buttonClass} border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-50`;
const danger = `${buttonClass} border border-red-200 bg-white text-red-700 shadow-sm hover:bg-red-50`;
const dialogClass = "w-[calc(100%_-_1.5rem)] max-h-[calc(100dvh_-_1.5rem)] rounded-2xl bg-[#faf9f5] sm:rounded-2xl motion-reduce:animate-none [&>button]:grid [&>button]:size-11 [&>button]:place-items-center";
const fieldClass = "mt-1.5 block min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700";

const fieldNames = ["title", "description", "instructions", "reward", "deadlineAt", "walletNumber", "quantity", "url", "videoUrl", "status"] as const;

export function WorkEditor({ work, kind = "task" }: { work?: ManagedWork; kind?: WorkKind }) {
  const { noun, path } = workKindMeta[kind];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<ManagedWork>();
  const [detailError, setDetailError] = useState("");
  const detailRequest = useRef(0);
  const saving = useRef(false);
  const status = details?.status ?? "active";
  // Permanent কাজ: the member sees only name + picture and the card opens the link,
  // so reward/quantity/description/instructions are not asked (kept as they were).
  const isPermanent = kind === "work";

  async function readDetails(id: string) {
    const request = ++detailRequest.current;
    setDetails(undefined);
    setDetailError("");

    try {
      const result = await loadWork(id);
      if (request !== detailRequest.current) return;
      if (result.success) setDetails(result.work);
      else setDetailError(result.message);
    } catch {
      if (request === detailRequest.current) setDetailError("কাজের বিস্তারিত লোড করা যায়নি।");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || (work && !details)) return;

    const fields = new FormData(event.currentTarget);
    if (isPermanent && !String(fields.get("url") ?? "").trim()) {
      setError("কাজের লিংক দিন। কাস্টমার কাজে ক্লিক করলে এই লিংকে যাবে।");
      return;
    }
    const file = fields.get("imageFile");
    if (typeof file !== "string" && !file?.size) fields.delete("imageFile");
    if (details) {
      const current = { ...details, reward: String(details.reward), deadlineAt: workDateInputValue(details.deadlineAt), quantity: details.quantity ? String(details.quantity) : "" };
      for (const name of fieldNames) {
        if (String(fields.get(name)).trim() === current[name].trim()) fields.delete(name);
      }
      if (Array.from(fields.keys()).length === 0) {
        setOpen(false);
        return;
      }
    }

    setError("");
    saving.current = true;
    setPending(true);
    try {
      const result = await saveWork(work?.id ?? null, fields);
      if (!result.success) {
        setError(result.message);
        return;
      }

      setOpen(false);
      toast.success(work ? `${noun} আপডেট হয়েছে।` : `নতুন ${noun} যোগ হয়েছে।`);
      if (!work) router.replace(path);
    } catch {
      setError("কাজ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (saving.current) return;
      if (next) {
        setError("");
        if (work) void readDetails(work.id);
      } else {
        detailRequest.current++;
      }
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        {work ? (
          <button type="button" aria-label={`${work.title} সম্পাদনা করুন`} title="সম্পাদনা করুন" className={secondary}>
            <Pencil aria-hidden="true" className="size-4" />
          </button>
        ) : (
          <button id="new-work" type="button" className={primary}>
            <Plus aria-hidden="true" className="size-5" />
            নতুন {noun}
          </button>
        )}
      </DialogTrigger>
      <DialogContent closeLabel="কাজ ফর্ম বন্ধ করুন" className={`${dialogClass} flex max-w-xl flex-col gap-0 overflow-hidden p-0`}>
        <div className="shrink-0 border-b border-slate-200 px-4 pb-3 pt-4 pr-16 sm:px-6 sm:pr-16">
          <DialogTitle className="text-xl font-bold leading-snug text-slate-900">
            {work ? `${noun} সম্পাদনা` : `নতুন ${noun}`}
          </DialogTitle>
          <DialogDescription className="sr-only">কাজের তথ্য দিয়ে সংরক্ষণ করুন।</DialogDescription>
        </div>

        {work && !details ? (
          <div className="space-y-3 p-5 text-sm text-slate-700">
            <p role={detailError ? "alert" : "status"}>{detailError || "কাজের বিস্তারিত লোড হচ্ছে…"}</p>
            {detailError && <button type="button" className={secondary} onClick={() => void readDetails(work.id)}>আবার চেষ্টা করুন</button>}
          </div>
        ) : (
          <form onSubmit={submit} noValidate aria-busy={pending} className="flex min-h-0 flex-col">
            <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
              <fieldset disabled={pending} className="grid min-w-0 gap-3.5 sm:gap-4">
                {!work && <input type="hidden" name="kind" value={kind} />}
                {isPermanent && (
                  <>
                    <p className="rounded-xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                      এই কাজ সবসময় চালু থাকবে, কোনো শেষ তারিখ বা পরিমাণ নেই। সদস্যরা কাজের নাম আর ছবি দেখবে, &ldquo;বিস্তারিত দেখুন&rdquo;-এ কাজের লিংক আর গাইড ভিডিও পাবে। বন্ধ করতে চাইলে স্ট্যাটাস নিষ্ক্রিয় করুন বা আর্কাইভ করুন।
                    </p>
                    <input type="hidden" name="description" value={details?.description ?? ""} />
                    <input type="hidden" name="instructions" value={details?.instructions ?? ""} />
                    <input type="hidden" name="reward" value={String(details?.reward ?? 0)} />
                    <input type="hidden" name="quantity" value={details?.quantity ? String(details.quantity) : ""} />
                  </>
                )}
                <label className="block text-sm font-semibold text-slate-800">
                  {kind === "work" ? "কাজের নাম" : "টাস্কের নাম"}
                  <input name="title" placeholder="যেমন, প্রোডাক্ট রিভিউ" defaultValue={details?.title} required className={fieldClass} />
                </label>
                {!isPermanent && <>
                <label className="block text-sm font-semibold text-slate-800">
                  সংক্ষিপ্ত বর্ণনা
                  <textarea name="description" placeholder="কাজের সংক্ষিপ্ত বিবরণ লিখুন" defaultValue={details?.description} rows={3} className={`${fieldClass} min-h-20 resize-y`} />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  নির্দেশনা
                  <textarea name="instructions" placeholder="ইউজারকে কী করতে হবে লিখুন" defaultValue={details?.instructions} rows={3} className={`${fieldClass} min-h-20 resize-y`} />
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  রিওয়ার্ড (৳)
                  <input
                    name="reward"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="যেমন, ২০"
                    defaultValue={details?.reward}
                    required
                    className={fieldClass}
                  />
                </label>
                </>}
                {kind === "task" && (
                  <label className="block text-sm font-semibold text-slate-800">
                    শেষ তারিখ
                    <input name="deadlineAt" type="date" defaultValue={workDateInputValue(details?.deadlineAt)} required className={fieldClass} />
                    <span className="mt-1 block text-xs font-normal text-slate-600">বাংলাদেশ সময় রাত ১১:৫৯ পর্যন্ত</span>
                  </label>
                )}
                {!isPermanent && <label className="block text-sm font-semibold text-slate-800">
                  কাজের পরিমাণ (কতজন করতে পারবে)
                  <input name="quantity" type="number" min="0" step="1" inputMode="numeric" placeholder="যেমন, ১০০ (খালি রাখলে সীমাহীন)" defaultValue={details?.quantity || ""} className={fieldClass} />
                  <span className="mt-1 block text-xs font-normal text-slate-600">
                    যেমন ১০০ দিলে ১০০ জন জমা দেওয়ার সাথে সাথে কাজটি বন্ধ হয়ে যাবে, শেষ তারিখের আগে হলেও। ১০১ নম্বর জমা নেওয়া হবে না। কোনো জমা বাতিল করলে সেই জায়গা আবার খালি হবে।
                  </span>
                </label>}
                <label className="block text-sm font-semibold text-slate-800">
                  {isPermanent ? <>কাজের লিংক <span className="text-red-700">*</span></> : "কাজের লিংক (ঐচ্ছিক)"}
                  <input name="url" type="url" dir="ltr" placeholder="https://example.com/task" defaultValue={details?.url} required={isPermanent} className={fieldClass} />
                  {isPermanent && <span className="mt-1 block text-xs font-normal text-slate-600">সদস্য &ldquo;বিস্তারিত দেখুন&rdquo;-এ এই লিংক পাবে।</span>}
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  গাইড ভিডিওর লিংক (ঐচ্ছিক)
                  <input name="videoUrl" type="url" dir="ltr" placeholder="https://www.youtube.com/watch?v=..." defaultValue={details?.videoUrl} className={fieldClass} />
                  {isPermanent && <span className="mt-1 block text-xs font-normal text-slate-600">সদস্য &ldquo;বিস্তারিত দেখুন&rdquo;-এ কাজের লিংকের সাথে এই ভিডিও দেখবে।</span>}
                </label>
                <label className="block text-sm font-semibold text-slate-800">
                  {isPermanent ? "কাজের ছবি" : "ছবির ফাইল (ঐচ্ছিক)"}
                  <input name="imageFile" type="file" accept="image/*" className={fieldClass} />
                  <span className="mt-1 block text-xs font-normal text-slate-600">{productImageHint} ফাইল বাছলে সেটিই ব্যবহার হবে।</span>
                </label>
                {details?.image && <ProductPhoto src={details.image} alt="কাজের বর্তমান ছবি" preview />}
                <label className="block text-sm font-semibold text-slate-800">
                  উইথড্র ওয়ালেট নাম্বার (ঐচ্ছিক)
                  <input name="walletNumber" dir="ltr" maxLength={100} placeholder="যেমন, 01XXXXXXXXX বা ওয়ালেট আইডি" defaultValue={details?.walletNumber} className={fieldClass} />
                  <span className="mt-1 block text-xs font-normal text-slate-600">এই কাজের টাকা যে ওয়ালেটে তুলতে হবে, সদস্যরা কাজের বিস্তারিততে নাম্বারটি দেখবে।</span>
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

export function WorkArchive({ work }: { work: ManagedWork }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const saving = useRef(false);

  async function remove() {
    if (saving.current) return;

    setError("");
    saving.current = true;
    setPending(true);
    try {
      const result = await archiveWork(work.id);
      if (!result.success) {
        setError(result.message);
        return;
      }

      setOpen(false);
      toast.success("কাজ আর্কাইভ হয়েছে।");
      requestAnimationFrame(() => document.getElementById("new-work")?.focus());
    } catch {
      setError("কাজ আর্কাইভ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (saving.current) return;
      if (next) setError("");
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`${work.title} আর্কাইভ করুন`} title="আর্কাইভ করুন" className={danger}>
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </DialogTrigger>
      <DialogContent closeLabel="আর্কাইভ ডায়ালগ বন্ধ করুন" className={`${dialogClass} max-w-md overflow-y-auto p-4 sm:p-6`}>
        <DialogTitle className="pr-12 text-lg font-bold leading-snug text-slate-900">কাজটি আর্কাইভ করবেন?</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
          <strong>{work.title}</strong> সক্রিয় কাজ ও অ্যাডমিনের কাজের তালিকা থেকে সরে যাবে।
        </DialogDescription>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <button type="button" disabled={pending} className={secondary}>বাতিল</button>
          </DialogClose>
          <button type="button" disabled={pending} onClick={remove} className={`${buttonClass} bg-red-700 text-white hover:bg-red-800`}>
            {pending ? "আর্কাইভ হচ্ছে…" : "আর্কাইভ করুন"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function RetryWorks() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())} className={secondary}>
      <RefreshCw aria-hidden="true" className="size-4" />
      {pending ? "লোড হচ্ছে…" : "আবার চেষ্টা করুন"}
    </button>
  );
}
