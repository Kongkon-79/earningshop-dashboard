import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const packageId = z.string().regex(/^[0-9a-f]{24}$/i);
export const packageStatus = z.enum(["active", "inactive"]);
export const purchaseFilter = z.enum(["pending", "active", "rejected", "all"]);

const packageRecord = z.object({
  _id: packageId,
  name: z.string(),
  description: z.string().nullish(),
  price: z.number(),
  generationCount: z.number(),
  perGeneration: z.number(),
  referralBonus: z.number().nullish(),
  subAdminBonus: z.number().nullish(),
  status: packageStatus,
});

const purchaseRecord = z.object({
  _id: packageId,
  packageName: z.string(),
  amount: z.number(),
  paymentMethod: z.enum(["bkash", "nagad", "rocket", "cod"]),
  senderPhone: z.string().nullish(),
  transactionId: z.string().nullish(),
  note: z.string().nullish(),
  status: z.enum(["pending", "active", "rejected"]),
  userId: z.union([
    z.object({ fullName: z.string().nullish(), email: z.string().nullish() }),
    packageId,
  ]).nullish(),
  createdAt: z.string().nullish(),
  rejectionNote: z.string().nullish(),
});

const packageList = z.object({
  success: z.literal(true),
  meta: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    count: z.number().int().nonnegative(),
  }),
  data: z.array(packageRecord),
});

const purchaseList = z.object({
  success: z.literal(true),
  data: z.array(purchaseRecord),
});

export type PackageRecord = z.infer<typeof packageRecord>;
export type PackagePurchase = z.infer<typeof purchaseRecord>;
export type PackagePageMeta = z.infer<typeof packageList>["meta"];
export type PurchaseFilter = z.infer<typeof purchaseFilter>;

export type PackageApiResult<T> = { ok: true; value: T } | { ok: false; status: number };

type PackageRequestOptions = {
  query?: URLSearchParams;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: Record<string, unknown>;
};

export const packagePageSize = 8;

export async function requestPackageApi<T>(
  accessToken: string,
  path: string,
  schema: z.ZodType<T>,
  { query, method = "GET", body }: PackageRequestOptions = {},
): Promise<PackageApiResult<T>> {
  try {
    const response = await fetch(backendApiUrl(path, query), {
      method,
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + accessToken,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) return { ok: false, status: response.status };
    const result = schema.safeParse(await response.json());
    return result.success ? { ok: true, value: result.data } : { ok: false, status: 502 };
  } catch {
    return { ok: false, status: 503 };
  }
}

export function getPackages(accessToken: string, page: number) {
  return requestPackageApi(accessToken, "/package", packageList, {
    query: new URLSearchParams({ page: String(page), limit: String(packagePageSize) }),
  });
}

export function getPackagePurchases(accessToken: string, status: PurchaseFilter) {
  return requestPackageApi(accessToken, "/package/purchases", purchaseList, {
    query: new URLSearchParams({ status }),
  });
}
