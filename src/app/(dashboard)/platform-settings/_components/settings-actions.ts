"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";

const percent = z.coerce.number().min(0).max(100);
const paymentNumber = z.string().trim().regex(/^$|^\+?[0-9][0-9\s-]{6,19}$/).optional();
const settingsInput = z.object({
  serviceChargeRate: percent.optional(),
  tokenWithdrawChargeRate: percent.optional(),
  purchaseRewardRate: percent.optional(),
  resellCommissionRate: percent.optional(),
  minWithdrawal: z.coerce.number().min(0),
  tokenMinWithdrawal: z.coerce.number().min(0),
  noticeTitle: z.string().trim().max(150),
  noticeText: z.string().trim().max(2000),
  noticeActive: z.enum(["on"]).optional().transform(Boolean),
  bkashNumber: paymentNumber,
  nagadNumber: paymentNumber,
  rocketNumber: paymentNumber,
});

export async function saveSettings(form: FormData) {
  const parsed = settingsInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { success: false as const, message: "শতাংশ ০–১০০ এর মধ্যে, পেমেন্ট নম্বর সঠিক (যেমন 01XXXXXXXXX) ও সব তথ্য সঠিক দিন।" };

  const { accessToken, role } = await getDashboardUser();
  const body: Record<string, unknown> = { ...parsed.data };
  // Percentages and payment numbers are super-admin only (backend enforces this too).
  if (role !== "superadmin") {
    delete body.serviceChargeRate;
    delete body.tokenWithdrawChargeRate;
    delete body.purchaseRewardRate;
    delete body.resellCommissionRate;
    delete body.bkashNumber;
    delete body.nagadNumber;
    delete body.rocketNumber;
  }
  try {
    const response = await fetch(backendApiUrl("/settings"), {
      method: "PATCH",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 403) return { success: false as const, message: "settings.manage অনুমতি প্রয়োজন।" };
    if (!response.ok) return { success: false as const, message: "সেটিংস সংরক্ষণ করা যায়নি।" };
    revalidatePath("/platform-settings");
    return { success: true as const };
  } catch {
    return { success: false as const, message: "সেটিংস সংরক্ষণ করা যায়নি।" };
  }
}
