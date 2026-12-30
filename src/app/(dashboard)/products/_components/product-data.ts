import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const productsPerPage = 12;

const profitRecord = z.object({
  purchasePrice: z.number().nullable(),
  salePrice: z.number().nullable(),
  profit: z.number().nullable(),
  tokenValue: z.number(),
  tokenFromRate: z.boolean(),
  resellCommission: z.number(),
  resellFromRate: z.boolean().optional(),
  netProfit: z.number().nullable(),
});

export type ProductProfit = z.infer<typeof profitRecord>;

const productRecord = z.object({
  _id: z.string(),
  name: z.string(),
  discription: z.string().nullish(),
  catagory: z.string().nullish(),
  price: z.number().nullish(),
  orginalPrice: z.number().nullish(),
  discountPrice: z.number().nullish(),
  purchasePrice: z.number().nullish(),
  profit: profitRecord.nullish(),
  rewardTokens: z.number().nullish(),
  tokenPrice: z.number().nullish(),
  productCode: z.string().nullish(),
  resellCommission: z.number().nullish(),
  image: z.array(z.string()).nullish(),
  status: z.string().nullish(),
}).transform((product) => ({
  id: product._id,
  name: product.name,
  description: product.discription ?? "",
  category: product.catagory ?? "",
  originalPrice: product.orginalPrice ?? product.price ?? product.discountPrice ?? null,
  discountPrice: product.discountPrice ?? product.orginalPrice ?? product.price ?? null,
  purchasePrice: product.purchasePrice ?? null,
  profit: product.profit ?? null,
  rewardTokens: product.rewardTokens ?? 0,
  tokenPrice: product.tokenPrice ?? null,
  productCode: product.productCode ?? "",
  resellCommission: product.resellCommission ?? 0,
  images: product.image ?? [],
  status: product.status ?? "active",
}));

export type ManagedProduct = z.infer<typeof productRecord>;

const productList = z.object({
  success: z.literal(true),
  data: z.array(productRecord),
  meta: z.object({
    total: z.number().int().nonnegative(),
    purchaseRewardRate: z.number().nonnegative().optional(),
    resellCommissionRate: z.number().nonnegative().optional(),
  }),
});

export function productRequest(path: string, accessToken: string, options?: {
  method?: "POST" | "PATCH" | "DELETE";
  query?: URLSearchParams;
  body?: FormData | Record<string, string | number | string[] | null | undefined>;
}) {
  const body = options?.body;
  const json = body !== undefined && !(body instanceof FormData);
  return fetch(backendApiUrl(path, options?.query), {
    method: options?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(json ? { "Content-Type": "application/json" } : {}),
    },
    body: json ? JSON.stringify(body) : body instanceof FormData ? body : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(body instanceof FormData ? 25000 : 12000),
  });
}

const productDetail = z.object({ success: z.literal(true), data: productRecord });

export async function getManagedProduct(accessToken: string, id: string) {
  try {
    const response = await productRequest(`/product/admin/${id}`, accessToken);
    if (!response.ok) return { ok: false as const, status: response.status };

    const { data } = productDetail.parse(await response.json());
    if (data.id.toLowerCase() !== id.toLowerCase()) return { ok: false as const, status: 502 };
    return { ok: true as const, product: data };
  } catch {
    return { ok: false as const, status: 502 };
  }
}

export async function getProducts(accessToken: string, page: number) {
  try {
    const query = new URLSearchParams({ page: String(page), limit: String(productsPerPage) });
    const response = await productRequest("/product/admin/list", accessToken, { query });
    if (!response.ok) return null;

    const parsed = productList.safeParse(await response.json());
    return parsed.success
      ? {
        products: parsed.data.data,
        total: parsed.data.meta.total,
        purchaseRewardRate: parsed.data.meta.purchaseRewardRate ?? 0,
        resellCommissionRate: parsed.data.meta.resellCommissionRate ?? 0,
      }
      : null;
  } catch {
    return null;
  }
}
