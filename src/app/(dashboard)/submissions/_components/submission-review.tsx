"use client";

import { ArrowUpRight, Check, ClipboardCheck, ImageOff, LoaderCircle, RefreshCw, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { loadSubmission, reviewSubmission, type ReviewFailure } from "./submission-actions";
import type { AdminSubmission, SubmissionDecision } from "./submission-data";
import UserWalletDialog from "../../users/_components/user-wallet-dialog";

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60";
const secondary = cn(button, "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-teal-700");
const approveButton = cn(button, "bg-emerald-800 text-white hover:bg-emerald-900 focus-visible:outline-emerald-700");
const rejectButton = cn(button, "border border-red-200 bg-red-50 text-red-800 hover:bg-red-100 focus-visible:outline-red-700");

export function ReloadSubmissions() {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  return (
    <button type="button" className={secondary} disabled={refreshing} onClick={() => startTransition(() => router.refresh())}>
      <RefreshCw aria-hidden="true" className="size-4" />
      {refreshing ? "লোড হচ্ছে…" : "আবার চেষ্টা করুন"}
    </button>
  );
}

export default function SubmissionReview({
  submission: row,
  isSuperadmin = false,
}: {
  submission: AdminSubmission;
  isSuperadmin?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"review" | "reject" | "delete">("review");
  const [submission, setSubmission] = useState<AdminSubmission>();
  const [detailError, setDetailError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ReviewFailure>();
  const [imageFailed, setImageFailed] = useState(false);
  const [approveAmount, setApproveAmount] = useState("");
  const [approveNote, setApproveNote] = useState("");
  const inFlight = useRef(false);
  const detailRequest = useRef(0);
  const reviewBlocked = error?.reason === "permission" || error?.reason === "session" || error?.reason === "forbidden";
  const canReview = !reviewBlocked && submission?.status === "pending";
  const canDelete = !reviewBlocked && (canReview || submission?.status === "rejected");
  const isPermanentWork = (submission?.kind ?? row.kind) === "work";

  async function readDetails() {
    const request = ++detailRequest.current;
    setSubmission(undefined);
    setDetailError("");
    try {
      const result = await loadSubmission(row.id);
      if (request !== detailRequest.current) return;
      if (result.success) {
        setSubmission(result.submission);
        const initialAmount = result.submission.claimedAmount ?? result.submission.reward;
        setApproveAmount(initialAmount && initialAmount > 0 ? String(initialAmount) : "");
        setApproveNote("");
      } else {
        setDetailError(result.message);
      }
    } catch {
      if (request === detailRequest.current) setDetailError("জমার বিস্তারিত লোড করা যায়নি।");
    }
  }

  function changeOpen(next: boolean) {
    if (inFlight.current) return;
    if (next) {
      setError(undefined);
      setMode("review");
      setImageFailed(false);
      void readDetails();
    } else {
      detailRequest.current++;
    }
    setOpen(next);
  }

  async function decide(decision: SubmissionDecision, note?: string) {
    if (inFlight.current || !submission || !(decision === "delete" ? canDelete : canReview)) return;
    let verifiedAmount: number | undefined;
    if (decision === "approve" && isPermanentWork) {
      const parsed = Math.round(Number(approveAmount) * 100) / 100;
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setError({ success: false, reason: "error", message: "ইউজারের অ্যাকাউন্টে কত টাকা যোগ হবে তা সঠিকভাবে লিখুন।" });
        return;
      }
      verifiedAmount = parsed;
    }
    inFlight.current = true;
    setSaving(true);
    setError(undefined);

    try {
      const result = await reviewSubmission(
        submission.id,
        decision,
        decision === "approve" ? approveNote : note,
        verifiedAmount,
      );
      if (!result.success) {
        if (result.reason === "stale") {
          setOpen(false);
          toast.error(result.message);
          router.refresh();
        } else {
          setError(result);
        }
        return;
      }

      setOpen(false);
      toast.success({
        approve: isPermanentWork ? "সাবমিট ডান! টাকা ইউজারের অন্যান্য ব্যালেন্সে যোগ হয়েছে।" : "জমাটি অনুমোদন করা হয়েছে।",
        reject: "জমাটি প্রত্যাখ্যান করা হয়েছে।",
        delete: "জমাটি মুছে ফেলা হয়েছে।",
      }[decision]);
    } catch {
      setError({ success: false, reason: "error", message: "রিভিউ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  function reject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note");
    void decide("reject", typeof note === "string" ? note : undefined);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <button type="button" className={secondary}>
          <ClipboardCheck aria-hidden="true" className="size-4" />
          {row.status === "pending" ? "জমা যাচাই করুন" : "জমা দেখুন"}
        </button>
      </DialogTrigger>
      <DialogContent
        closeLabel="জমার বিস্তারিত বন্ধ করুন"
        className="max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 sm:rounded-2xl [&>button]:grid [&>button]:size-10 [&>button]:place-items-center"
      >
        <div className="min-w-0 space-y-1.5 pr-12">
          <DialogTitle className="leading-snug [overflow-wrap:anywhere]">{submission?.taskTitle ?? row.taskTitle}</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">
            {submission?.userName ?? row.userName ?? "ইউজারের নাম পাওয়া যায়নি"}
          </DialogDescription>
        </div>

        {!submission ? (
          <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
            <p role={detailError ? "alert" : "status"}>{detailError || "জমার বিস্তারিত লোড হচ্ছে…"}</p>
            {detailError && <button type="button" className={secondary} onClick={() => void readDetails()}>আবার চেষ্টা করুন</button>}
          </div>
        ) : submission.imageUrl && !imageFailed ? (
          <div className="relative h-[clamp(8rem,38dvh,24rem)] min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <Image src={submission.imageUrl} alt="জমা দেওয়া স্ক্রিনশট" fill unoptimized sizes="(min-width: 640px) 540px, 90vw" className="object-contain" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />
          </div>
        ) : (
          <p className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            <ImageOff aria-hidden="true" className="size-4" />
            {imageFailed ? "স্ক্রিনশটের প্রিভিউ লোড হয়নি।" : "স্ক্রিনশট পাওয়া যায়নি।"}
          </p>
        )}

        {submission?.imageUrl && (
          <a href={submission.imageUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-sm text-sm font-semibold text-teal-800 underline-offset-4 hover:underline focus-visible:outline-teal-700">
            স্ক্রিনশট নতুন ট্যাবে খুলুন <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        )}

        {submission?.profileLink && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="font-semibold text-slate-900">প্রোফাইল লিংক</p>
            {/^https?:\/\//i.test(submission.profileLink) ? (
              <a href={submission.profileLink} target="_blank" rel="noopener noreferrer nofollow" dir="ltr" className="mt-1 inline-flex items-center gap-1 break-all font-semibold text-teal-800 underline-offset-4 hover:underline">
                {submission.profileLink} <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
              </a>
            ) : (
              <bdi dir="ltr" className="mt-1 block select-all break-all text-slate-800">{submission.profileLink}</bdi>
            )}
          </div>
        )}

        {submission && isPermanentWork && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">
            <p className="font-semibold">টাকা পাঠাতে হবে</p>
            {submission.payoutNumber ? (
              <p className="mt-1">
                {({ bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট" } as Record<string, string>)[submission.payoutMethod ?? ""] ?? submission.payoutMethod}:{" "}
                <bdi dir="ltr" className="select-all font-bold">{submission.payoutNumber}</bdi>
              </p>
            ) : (
              <p className="mt-1 text-xs">পুরনো জমা, নম্বর দেওয়া নেই। হাতে পেমেন্ট করুন।</p>
            )}
            <p className="mt-1 text-xs">টাকার পরিমাণ দিয়ে অনুমোদন করলে ইউজারের অন্যান্য ব্যালেন্স ও মোট ইনকামে যোগ হবে, আর উইথড্র তালিকায় পেইড হিসেবে থাকবে। টাকাটা আপনি সরাসরি এই নম্বরে পাঠান, সার্ভিস চার্জ নেই।</p>
          </div>
        )}

        {submission && isPermanentWork && (
          <div className="rounded-xl border border-teal-100 bg-teal-50 p-3 text-sm text-teal-950">
            {submission.claimedAmount !== undefined && (
              <p>ইউজারের দাবি করা উইথড্র: <strong>৳{submission.claimedAmount.toLocaleString("bn-BD", { maximumFractionDigits: 2 })}</strong></p>
            )}
            {submission.status === "approved" && (submission.approvedAmount ?? submission.reward) !== undefined && (
              <p className="mt-1 font-semibold text-emerald-800">
                অন্যান্য ব্যালেন্সে যোগ হয়েছে: ৳{(submission.approvedAmount ?? submission.reward ?? 0).toLocaleString("bn-BD", { maximumFractionDigits: 2 })}
              </p>
            )}
          </div>
        )}

        {submission?.note && <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-800 [overflow-wrap:anywhere]">{submission.note}</p>}
        {error && (
          <div role="alert" className="space-y-2 rounded-xl bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">{error.message}</p>
            {error.reason === "permission" && (
              <>
                <p>সুপার অ্যাডমিনকে <code className="text-xs font-semibold">submissions.manage</code> অনুমতি দিতে বলুন। অনুমতি পেলে জমাটি আবার খুলুন।</p>
                <p>অ্যাডমিন আইডি <code className="select-all text-xs [overflow-wrap:anywhere]">{error.adminId}</code></p>
              </>
            )}
            {(error.reason === "session" || error.reason === "forbidden") && (
              <Link href="/login" className={secondary}>লগইন পেজে যান</Link>
            )}
          </div>
        )}

        {mode === "delete" && canDelete && (
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <p className="text-sm text-slate-700">এই জমাটি মুছে ফেলবেন?</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={saving} className={secondary} onClick={() => { setError(undefined); setMode("review"); }}>ফিরে যান</button>
              <button type="button" disabled={saving} className={cn(button, "bg-red-700 text-white hover:bg-red-800 focus-visible:outline-red-700")} onClick={() => void decide("delete")}>
                {saving ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Trash2 aria-hidden="true" className="size-4" />}
                {saving ? "মোছা হচ্ছে…" : "মুছে ফেলুন"}
              </button>
            </div>
          </div>
        )}
        {mode === "reject" && canReview && (
          <form onSubmit={reject} aria-busy={saving} className="space-y-3 border-t border-slate-200 pt-4">
            <label className="block text-sm font-semibold text-slate-900">
              প্রত্যাখ্যানের কারণ (ঐচ্ছিক)
              <textarea
                name="note"
                maxLength={500}
                rows={3}
                disabled={saving}
                placeholder="ইউজার কী সংশোধন করবে তা লিখুন"
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-2.5 text-sm font-normal focus-visible:outline-teal-700"
              />
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={saving} className={secondary} onClick={() => { setError(undefined); setMode("review"); }}>ফিরে যান</button>
              <button type="submit" disabled={saving} className={cn(button, "bg-red-700 text-white hover:bg-red-800 focus-visible:outline-red-700")}>
                {saving ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <X aria-hidden="true" className="size-4" />}
                {saving ? "সংরক্ষণ হচ্ছে…" : "প্রত্যাখ্যান নিশ্চিত করুন"}
              </button>
            </div>
          </form>
        )}

        {mode === "review" && canDelete && (
          <div className="space-y-3 border-t border-slate-200 pt-4">
            {canReview && isPermanentWork && (
              isSuperadmin ? (
                <div className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    অন্যান্য ব্যালেন্সে টাকা অ্যাড (৳)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      dir="ltr"
                      value={approveAmount}
                      disabled={saving}
                      onChange={(event) => { setApproveAmount(event.currentTarget.value); setError(undefined); }}
                      placeholder="স্ক্রিনশট মিলিয়ে টাকা লিখুন"
                      className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-normal"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-800">
                    নোট (ঐচ্ছিক)
                    <input
                      type="text"
                      maxLength={500}
                      value={approveNote}
                      disabled={saving}
                      onChange={(event) => setApproveNote(event.currentTarget.value)}
                      placeholder="যেমন, স্ক্রিনশট যাচাই সম্পন্ন"
                      className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-normal"
                    />
                  </label>
                </div>
              ) : (
                <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                  শুধুমাত্র সুপার অ্যাডমিন স্ক্রিনশট মিলিয়ে ইউজারের অন্যান্য ব্যালেন্সে টাকা যোগ করতে পারবেন।
                </p>
              )
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {submission?.userId && (
                <UserWalletDialog
                  userId={submission.userId}
                  fullName={submission.userName ?? row.userName ?? submission.userId}
                  label="ব্যালেন্স যোগ করুন"
                />
              )}
              <button type="button" disabled={saving} className={secondary} onClick={() => { setError(undefined); setMode("delete"); }}>
                <Trash2 aria-hidden="true" className="size-4" /> জমা মুছুন
              </button>
              {canReview && (
                <>
                  <button type="button" disabled={saving} className={rejectButton} onClick={() => { setError(undefined); setMode("reject"); }}>
                    <X aria-hidden="true" className="size-4" /> প্রত্যাখ্যান
                  </button>
                  {(!isPermanentWork || isSuperadmin) && (
                    <button type="button" disabled={saving} className={approveButton} onClick={() => void decide("approve")}>
                      {saving ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Check aria-hidden="true" className="size-4" />}
                      {saving ? "সংরক্ষণ হচ্ছে…" : isPermanentWork ? "সাবমিট ডান (অন্যান্য ব্যালেন্সে যোগ)" : "অনুমোদন করুন"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
