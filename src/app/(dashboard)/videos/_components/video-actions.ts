"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { getManagedVideo, videoRequest, type ManagedVideo } from "./video-data";

const objectId = /^[a-f0-9]{24}$/i;
const videoLink = z.url({ protocol: /^https?$/, error: "সঠিক YouTube বা ভিডিও লিংক দিন।" });
const thumbnailLink = z.url({ protocol: /^https?$/, error: "সঠিক থাম্বনেইল লিংক দিন।" });
const videoFields = z.strictObject({
  title: z.string().trim().min(1, "ভিডিওর নাম দিন।"),
  description: z.string().trim(),
  videoUrl: z.string().trim().pipe(videoLink),
  thumbnailUrl: z.string().trim().pipe(z.union([thumbnailLink, z.literal("")], { error: "সঠিক থাম্বনেইল লিংক দিন।" })),
  status: z.string().trim().min(1, "স্ট্যাটাস নির্বাচন করুন।"),
});
const videoUpdate = videoFields.partial();

type ActionResult = { success: true } | { success: false; message: string };

function responseError(status: number, fallback: string): Extract<ActionResult, { success: false }> {
  if (status === 404) return { success: false, message: "ভিডিওটি পাওয়া যায়নি। তালিকাটি আবার দেখুন।" };
  if (status === 401 || status === 403) return { success: false, message: "ভিডিও ব্যবস্থাপনার অনুমতি পাওয়া যায়নি।" };
  if (status === 400) return { success: false, message: "ভিডিওর তথ্য ও লিংকগুলো যাচাই করুন।" };
  return { success: false, message: fallback };
}

export async function loadVideo(id: string): Promise<
  { success: true; video: ManagedVideo } | Extract<ActionResult, { success: false }>
> {
  const { accessToken } = await getDashboardUser();
  if (typeof id !== "string" || !objectId.test(id)) return responseError(404, "");

  const result = await getManagedVideo(accessToken, id);
  return result.ok
    ? { success: true, video: result.video }
    : responseError(result.status, "ভিডিওর বিস্তারিত লোড করা যায়নি।");
}

export async function saveVideo(id: string | null, formData: FormData): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (id !== null && !objectId.test(id)) return responseError(404, "");

  const schema = id ? videoUpdate : videoFields;
  const input = schema.safeParse(Object.fromEntries(formData));
  if (!input.success) {
    return { success: false, message: input.error.issues[0]?.message ?? "ভিডিওর তথ্য যাচাই করুন।" };
  }
  if (id && Object.keys(input.data).length === 0) return { success: true };

  const fallback = "ভিডিও সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।";
  try {
    let body: FormData | string;
    if (id) {
      body = JSON.stringify({
        ...input.data,
        description: input.data.description === "" ? null : input.data.description,
        thumbnailUrl: input.data.thumbnailUrl === "" ? null : input.data.thumbnailUrl,
      });
    } else {
      body = new FormData();
      for (const [key, value] of Object.entries(input.data)) {
        if (value !== undefined && (key !== "thumbnailUrl" || value)) body.set(key, value);
      }
    }

    const response = await videoRequest(accessToken, { id: id ?? undefined, method: id ? "PATCH" : "POST", body });
    if (!response.ok) return responseError(response.status, fallback);
    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return { success: false, message: fallback };
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/videos");
  return { success: true };
}

export async function deleteVideo(id: string): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (!objectId.test(id)) return responseError(404, "");

  const fallback = "ভিডিও মুছে ফেলা যায়নি। আবার চেষ্টা করুন।";
  try {
    const response = await videoRequest(accessToken, { id, method: "DELETE" });
    if (!response.ok) return responseError(response.status, fallback);
    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return { success: false, message: fallback };
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/videos");
  return { success: true };
}
