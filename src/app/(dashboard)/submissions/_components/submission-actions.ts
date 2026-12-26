"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { getSubmission, submissionId, submissionRequest, type AdminSubmission, type SubmissionDecision } from "./submission-data";

const reviewInput = z.discriminatedUnion("decision", [
  z.object({
    id: z.string().regex(submissionId),
    decision: z.literal("approve"),
    amount: z.number().positive().max(10_000_000).optional(),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({ id: z.string().regex(submissionId), decision: z.literal("delete"), note: z.undefined() }),
  z.object({ id: z.string().regex(submissionId), decision: z.literal("reject"), note: z.string().trim().max(500).optional() }),
]);

type Failure = { success: false; message: string; stale?: boolean };
export type ReviewFailure = { success: false; message: string } & (
  | { reason: "permission"; adminId: string }
  | { reason: "session" | "forbidden" | "stale" | "error" }
);
type ReviewResult = { success: true } | ReviewFailure;
type SubmissionDetails = { success: true; submission: AdminSubmission } | Failure;

export async function loadSubmission(id: string): Promise<SubmissionDetails> {
  const { accessToken } = await getDashboardUser();
  if (!submissionId.test(id)) return { success: false, message: "জমাটি পাওয়া যায়নি।" };
  const result = await getSubmission(accessToken, id);
  if (result.ok) return { success: true, submission: result.submission };
  if (result.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
  if (result.status === 403) return { success: false, message: "জমার তথ্য দেখার অনুমতি পাওয়া যায়নি।" };
  if (result.status === 404) return { success: false, message: "জমাটি পাওয়া যায়নি।", stale: true };
  return { success: false, message: "জমার বিস্তারিত লোড করা যায়নি।" };
}

export async function reviewSubmission(
  id: string,
  decision: SubmissionDecision,
  note?: string,
  amount?: number,
): Promise<ReviewResult> {
  const admin = await getDashboardUser();
  const input = reviewInput.safeParse({
    id,
    decision,
    note: note?.trim() ? note.trim() : undefined,
    ...(decision === "approve" && amount !== undefined ? { amount } : {}),
  });
  if (!input.success) return { success: false, reason: "error", message: "জমার তথ্য ও কারণ যাচাই করুন। কারণ সর্বোচ্চ ৫০০ অক্ষর হতে পারে।" };

  const deleting = decision === "delete";
  const fallback: ReviewFailure = {
    success: false,
    reason: "error",
    message: deleting ? "জমাটি মোছা যায়নি। আবার চেষ্টা করুন।" : "রিভিউ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
  };
  try {
    const response = await submissionRequest(admin.accessToken, { action: input.data });
    if (response.status === 401) {
      return { success: false, reason: "session", message: "সেশন শেষ হয়েছে। রিভিউ করতে আবার লগইন করুন।" };
    }
    if (response.status === 403) {
      const error: { message?: unknown } | null = await response.json().catch(() => null);
      if (error?.message === "Permission denied" && admin.role === "admin") {
        return {
          success: false,
          reason: "permission",
          adminId: admin.id,
          message: "এই অ্যাকাউন্ট দিয়ে জমা যাচাই করতে সক্রিয় অ্যাডমিন স্ট্যাটাস ও নির্দিষ্ট অনুমতি প্রয়োজন।",
        };
      }
      return { success: false, reason: "forbidden", message: "ব্যাকএন্ড রিভিউয়ের অনুমতি দেয়নি। সক্রিয় অ্যাডমিন অ্যাকাউন্ট দিয়ে আবার লগইন করুন।" };
    }
    if (response.status === 404 || response.status === 409) {
      return { success: false, reason: "stale", message: deleting ? "জমাটি আর মোছা যাচ্ছে না।" : "এই জমাটি আর যাচাইয়ের অপেক্ষায় নেই।" };
    }
    if (!response.ok) return fallback;

    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return fallback;
  } catch {
    return fallback;
  }

  revalidatePath("/submissions");
  revalidatePath("/withdraw");
  revalidatePath("/works");
  revalidatePath("/permanent-works");
  revalidatePath("/users");
  revalidatePath("/");
  return { success: true };
}
