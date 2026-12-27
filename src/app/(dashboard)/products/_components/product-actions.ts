"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { getManagedProduct, productRequest, type ManagedProduct } from "./product-data";
import { validateProductImages } from "./product-image";

const objectId = /^[a-f0-9]{24}$/i;
const productForm = z.strictObject({
  name: z.string().trim().min(1, "প্রোডাক্টের নাম দিন।").max(160, "নাম ১৬০ অক্ষরের মধ্যে রাখুন।"),
  description: z.string().trim().max(3000, "বর্ণনা ৩০০০ অক্ষরের মধ্যে রাখুন।"),
  originalPrice: z.string().trim().min(1, "মূল দাম দিন।").pipe(z.coerce.number<string>().nonnegative("মূল দাম শূন্য বা তার বেশি হতে হবে।")),
  discountPrice: z.string().trim().min(1, "বিক্রয়মূল্য দিন।").pipe(z.coerce.number<string>().nonnegative("বিক্রয়মূল্য শূন্য বা তার বেশি হতে হবে।")),
  purchasePrice: z.string().trim().transform((value) => value === "" ? null : Number(value)).pipe(
    z.number().nonnegative("ক্রয় মূল্য শূন্য বা তার বেশি হতে হবে।").max(10_000_000).nullable(),
  ).optional(),
  rewardTokens: z.string().trim().transform((value) => value === "" ? 0 : Number(value)).pipe(
    z.number().nonnegative("শপিং টোকেন শূন্য বা তার বেশি হতে হবে।").max(10_000_000),
  ).optional(),
  tokenPrice: z.string().trim().transform((value) => value === "" ? null : Number(value)).pipe(
    z.number().int("টোকেন মূল্য পূর্ণসংখ্যা হতে হবে।").min(1, "টোকেন মূল্য অন্তত ১ হতে হবে।").max(Number.MAX_SAFE_INTEGER).nullable(),
  ).optional(),
  productCode: z.string().trim().max(60, "প্রোডাক্ট কোড ৬০ অক্ষরের মধ্যে রাখুন।").optional(),
  resellCommission: z.string().trim().transform((value) => value === "" ? 0 : Number(value)).pipe(
    z.number().nonnegative("রিসেলিং কমিশন শূন্য বা তার বেশি হতে হবে।"),
  ).optional(),
  resellCommissionPercent: z.string().trim().transform((value) => value === "" ? 0 : Number(value)).pipe(
    z.number().min(0, "কমিশন % শূন্য বা তার বেশি হতে হবে।").max(100, "কমিশন % ১০০-এর বেশি হতে পারবে না।"),
  ).optional(),
  category: z.string().trim().min(1, "ক্যাটাগরি দিন।").max(120, "ক্যাটাগরি ১২০ অক্ষরের মধ্যে রাখুন।"),
  status: z.string().trim().min(1, "স্ট্যাটাস নির্বাচন করুন।"),
});

const productUpdate = productForm.partial();

type ActionFailure = { success: false; message: string };
type ActionResult = { success: true } | ActionFailure;

function responseError(status: number, fallback: string): ActionFailure {
  if (status === 404) return { success: false, message: "প্রোডাক্টটি পাওয়া যায়নি।" };
  if (status === 401 || status === 403) return { success: false, message: "প্রোডাক্ট বদলানোর অনুমতি পাওয়া যায়নি।" };
  if (status === 400) return { success: false, message: "প্রোডাক্টের দাম, টোকেন ও অন্যান্য তথ্য যাচাই করুন।" };
  return { success: false, message: fallback };
}

export async function loadProduct(id: string): Promise<{ success: true; product: ManagedProduct } | ActionFailure> {
  const { accessToken } = await getDashboardUser();
  if (!objectId.test(id)) return responseError(404, "");
  const result = await getManagedProduct(accessToken, id);
  return result.ok
    ? { success: true, product: result.product }
    : responseError(result.status, "প্রোডাক্টের বিস্তারিত লোড করা যায়নি।");
}

export async function saveProduct(id: string | null, formData: FormData): Promise<ActionResult> {
  const { accessToken } = await getDashboardUser();
  if (id !== null && !objectId.test(id)) return responseError(404, "");

  const data = Object.fromEntries(formData);
  delete data.image;
  delete data.removeImage;
  const input = (id ? productUpdate : productForm).safeParse(data);
  if (!input.success) {
    return { success: false, message: input.error.issues[0]?.message ?? "প্রোডাক্টের তথ্য যাচাই করুন।" };
  }

  const entries = formData.getAll("image");
  const images = entries.filter((entry): entry is File => typeof entry !== "string");
  if (images.length !== entries.length) return { success: false, message: "ছবিগুলো ফাইল হিসেবে বেছে নিন।" };
  const imageError = validateProductImages(images);
  if (imageError) return { success: false, message: imageError };
  const hasImages = images.length > 0;

  const { name, description, category, originalPrice, discountPrice, purchasePrice, rewardTokens, tokenPrice, status, productCode, resellCommission, resellCommissionPercent } = input.data;
  const fields = {
    name,
    ...(productCode !== undefined ? { productCode: productCode.toUpperCase() } : {}),
    ...(resellCommission !== undefined ? { resellCommission } : {}),
    ...(resellCommissionPercent !== undefined ? { resellCommissionPercent } : {}),
    discription: description,
    catagory: category,
    orginalPrice: originalPrice,
    discountPrice,
    ...(purchasePrice !== undefined ? { purchasePrice } : {}),
    rewardTokens,
    tokenPrice,
    status,
  };
  const removals = new Set(formData.getAll("removeImage").filter((entry): entry is string => typeof entry === "string"));
  const fallback = "প্রোডাক্ট সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।";

  if (id && hasImages && tokenPrice === null) {
    return { success: false, message: "টোকেন মূল্য সরানোর পরিবর্তনটি আগে সংরক্ষণ করুন। এরপর নতুন ছবি আপলোড করুন।" };
  }
  if (id && !hasImages && !removals.size && Object.keys(input.data).length === 0) return { success: true };

  try {
    let body: FormData | (typeof fields & { image?: string[] }) = fields;
    if (hasImages) {
      body = new FormData();
      for (const [key, value] of Object.entries(fields)) {
        if (value !== undefined && value !== null) body.set(key, String(value));
      }
      for (const image of images) body.append("image", image, image.name);
    } else if (id && removals.size) {
      const current = await getManagedProduct(accessToken, id);
      if (!current.ok) return responseError(current.status, "বর্তমান ছবির তথ্য পাওয়া যায়নি। আবার চেষ্টা করুন।");
      body = { ...fields, image: current.product.images.filter((source) => !removals.has(source)) };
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
