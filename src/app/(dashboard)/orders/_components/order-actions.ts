"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { orderId, orderRequest } from "./order-data";

const actionInput = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("approve"), expectedDeliveryDate: z.iso.date() }),
  z.strictObject({ action: z.literal("ship") }),
  z.strictObject({ action: z.literal("deliver"), cashCollected: z.boolean().optional() }),
  z.strictObject({ action: z.literal("cancel") }),
]);

type OrderActionResult = { success: true; emailSent?: boolean } | { success: false; message: string; stale?: boolean };

export async function updateOrder(id: string, input: unknown): Promise<OrderActionResult> {
  const user = await getDashboardUser();
  const action = actionInput.safeParse(input);
  if (!orderId.safeParse(id).success || !action.success) {
    return { success: false, message: "অর্ডার ও ডেলিভারি তারিখের তথ্য যাচাই করুন।" };
  }

  const { action: method, ...fields } = action.data;
  const body = method === "approve" || method === "deliver" ? fields : undefined;
  const fallback = { success: false as const, message: "অর্ডার আপডেট করা যায়নি। আবার চেষ্টা করার আগে বর্তমান স্ট্যাটাস দেখুন।" };
  try {
    const response = await orderRequest(user.accessToken, `/order/${id}/${method}`, { method: "PATCH", body });
    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "অর্ডার পরিচালনা করতে সক্রিয় অ্যাডমিন অ্যাকাউন্টে orders.manage অনুমতি প্রয়োজন।" };
    if (response.status === 404 || response.status === 409) return { success: false, stale: true, message: "অর্ডারটি এই স্ট্যাটাসে আপডেট করা যাচ্ছে না। বর্তমান স্ট্যাটাস আবার লোড করা হচ্ছে।" };
    if (response.status === 400) return { success: false, message: "ডেলিভারি তারিখ ও পেমেন্টের তথ্য যাচাই করুন।" };
    if (!response.ok) return fallback;

    const result: { success?: boolean; data?: { emailSent?: boolean } } | null = await response.json().catch(() => null);
    if (result?.success !== true) return fallback;

    revalidatePath("/orders");
    revalidatePath(`/orders/${id}`);
    revalidatePath("/");
    return { success: true, ...(method === "approve" ? { emailSent: result.data?.emailSent } : {}) };
  } catch {
    return fallback;
  }
}
