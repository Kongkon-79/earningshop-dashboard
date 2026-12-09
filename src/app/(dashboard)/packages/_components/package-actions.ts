"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { packageId, packageStatus, requestPackageApi } from "./package-data";

const numberInput = z.string().trim().min(1).transform(Number);
const packageInput = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim(),
  price: numberInput.pipe(z.number().min(0.01).multipleOf(0.01)),
  generationCount: numberInput.pipe(z.number().int().min(0).max(5)),
  perGeneration: numberInput.pipe(z.number().nonnegative().multipleOf(0.01)),
  referralBonus: numberInput.pipe(z.number().nonnegative().multipleOf(0.01)),
  subAdminBonus: numberInput.pipe(z.number().nonnegative().multipleOf(0.01)),
  status: packageStatus,
}).refine(
  (p) => p.referralBonus + p.generationCount * p.perGeneration + p.subAdminBonus <= p.price + 1e-9,
  { message: "distribution" },
);

const savedPackage = z.object({
  success: z.literal(true),
  data: z.object({ _id: packageId, status: z.enum(["active", "inactive", "rejected"]) }),
});
const deletedPackage = z.object({ success: z.literal(true), data: z.object({ _id: packageId }) });

export type PackageActionResult =
  | { success: true; message: string }
  | { success: false; message: string; stale?: boolean };

type PackageMutation = {
  path: string;
  method: "POST" | "PATCH";
  id: string | null;
  status: z.infer<typeof savedPackage>["data"]["status"];
  body?: Record<string, unknown>;
  successMessage: string;
};

async function mutatePackage({ path, method, id, status, body, successMessage }: PackageMutation): Promise<PackageActionResult> {
  const { accessToken } = await getDashboardUser();
  const response = await requestPackageApi(accessToken, path, savedPackage, { method, body });
  if (!response.ok) {
    switch (response.status) {
      case 400: return { success: false, message: "দেওয়া তথ্য যাচাই করে আবার চেষ্টা করুন।" };
      case 401: return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
      case 403: return { success: false, message: "প্যাকেজ পরিচালনা করতে packages.manage অনুমতি প্রয়োজন।" };
      case 404:
      case 409: return { success: false, stale: true, message: "রেকর্ডটির অবস্থা বদলেছে। তালিকা হালনাগাদ করা হয়েছে।" };
    }
  } else if ((!id || response.value.data._id.toLowerCase() === id.toLowerCase()) && response.value.data.status === status) {
    revalidatePath("/packages");
    return { success: true, message: successMessage };
  }
  return { success: false, message: "পরিবর্তনের ফল নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে তালিকাটি দেখুন।" };
}

export async function savePackage(id: string | null, form: FormData): Promise<PackageActionResult> {
  const parsed = packageInput.safeParse(form instanceof FormData ? Object.fromEntries(form) : null);
  if ((id !== null && !packageId.safeParse(id).success) || !parsed.success) {
    return { success: false, message: "নাম, মূল্য ও জেনারেশন কমিশনের তথ্য যাচাই করুন। জেনারেশন সংখ্যা ০ থেকে ৫ হতে পারে। রেফার + জেনারেশন + সাব-অ্যাডমিন বোনাস প্যাকেজ মূল্যের বেশি হতে পারবে না।" };
  }

  return mutatePackage({
    path: id ? `/package/${id}` : "/package",
    method: id ? "PATCH" : "POST",
    id,
    status: parsed.data.status,
    body: parsed.data,
    successMessage: id ? "প্যাকেজ হালনাগাদ হয়েছে।" : "নতুন প্যাকেজ তৈরি হয়েছে।",
  });
}

export async function changePackageStatus(id: string, status: "active" | "inactive"): Promise<PackageActionResult> {
  if (!packageId.safeParse(id).success || !packageStatus.safeParse(status).success) {
    return { success: false, message: "প্যাকেজ ও স্ট্যাটাস যাচাই করুন।" };
  }

  return mutatePackage({
    path: `/package/${id}`,
    method: "PATCH",
    id,
    status,
    body: { status },
    successMessage: status === "active" ? "প্যাকেজ সক্রিয় হয়েছে।" : "প্যাকেজ নিষ্ক্রিয় হয়েছে।",
  });
}

export async function deletePackageRecord(id: string): Promise<PackageActionResult> {
  if (!packageId.safeParse(id).success) return { success: false, message: "প্যাকেজের আইডি সঠিক নয়।" };

  const { accessToken } = await getDashboardUser();
  const response = await requestPackageApi(accessToken, `/package/${id}`, deletedPackage, { method: "DELETE" });
  if (!response.ok) {
    switch (response.status) {
      case 400: return { success: false, message: "প্যাকেজের আইডি সঠিক নয়।" };
      case 401: return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
      case 403: return { success: false, message: "প্যাকেজ মুছতে packages.manage অনুমতি প্রয়োজন।" };
      case 404: return { success: false, stale: true, message: "প্যাকেজটি আর পাওয়া যাচ্ছে না। তালিকা হালনাগাদ করা হয়েছে।" };
    }
  } else if (response.value.data._id.toLowerCase() === id.toLowerCase()) {
    revalidatePath("/packages");
    return { success: true, message: "প্যাকেজ মুছে ফেলা হয়েছে।" };
  }
  return { success: false, message: "মোছার ফল নিশ্চিত করা যায়নি। তালিকা আবার দেখে নিন।" };
}

export async function reviewPackagePurchase(
  id: string,
  decision: "approve" | "reject",
  form: FormData,
): Promise<PackageActionResult> {
  const note = z.string().trim().max(500).safeParse(form instanceof FormData ? form.get("note") ?? "" : null);
  if (!packageId.safeParse(id).success || (decision !== "approve" && decision !== "reject") || !note.success) {
    return { success: false, message: "পারচেজের তথ্য যাচাই করুন। প্রত্যাখ্যানের কারণ সর্বোচ্চ ৫০০ অক্ষর হতে পারে।" };
  }

  const approved = decision === "approve";
  return mutatePackage({
    path: `/package/purchases/${id}/${decision}`,
    method: "PATCH",
    id,
    status: approved ? "active" : "rejected",
    body: approved ? undefined : { note: note.data },
    successMessage: approved ? "পেমেন্ট যাচাই হয়েছে। পারচেজ সক্রিয় করা হয়েছে।" : "পারচেজ প্রত্যাখ্যান করা হয়েছে।",
  });
}
