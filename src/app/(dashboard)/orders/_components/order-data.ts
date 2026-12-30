import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const orderId = z.string().regex(/^[a-f0-9]{24}$/i);
const orderStatus = z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]);
export type OrderStatus = z.infer<typeof orderStatus>;
export type OrderFilter = OrderStatus | "all";
export type OrderAction = "approve" | "ship" | "deliver" | "cancel";
export const ordersPerPage = 12;

const orderRecord = z.object({
  _id: orderId,
  userId: z.string().nullish(),
  orderStatus,
  paymentMethod: z.enum(["bkash", "nagad", "rocket", "cod", "token"]),
  paymentStatus: z.enum(["pending", "verified", "refunded"]),
  customerName: z.string(),
  email: z.string(),
  phoneNumber: z.string(),
  deliveryAddress: z.string(),
  note: z.string().nullish(),
  deliveryZone: z.enum(["inside_dhaka", "outside_dhaka"]).nullish(),
  deliveryCharge: z.number().nonnegative().default(0),
  totalPrice: z.number().nonnegative(),
  tokensSpent: z.number().int().nonnegative().default(0),
  rewardTokens: z.number().int().nonnegative().default(0),
  walletAmountUsed: z.number().nonnegative().default(0),
  walletServiceCharge: z.number().nonnegative().default(0),
  walletCredit: z.number().nonnegative().default(0),
  purchaseReward: z.number().nonnegative().default(0),
  senderPhone: z.string().nullish(),
  transactionId: z.string().nullish(),
  expectedDeliveryDate: z.string().nullish(),
  createdAt: z.string().nullish(),
  items: z.array(z.object({
    name: z.string(),
    quantity: z.number().int().positive(),
    unitPrice: z.number().nonnegative(),
    unitTokenPrice: z.number().int().positive().nullish(),
  })),
});
export type AdminOrder = z.infer<typeof orderRecord>;

const listEnvelope = z.object({
  success: z.literal(true),
  data: z.array(orderRecord),
  meta: z.object({ total: z.number().int().nonnegative() }),
});
const detailEnvelope = z.object({ success: z.literal(true), data: orderRecord });

export function orderRequest(accessToken: string, path: string, options?: {
  query?: URLSearchParams;
  method?: "PATCH";
  body?: { expectedDeliveryDate?: string; cashCollected?: boolean };
}) {
  return fetch(backendApiUrl(path, options?.query), {
    method: options?.method ?? "GET",
    headers: {
      Authorization: "Bearer " + accessToken,
      ...(options?.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(options?.method ? 20000 : 8000),
  });
}

export function readOrderFilter(value: unknown): OrderFilter {
  const result = orderStatus.safeParse(value);
  return result.success ? result.data : "all";
}

async function readOrders<T>(accessToken: string, path: string, schema: z.ZodType<T>, query?: URLSearchParams) {
  try {
    const response = await orderRequest(accessToken, path, { query });
    if (!response.ok) return { ok: false as const, status: response.status };
    return { ok: true as const, result: schema.parse(await response.json()) };
  } catch {
    return { ok: false as const, status: 502 };
  }
}

export function getAdminOrders(accessToken: string, page: number, filter: OrderFilter) {
  const query = new URLSearchParams({ page: String(page), limit: String(ordersPerPage) });
  if (filter !== "all") query.set("status", filter);
  return readOrders(accessToken, "/order", listEnvelope, query);
}

export async function getAdminOrder(accessToken: string, id: string) {
  if (!orderId.safeParse(id).success) return { ok: false as const, status: 404 };
  const result = await readOrders(accessToken, `/order/${id}`, detailEnvelope);
  if (result.ok && result.result.data._id.toLowerCase() !== id.toLowerCase()) return { ok: false as const, status: 502 };
  return result;
}
