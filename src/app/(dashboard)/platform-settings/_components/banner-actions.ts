"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";

const id = z.string().regex(/^[0-9a-f]{24}$/i);
const maxBytes = 4 * 1024 * 1024;
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
type Result = { success: true } | { success: false; message: string };

const messages: Record<number, string> = {
  400: "তথ্য যাচাই করুন।",
  401: "সেশন শেষ হয়েছে। আবার লগইন করুন।",
  403: "settings.manage অনুমতি প্রয়োজন।",
  404: "ব্যানারটি পাওয়া যায়নি।",
};

/** Copies heading/description/placement/image from the form; image is optional on edit. */
function bannerBody(form: FormData, requireImage: boolean): FormData | string {
  const body = new FormData();
  for (const field of ["heading", "description"] as const) {
    const value = form.get(field);
    if (typeof value === "string") {
      if (value.length > (field === "heading" ? 150 : 500)) return "লেখা খুব বড় হয়ে গেছে।";
      body.append(field, value.trim());
    }
  }
  const placement = form.get("placement");
  if (placement !== null) {
    if (placement !== "home" && placement !== "dashboard" && placement !== "both") return "কোথায় দেখাবে বেছে নিন।";
    body.append("placement", placement);
  }
  const image = form.get("image");
  const hasImage = image instanceof File && image.size > 0;
  if (requireImage && !hasImage) return "একটি ছবি বেছে নিন।";
  if (hasImage) {
    if (image.size > maxBytes) return "ছবি সর্বোচ্চ ৪ MB হতে পারে।";
    if (!imageTypes.includes(image.type)) return "JPG, PNG বা WEBP ছবি দিন।";
    body.append("image", image);
  }
  return body;
}

async function send(path: string, method: "POST" | "PATCH" | "DELETE", body?: FormData): Promise<Result> {
  const { accessToken } = await getDashboardUser();
  try {
    const response = await fetch(backendApiUrl(path), {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) return { success: false, message: messages[response.status] ?? "সংরক্ষণ করা যায়নি।" };
    revalidatePath("/platform-settings");
    return { success: true };
  } catch {
    return { success: false, message: "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" };
  }
}

export async function createBanner(form: FormData): Promise<Result> {
  const body = bannerBody(form, true);
  if (typeof body === "string") return { success: false, message: body };
  return send("/banner", "POST", body);
}

export async function updateBanner(bannerId: string, form: FormData): Promise<Result> {
  if (!id.safeParse(bannerId).success) return { success: false, message: messages[400] };
  const body = bannerBody(form, false);
  if (typeof body === "string") return { success: false, message: body };
  return send(`/banner/${bannerId}`, "PATCH", body);
}

export async function deleteBanner(bannerId: string): Promise<Result> {
  if (!id.safeParse(bannerId).success) return { success: false, message: messages[400] };
  return send(`/banner/${bannerId}`, "DELETE");
}
