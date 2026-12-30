"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";

const userId = z.string().regex(/^[0-9a-f]{24}$/i);

/** Superadmin turns an existing active member into an admin. */
export async function makeAdmin(id: unknown) {
  const admin = await getDashboardUser();
  if (admin.role !== "superadmin") {
    return { success: false as const, message: "শুধু সুপার অ্যাডমিন অ্যাডমিন বানাতে পারবেন।" };
  }
  const parsed = userId.safeParse(id);
  if (!parsed.success) return { success: false as const, message: "ইউজারের তথ্য যাচাই করুন।" };

  try {
    const response = await fetch(backendApiUrl(`/user/${parsed.data}/make-admin`), {
      method: "PATCH",
      headers: { Authorization: `Bearer ${admin.accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401) return { success: false as const, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false as const, message: "সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
    if (response.status === 404) return { success: false as const, message: "ইউজারটি পাওয়া যায়নি।" };
    if (response.status === 409) return { success: false as const, message: "শুধু সক্রিয় মেম্বারকে অ্যাডমিন বানানো যায়।" };
    if (!response.ok) return { success: false as const, message: "অ্যাডমিন বানানো যায়নি। আবার চেষ্টা করুন।" };
    revalidatePath("/users");
    revalidatePath("/admin-permissions");
    return { success: true as const };
  } catch {
    return { success: false as const, message: "অ্যাডমিন বানানো যায়নি। আবার চেষ্টা করুন।" };
  }
}
