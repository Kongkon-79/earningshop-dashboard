"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";

const id = z.string().regex(/^[0-9a-f]{24}$/i);
const approveInput = z.object({
  amount: z.number().positive().max(10_000_000).multipleOf(0.01),
  adminNote: z.string().trim().max(500).optional(),
});

const messages: Record<number, string> = {
  400: "টাকার পরিমাণ ও তথ্য যাচাই করুন।",
  401: "সেশন শেষ হয়েছে। আবার লগইন করুন।",
  403: "otherwork.manage অনুমতি প্রয়োজন।",
  404: "সাবমিশনটি পাওয়া যায়নি।",
  409: "সাবমিশনটি আর পেন্ডিং নেই।",
};

async function patch(path: string, body: Record<string, unknown>) {
  const { accessToken } = await getDashboardUser();
  try {
    const response = await fetch(backendApiUrl(path), {
      method: "PATCH",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return { success: false as const, message: messages[response.status] ?? "আপডেট করা যায়নি।" };
    revalidatePath("/other-work");
    return { success: true as const };
  } catch {
    return { success: false as const, message: "আপডেট করা যায়নি।" };
  }
}

/** Approve the submission and add the amount to the member's balance (one step). */
export async function approveOtherWork(submissionId: string, amount: number, adminNote?: string) {
  const parsed = approveInput.safeParse({ amount, adminNote: adminNote || undefined });
  if (!id.safeParse(submissionId).success || !parsed.success) return { success: false as const, message: messages[400] };
  return patch(`/other-work/${submissionId}/approve`, parsed.data);
}

export async function rejectOtherWork(submissionId: string, adminNote?: string) {
  if (!id.safeParse(submissionId).success) return { success: false as const, message: messages[400] };
  return patch(`/other-work/${submissionId}/reject`, adminNote?.trim() ? { adminNote: adminNote.trim().slice(0, 500) } : {});
}
