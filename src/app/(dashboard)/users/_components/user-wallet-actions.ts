"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getActiveDashboardAdmin } from "@/lib/dashboard-auth";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const walletBalance = z.object({
  balance: z.number().finite(),
  currency: z.literal("BDT"),
  tokenBalance: z.number().optional(),
  taskRewards: z.number().optional(),
  generationCommission: z.number().optional(),
  referralBonus: z.number().optional(),
  resellingIncome: z.number().optional(),
  otherWorkIncome: z.number().optional(),
  subAdminIncome: z.number().optional(),
  purchaseReward: z.number().optional(),
  orderWalletUsed: z.number().optional(),
  adjustmentCredits: z.number().optional(),
  adjustmentDebits: z.number().optional(),
  pendingWithdrawals: z.number().optional(),
  paidWithdrawals: z.number().optional(),
}).passthrough();
export type UserWalletBalance = z.infer<typeof walletBalance>;
const balanceResponse = z.object({ success: z.literal(true), data: walletBalance });
const adjustmentResponse = z.object({
  success: z.literal(true),
  data: z.object({ wallet: walletBalance }),
});
const inputSchema = z.object({
  type: z.enum(["credit", "debit"]),
  amount: z.string().trim().regex(/^\d+(?:\.\d{1,2})?$/).transform(Number)
    .pipe(z.number().positive().max(Number.MAX_SAFE_INTEGER / 100)),
  note: z.string().trim().max(500).optional(),
});

type WalletResult =
  | { success: true; wallet: UserWalletBalance }
  | { success: false; message: string };

const failure = "ওয়ালেটের তথ্য নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে ব্যালেন্স যাচাই করুন।";

async function activeAdmin() {
  const admin = await getActiveDashboardAdmin();
  return admin && (admin.role === "admin" || admin.role === "superadmin") ? admin : null;
}

export async function getUserWalletBalance(userId: string): Promise<WalletResult> {
  const admin = await activeAdmin();
  if (!admin) return { success: false, message: "সক্রিয় অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  if (!objectId.safeParse(userId).success) return { success: false, message: "ইউজার আইডি সঠিক নয়।" };

  try {
    const response = await fetch(backendApiUrl("/wallet/balance/" + userId), {
      headers: { Authorization: "Bearer " + admin.accessToken },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "ওয়ালেট দেখার অনুমতি নেই।" };
    if (response.status === 404) return { success: false, message: "ইউজারটি আর পাওয়া যাচ্ছে না।" };
    if (!response.ok) return { success: false, message: failure };
    const parsed = balanceResponse.safeParse(await response.json());
    return parsed.success
      ? { success: true, wallet: parsed.data.data }
      : { success: false, message: failure };
  } catch {
    return { success: false, message: failure };
  }
}

export async function adjustUserWallet(userId: string, form: FormData): Promise<WalletResult> {
  const admin = await activeAdmin();
  if (!admin) return { success: false, message: "সক্রিয় অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  if (!objectId.safeParse(userId).success) return { success: false, message: "ইউজার আইডি সঠিক নয়।" };
  const input = inputSchema.safeParse({
    type: form instanceof FormData ? form.get("type") : null,
    amount: form instanceof FormData ? form.get("amount") : null,
    note: form instanceof FormData ? form.get("note") || undefined : undefined,
  });
  if (!input.success) return { success: false, message: "ধরন, পরিমাণ ও নোট যাচাই করুন। পরিমাণে সর্বোচ্চ দুই দশমিক ঘর দিন।" };

  try {
    const response = await fetch(backendApiUrl("/wallet/adjustments/" + userId), {
      method: "POST",
      headers: {
        Authorization: "Bearer " + admin.accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: input.data.type,
        amount: input.data.amount,
        ...(input.data.note ? { note: input.data.note } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "ওয়ালেট সমন্বয়ের অনুমতি নেই।" };
    if (response.status === 404) return { success: false, message: "সাধারণ ইউজারটি আর পাওয়া যাচ্ছে না।" };
    if (response.status === 409) return { success: false, message: "এই ইউজারের বর্তমান ব্যালেন্সে ডেবিট করার মতো টাকা নেই।" };
    if (!response.ok) return { success: false, message: failure };
    const parsed = adjustmentResponse.safeParse(await response.json());
    if (!parsed.success || !Number.isFinite(parsed.data.data.wallet.balance)) {
      return { success: false, message: failure };
    }
    revalidatePath("/users");
    revalidatePath("/balance");
    revalidatePath("/transactions");
    return { success: true, wallet: parsed.data.data.wallet };
  } catch {
    return { success: false, message: failure };
  }
}
