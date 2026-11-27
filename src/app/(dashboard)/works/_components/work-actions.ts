"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { workRequest } from "./work-data";

const objectId = /^[a-f0-9]{24}$/i;
const imageLink = z.url({ protocol: /^https?$/, error: "সঠিক ছবির লিংক দিন।" });
const workFields = z.strictObject({
  title: z.string().trim().min(1, "কাজের নাম দিন।"),
  description: z.string().trim(),
  instructions: z.string().trim(),
  reward: z.string().trim().min(1, "রিওয়ার্ড দিন।").pipe(
    z.coerce.number<string>().nonnegative("রিওয়ার্ড শূন্য বা তার বেশি হতে হবে।"),
  ),
  deadlineAt: z.string().trim().pipe(z.iso.date("সঠিক শেষ তারিখ দিন।")),
  image: z.string().trim().pipe(z.union([imageLink, z.literal("")], { error: "সঠিক ছবির লিংক দিন।" })),
  status: z.string().trim().min(1, "স্ট্যাটাস নির্বাচন করুন।"),
});
const workUpdate = workFields.extend({
  description: z.string().trim().min(1, "বিদ্যমান বর্ণনা বদলাতে নতুন বর্ণনা লিখুন।"),
  instructions: z.string().trim().min(1, "বিদ্যমান নির্দেশনা বদলাতে নতুন নির্দেশনা লিখুন।"),
  image: z.string().trim().min(1, "বিদ্যমান ছবি বদলাতে নতুন লিংক দিন।").pipe(imageLink),
}).partial();

type ActionResult = { success: true } | { success: false; message: string };

function responseError(status: number, fallback: string): ActionResult {
  if (status === 404) return { success: false, message: "কাজটি পাওয়া যায়নি। তালিকাটি আবার দেখুন।" };
  if (status === 401 || status === 403) return { success: false, message: "কাজ ব্যবস্থাপনার অনুমতি পাওয়া যায়নি।" };
  if (status === 400) return { success: false, message: "কাজের তথ্য যাচাই করুন।" };
  return { success: false, message: fallback };
}

export async function saveWork(id: string | null, formData: FormData): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (id !== null && !objectId.test(id)) return responseError(404, "");

  const input = (id ? workUpdate : workFields).safeParse(Object.fromEntries(formData));
  if (!input.success) return { success: false, message: input.error.issues[0]?.message ?? "কাজের তথ্য যাচাই করুন।" };
  if (id && Object.keys(input.data).length === 0) return { success: true };

  const fallback = "কাজ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।";
  const { deadlineAt, image, ...fields } = input.data;
  const body = JSON.stringify({
    ...fields,
    ...(deadlineAt ? { deadlineAt: `${deadlineAt}T23:59:59.999+06:00` } : {}),
    ...(image ? { image } : {}),
  });

  try {
    const response = await workRequest(accessToken, { id: id ?? undefined, method: id ? "PATCH" : "POST", body });
    if (!response.ok) return responseError(response.status, fallback);
    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return { success: false, message: fallback };
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/works");
  return { success: true };
}

export async function archiveWork(id: string): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (!objectId.test(id)) return responseError(404, "");

  const fallback = "কাজ আর্কাইভ করা যায়নি। আবার চেষ্টা করুন।";
  try {
    const response = await workRequest(accessToken, { id, method: "DELETE" });
    if (!response.ok) return responseError(response.status, fallback);
    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return { success: false, message: fallback };
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/works");
  return { success: true };
}
