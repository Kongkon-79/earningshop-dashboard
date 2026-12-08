"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveDashboardAdmin } from "@/lib/dashboard-auth";
import { backendApiUrl } from "@/lib/backend-url";

const objectId = z.string().regex(/^[0-9a-f]{24}$/i);
const userInput = z.object({
  fullName: z.string().trim().min(1, "পূর্ণ নাম লিখুন।"),
  email: z.string().trim().toLowerCase().pipe(z.email("সঠিক ইমেইল লিখুন।")),
  phoneNumber: z.string().trim(),
  password: z.string().min(6, "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।"),
});
const userResponse = z.object({
  success: z.literal(true),
  data: z.object({ _id: objectId, role: z.string() }),
});

type UserAction = { success: true } | { success: false; message: string };

function userError(status: number, message: string): UserAction {
  if (status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
  if (status === 403) return { success: false, message: "ইউজার পরিচালনার জন্য সক্রিয় অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  return { success: false, message };
}

export async function createUserAccount(form: FormData): Promise<UserAction> {
  const admin = await getActiveDashboardAdmin();
  if (!admin || (admin.role !== "admin" && admin.role !== "superadmin")) return userError(403, "");

  const input = userInput.safeParse(form instanceof FormData ? Object.fromEntries(form) : null);
  if (!input.success) return { success: false, message: input.error.issues[0]?.message ?? "ইউজারের তথ্য যাচাই করুন।" };

  const { fullName, email, phoneNumber, password } = input.data;
  const body = new FormData();
  body.set("fullName", fullName);
  body.set("email", email);
  body.set("password", password);
  body.set("role", "user");
  if (phoneNumber) body.set("phoneNumber", phoneNumber);

  const failure = "ইউজার তৈরির ফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকায় ইমেইলটি খুঁজুন।";
  try {
    const response = await fetch(backendApiUrl("/user"), {
      method: "POST",
      headers: { Authorization: "Bearer " + admin.accessToken },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (response.status === 400 || response.status === 409) {
      return userError(response.status, "ইমেইলটি আগে থেকে ব্যবহার হচ্ছে কি না এবং দেওয়া তথ্য যাচাই করুন।");
    }
    if (!response.ok) return userError(response.status, failure);
    const result = userResponse.safeParse(await response.json());
    if (!result.success || result.data.data.role !== "user") return userError(502, failure);
  } catch {
    return userError(502, failure);
  }

  revalidatePath("/users");
  return { success: true };
}

export async function inviteAdminAccount(form: FormData): Promise<UserAction> {
  const admin = await getActiveDashboardAdmin();
  if (!admin || admin.role !== "superadmin") {
    return { success: false, message: "শুধু সক্রিয় superadmin নতুন admin তৈরি করতে পারবেন।" };
  }

  const input = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email("সঠিক ইমেইল ঠিকানা লিখুন।")),
  }).safeParse(form instanceof FormData ? Object.fromEntries(form) : null);
  if (!input.success) {
    return { success: false, message: input.error.issues[0]?.message ?? "ইমেইল ঠিকানাটি যাচাই করুন।" };
  }

  const failure = "অ্যাকাউন্ট তৈরি নিশ্চিত করা যায়নি। আবার চেষ্টা করুন।";
  try {
    const response = await fetch(backendApiUrl("/user/admin-invitations"), {
      method: "POST",
      headers: {
        Authorization: "Bearer " + admin.accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input.data),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 409 || response.status === 400) {
      return { success: false, message: "এই ইমেইল দিয়ে আগে থেকেই একটি অ্যাকাউন্ট আছে।" };
    }
    if (response.status === 401) {
      return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    }
    if (response.status === 403) {
      return { success: false, message: "নতুন admin তৈরির অনুমতি নেই।" };
    }
    if (!response.ok) {
      return { success: false, message: response.status === 503
        ? "ইমেইল পাঠানো যায়নি, তাই admin অ্যাকাউন্ট তৈরি করা হয়নি। ইমেইল সেটিংস যাচাই করে আবার চেষ্টা করুন।"
        : failure };
    }

    const result = z.object({
      success: z.literal(true),
      data: z.object({
        _id: objectId,
        email: z.string().email(),
        role: z.literal("admin"),
      }),
    }).safeParse(await response.json());

    if (!result.success || result.data.data.email.toLowerCase() !== input.data.email) {
      return { success: false, message: failure };
    }
  } catch {
    return { success: false, message: failure };
  }

  revalidatePath("/users");
  return { success: true };
}
export async function deleteUserAccount(id: string): Promise<UserAction> {
  const admin = await getActiveDashboardAdmin();
  if (!admin || (admin.role !== "admin" && admin.role !== "superadmin")) return userError(403, "");
  if (!objectId.safeParse(id).success || id.toLowerCase() === admin.id.toLowerCase()) {
    return userError(400, "মুছতে একটি সাধারণ ইউজার অ্যাকাউন্ট বেছে নিন।");
  }

  const failure = "মুছে ফেলার ফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে ইউজার তালিকা দেখুন।";
  try {
    const url = backendApiUrl("/user/" + id);
    const options = {
      headers: { Authorization: "Bearer " + admin.accessToken },
      cache: "no-store" as const,
    };
    const account = await fetch(url, { ...options, signal: AbortSignal.timeout(6000) });
    if (account.status !== 404) {
      if (!account.ok) return userError(account.status, failure);
      const target = userResponse.safeParse(await account.json());
      if (!target.success || target.data.data._id.toLowerCase() !== id.toLowerCase()) return userError(502, failure);
      if (target.data.data.role !== "user") return userError(400, "মুছতে একটি সাধারণ ইউজার অ্যাকাউন্ট বেছে নিন।");

      const response = await fetch(url, { ...options, method: "DELETE", signal: AbortSignal.timeout(12000) });
      if (response.status !== 404) {
        if (!response.ok) return userError(response.status, failure);
        const deleted = userResponse.safeParse(await response.json());
        if (!deleted.success || deleted.data.data._id.toLowerCase() !== id.toLowerCase()) return userError(502, failure);
      }
    }
  } catch {
    return userError(502, failure);
  }

  revalidatePath("/users");
  return { success: true };
}
