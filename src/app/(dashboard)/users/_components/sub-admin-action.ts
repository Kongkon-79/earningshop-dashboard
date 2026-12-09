"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";

const input = z.strictObject({ id: z.string().regex(/^[0-9a-f]{24}$/i), isSubAdmin: z.boolean() });

/** Make a member a sub-admin (earns sub-admin bonus, can activate downline). */
export async function setSubAdmin(fields: unknown) {
  const admin = await getDashboardUser();
  if (admin.role !== "admin" && admin.role !== "superadmin") {
    return { success: false as const, message: "সক্রিয় অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  }
  const parsed = input.safeParse(fields);
  if (!parsed.success) return { success: false as const, message: "ইউজারের তথ্য যাচাই করুন।" };

  try {
    const response = await fetch(backendApiUrl(`/user/${parsed.data.id}/sub-admin`), {
      method: "PATCH",
      headers: { Authorization: `Bearer ${admin.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ isSubAdmin: parsed.data.isSubAdmin }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401) return { success: false as const, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false as const, message: "users.manage অনুমতি প্রয়োজন।" };
    if (response.status === 404) return { success: false as const, message: "ইউজারটি পাওয়া যায়নি।" };
    if (!response.ok) return { success: false as const, message: "আপডেট করা যায়নি।" };
    revalidatePath("/users");
    return { success: true as const };
  } catch {
    return { success: false as const, message: "আপডেট করা যায়নি।" };
  }
}
