"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { withdrawalId, withdrawalPath, withdrawalRequest } from "./withdraw-data";

const withdrawalReview = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("paid"), paymentReference: z.string().trim().min(1).max(100) }),
  z.strictObject({ action: z.literal("reject"), note: z.string().trim().max(500).optional() }),
]);

const savedWithdrawal = z.object({
  success: z.literal(true),
  data: z.object({ _id: withdrawalId, status: z.enum(["paid", "rejected"]) }),
});

const apiError = z.object({ message: z.string() });
const uncertainResult = "রিকোয়েস্টের স্ট্যাটাস নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকা যাচাই করুন।";

type WithdrawalReviewResult =
  | { success: true }
  | { success: false; message: string; stale?: boolean };

export async function reviewWithdrawal(id: string, input: unknown): Promise<WithdrawalReviewResult> {
  const { accessToken } = await getDashboardUser();
  const parsed = withdrawalReview.safeParse(input);
  if (!withdrawalId.safeParse(id).success || !parsed.success) {
    return { success: false, message: "পেমেন্ট রেফারেন্স বা প্রত্যাখ্যানের কারণ যাচাই করুন।" };
  }

  const { action, ...body } = parsed.data;
  try {
    const response = await withdrawalRequest(accessToken, `${withdrawalPath}/${id}/${action}`, { body });
    const result: unknown = await response.json().catch(() => null);

    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "উইথড্র রিকোয়েস্ট পরিচালনা করতে withdrawals.manage অনুমতি প্রয়োজন।" };
    if (response.status === 400) return { success: false, message: "দেওয়া তথ্য যাচাই করে আবার চেষ্টা করুন।" };
    if (response.status === 409) {
      const error = apiError.safeParse(result).data;
      if (action === "paid" && error?.message === "Payment reference already used") {
        return { success: false, message: "এই পেমেন্ট রেফারেন্স আগে ব্যবহার হয়েছে। যে লেনদেনটি করেছেন তার রেফারেন্স যাচাই করুন।" };
      }
    }
    if (response.status === 404 || response.status === 409) {
      return { success: false, stale: true, message: "রিকোয়েস্টটির বর্তমান স্ট্যাটাস যাচাই করতে তালিকা আবার লোড করা হচ্ছে।" };
    }
    if (!response.ok) return { success: false, message: uncertainResult };

    const saved = savedWithdrawal.safeParse(result).data;
    const expectedStatus = action === "paid" ? "paid" : "rejected";
    if (saved?.data._id.toLowerCase() !== id.toLowerCase() || saved.data.status !== expectedStatus) {
      return { success: false, message: uncertainResult };
    }

    revalidatePath("/withdraw");
    revalidatePath("/");
    return { success: true };
  } catch {
    return { success: false, message: uncertainResult };
  }
}
