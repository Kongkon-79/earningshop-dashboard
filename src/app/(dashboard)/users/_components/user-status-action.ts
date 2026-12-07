"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { userListResponse } from "./admin-users";

const statusChange = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{24}$/i),
  email: z.string().trim().min(1),
  status: z.enum(["active", "suspended"]),
});
const accountResponse = z.object({
  success: z.literal(true),
  data: z.object({ _id: z.string(), role: z.string(), status: z.string() }),
});
const failure = { success: false as const, message: "স্ট্যাটাস আপডেট নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকা দেখুন।" };
const unauthorized = { success: false as const, message: "স্ট্যাটাস বদলাতে সক্রিয় অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
const expired = { success: false as const, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };

export async function changeUserStatus(fields: unknown) {
  const admin = await getDashboardUser();
  if (admin.role !== "admin" && admin.role !== "superadmin") return unauthorized;

  const change = statusChange.safeParse(fields);
  if (!change.success) return { success: false as const, message: "ইউজারের তথ্য যাচাই করুন।" };
  const { id, email, status } = change.data;

  try {
    const options = {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
      cache: "no-store" as const,
      signal: AbortSignal.timeout(6500),
    };
    const [actorResponse, targetResponse] = await Promise.all([
      fetch(backendApiUrl("/user/profile"), options),
      fetch(backendApiUrl("/user", new URLSearchParams({ email, limit: "1" })), options),
    ]);
    if (actorResponse.status === 401 || targetResponse.status === 401) return expired;
    if (actorResponse.status === 403 || targetResponse.status === 403) return unauthorized;
    if (!actorResponse.ok || !targetResponse.ok) return failure;

    const actor = accountResponse.parse(await actorResponse.json()).data;
    if (actor._id.toLowerCase() !== admin.id.toLowerCase() || actor.role !== admin.role || actor.status !== "active") {
      return unauthorized;
    }

    const target = userListResponse.parse(await targetResponse.json()).data
      .find((user) => user._id.toLowerCase() === id.toLowerCase());
    if (!target || target.role !== "user" || (target.status !== "active" && target.status !== "suspended")) {
      return { success: false as const, message: "লক বা আনলক করতে সাধারণ ইউজার অ্যাকাউন্ট বেছে নিন।" };
    }

    if (target.status !== status) {
      const form = new FormData();
      form.set("status", status);
      const response = await fetch(backendApiUrl(`/user/${id}`), {
        method: "PUT",
        headers: options.headers,
        body: form,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 401) return expired;
      if (response.status === 403) return unauthorized;
      if (response.status === 404) return { success: false as const, message: "ইউজারটি আর পাওয়া যাচ্ছে না।" };
      if (!response.ok) return failure;

      const updated = accountResponse.parse(await response.json()).data;
      if (updated._id.toLowerCase() !== id.toLowerCase() || updated.status !== status) return failure;
    }

    revalidatePath("/users");
    return { success: true as const };
  } catch {
    return failure;
  }
}
