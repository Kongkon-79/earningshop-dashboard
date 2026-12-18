"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { validateProductImage } from "../../products/_components/product-image";
import { getManagedWork, workRequest, type ManagedWork } from "./work-data";

const objectId = /^[a-f0-9]{24}$/i;
const imageLink = z.url({ protocol: /^https?$/, error: "সঠিক ছবির লিংক দিন।" });
const optionalWorkLink = z.string().trim().pipe(
  z.union([z.url({ protocol: /^https?$/ }), z.literal("")], { error: "সঠিক কাজ বা ভিডিও লিংক দিন।" }),
);
const workFields = z.strictObject({
  title: z.string().trim().min(1, "কাজের নাম দিন।"),
  description: z.string().trim(),
  instructions: z.string().trim(),
  reward: z.string().trim().transform((value) => (value === "" ? "0" : value)).pipe(
    z.coerce.number<string>().nonnegative("রিওয়ার্ড শূন্য বা তার বেশি হতে হবে।"),
  ),
  kind: z.enum(["task", "work"]).optional(),
  // Required for টাস্ক, not used for permanent কাজ (checked in saveWork).
  deadlineAt: z.string().trim().pipe(z.union([z.iso.date(), z.literal("")], { error: "সঠিক শেষ তারিখ দিন।" })).optional(),
  image: z.string().trim().pipe(z.union([imageLink, z.literal("")], { error: "সঠিক ছবির লিংক দিন।" })).optional(),
  url: optionalWorkLink.optional(),
  videoUrl: optionalWorkLink.optional(),
  // Empty = no limit.
  quantity: z.string().trim().regex(/^\d{0,7}$/, "পরিমাণ সঠিক সংখ্যায় দিন।").transform((value) => (value ? Number(value) : 0)).optional(),
  walletNumber: z.string().trim().max(100, "ওয়ালেট নাম্বার সর্বোচ্চ ১০০ অক্ষর।").optional(),
  status: z.string().trim().min(1, "স্ট্যাটাস নির্বাচন করুন।"),
});
const workUpdate = workFields.extend({
  description: z.string().trim().min(1, "বিদ্যমান বর্ণনা বদলাতে নতুন বর্ণনা লিখুন।"),
  instructions: z.string().trim().min(1, "বিদ্যমান নির্দেশনা বদলাতে নতুন নির্দেশনা লিখুন।"),
  image: z.string().trim().min(1, "বিদ্যমান ছবি বদলাতে নতুন লিংক দিন।").pipe(imageLink),
}).partial();

type ActionFailure = { success: false; message: string };
type ActionResult = { success: true } | ActionFailure;
type WorkDetailsResult = { success: true; work: ManagedWork } | ActionFailure;

function responseError(status: number, fallback: string): ActionFailure {
  if (status === 404) return { success: false, message: "কাজটি পাওয়া যায়নি। তালিকাটি আবার দেখুন।" };
  if (status === 401 || status === 403) return { success: false, message: "কাজ ব্যবস্থাপনার অনুমতি পাওয়া যায়নি।" };
  if (status === 400) return { success: false, message: "কাজের তথ্য যাচাই করুন।" };
  return { success: false, message: fallback };
}

export async function loadWork(id: string): Promise<WorkDetailsResult> {
  const { accessToken } = await getDashboardUser();
  if (!objectId.test(id)) return responseError(404, "");
  const details = await getManagedWork(accessToken, id);
  return details.ok
    ? { success: true, work: details.work }
    : responseError(details.status, "কাজের বিস্তারিত লোড করা যায়নি।");
}

export async function saveWork(id: string | null, formData: FormData): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (id !== null && !objectId.test(id)) return responseError(404, "");

  const { imageFile, ...values } = Object.fromEntries(formData);
  if (typeof imageFile === "string") return { success: false, message: "ছবিটি ফাইল হিসেবে বেছে নিন।" };
  const file = imageFile?.size ? imageFile : undefined;
  if (file) {
    const error = validateProductImage(file);
    if (error) return { success: false, message: error };
  }

  if (file) delete values.image;
  const input = (id ? workUpdate : workFields).safeParse(values);
  if (!input.success) return { success: false, message: input.error.issues[0]?.message ?? "কাজের তথ্য যাচাই করুন।" };
  if (id && !file && Object.keys(input.data).length === 0) return { success: true };
  if (!id && input.data.kind !== "work" && !input.data.deadlineAt) {
    return { success: false, message: "টাস্কের শেষ তারিখ দিন।" };
  }

  const fallback = "কাজ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।";
  const { deadlineAt, image, url, videoUrl, ...fields } = input.data;
  const changes = {
    ...fields,
    ...(deadlineAt ? { deadlineAt: deadlineAt + "T23:59:59.999+06:00" } : {}),
    ...(image && !file ? { image } : {}),
    ...(url != null && (id || url) ? { url: url || null } : {}),
    ...(videoUrl != null && (id || videoUrl) ? { videoUrl: videoUrl || null } : {}),
  };

  let body: string | FormData = JSON.stringify(changes);
  if (file) {
    if (changes.url === null || changes.videoUrl === null) {
      return { success: false, message: "লিংক সরানোর পরিবর্তনটি আগে সংরক্ষণ করুন। এরপর ছবি আপলোড করুন।" };
    }
    body = new FormData();
    for (const [key, value] of Object.entries(changes)) body.set(key, String(value));
    body.set("image", file);
  }

  try {
    const response = await workRequest(accessToken, { id: id ?? undefined, method: id ? "PATCH" : "POST", body });
    if (!response.ok) return responseError(response.status, fallback);
    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return { success: false, message: fallback };
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/works");
  revalidatePath("/permanent-works");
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
  revalidatePath("/permanent-works");
  return { success: true };
}
