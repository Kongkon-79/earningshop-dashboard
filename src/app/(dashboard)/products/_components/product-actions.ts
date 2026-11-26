"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { getProductImages, productRequest } from "./product-data";
import { validateProductImage } from "./product-image";

const objectId = /^[a-f0-9]{24}$/i;
const productForm = z.object({
  name: z.string().trim().min(1, "প্রোডাক্টের নাম দিন।").max(160, "নাম ১৬০ অক্ষরের মধ্যে রাখুন।"),
  description: z.string().trim().max(3000, "বর্ণনা ৩০০০ অক্ষরের মধ্যে রাখুন।"),
  price: z.string().trim().min(1, "দাম দিন।").pipe(z.coerce.number<string>().nonnegative("দাম শূন্য বা তার বেশি হতে হবে।")),
  category: z.string().trim().min(1, "ক্যাটাগরি দিন।").max(120, "ক্যাটাগরি ১২০ অক্ষরের মধ্যে রাখুন।"),
  status: z.string().trim().min(1, "স্ট্যাটাস নির্বাচন করুন।"),
});

type ActionResult = { success: true } | { success: false; message: string };

function responseError(status: number, fallback: string): ActionResult {
  if (status === 404) return { success: false, message: "প্রোডাক্টটি পাওয়া যায়নি।" };
  if (status === 401 || status === 403) return { success: false, message: "প্রোডাক্ট বদলানোর অনুমতি পাওয়া যায়নি।" };
  return { success: false, message: fallback };
}

export async function saveProduct(id: string | null, formData: FormData): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (id !== null && !objectId.test(id)) return responseError(404, "");

  const input = productForm.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    price: formData.get("price"),
    category: formData.get("category"),
    status: formData.get("status"),
  });
  if (!input.success) {
    return { success: false, message: input.error.issues[0]?.message ?? "প্রোডাক্টের তথ্য যাচাই করুন।" };
  }

  const image = formData.get("image");
  if (typeof image === "string") {
    return { success: false, message: "একটি ছবির ফাইল বেছে নিন।" };
  }
  if (image) {
    const message = validateProductImage(image);
    if (message) return { success: false, message };
  }

  const { name, description, category, price, status } = input.data;
  const fields = { name, discription: description, catagory: category, price, status };
  const removals = new Set(formData.getAll("removeImage").filter((entry): entry is string => typeof entry === "string"));
  const fallback = "প্রোডাক্ট সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।";

  try {
    let body: FormData | (typeof fields & { image: string[] });
    if (id && !image && removals.size) {
      const currentImages = await getProductImages(accessToken, id);
      if (!currentImages) {
        return { success: false, message: "বর্তমান ছবির তথ্য পাওয়া যায়নি। আবার চেষ্টা করুন।" };
      }
      body = { ...fields, image: currentImages.filter((source) => !removals.has(source)) };
    } else {
      body = new FormData();
      for (const [key, value] of Object.entries(fields)) body.set(key, String(value));
      if (image) body.set("image", image, image.name);
    }
    const response = await productRequest(id ? `/product/${id}` : "/product", accessToken, {
      method: id ? "PATCH" : "POST",
      body,
    });
    if (!response.ok) return responseError(response.status, fallback);

    const result: { success?: boolean } | null = await response.json().catch(() => null);
    if (result?.success !== true) return { success: false, message: fallback };
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/products");
  return { success: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (!objectId.test(id)) return responseError(404, "");

  const fallback = "প্রোডাক্ট মুছে ফেলা যায়নি। আবার চেষ্টা করুন।";
  try {
    const response = await productRequest(`/product/${id}`, accessToken, { method: "DELETE" });
    if (!response.ok) return responseError(response.status, fallback);
  } catch {
    return { success: false, message: fallback };
  }

  revalidatePath("/products");
  return { success: true };
}
