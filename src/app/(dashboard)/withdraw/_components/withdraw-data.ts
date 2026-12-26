import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const withdrawalPath = "/wallet/withdrawals";
export const withdrawalsPerPage = 10;
export const withdrawalId = z.string().regex(/^[a-f0-9]{24}$/i);
const withdrawalStatus = z.enum(["pending", "paid", "rejected"]);

const withdrawalRecord = z.object({
  _id: withdrawalId,
  userId: withdrawalId,
  amount: z.number().positive(),
  serviceChargeRate: z.number().nonnegative().nullish(),
  serviceCharge: z.number().nonnegative().nullish(),
  netAmount: z.number().nonnegative().nullish(),
  paymentMethod: z.enum(["hand_cash", "bkash", "nagad", "rocket", "mobile_recharge"]),
  phoneNumber: z.string(),
  source: z.enum(["main", "token", "work"]).nullish(),
  status: withdrawalStatus,
  paymentReference: z.string().nullish(),
  note: z.string().nullish(),
  createdAt: z.string().nullish(),
});

const withdrawalList = z.object({
  success: z.literal(true),
  data: z.array(withdrawalRecord),
  meta: z.object({
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
  }),
});

const userNameResponse = z.object({
  success: z.literal(true),
  data: z.object({ _id: withdrawalId, fullName: z.string().trim().min(1) }),
});

export type Withdrawal = z.infer<typeof withdrawalRecord>;
export type WithdrawalFilter = Withdrawal["status"] | "all";

export function readWithdrawalFilter(value: unknown): WithdrawalFilter {
  return withdrawalStatus.safeParse(value).data ?? "all";
}

type RequestOptions = {
  query?: URLSearchParams;
  body?: { paymentReference: string } | { note?: string };
};

export function withdrawalRequest(accessToken: string, path: string, { query, body }: RequestOptions = {}) {
  return fetch(backendApiUrl(path, query), {
    method: body ? "PATCH" : "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(body ? 15000 : 8000),
  });
}

export async function getAdminWithdrawals(accessToken: string, page: number, status: WithdrawalFilter, limit = withdrawalsPerPage) {
  try {
    const query = new URLSearchParams({ status, page: String(page), limit: String(limit) });
    const response = await withdrawalRequest(accessToken, withdrawalPath, { query });
    if (!response.ok) return { ok: false as const, status: response.status };

    const result = withdrawalList.safeParse(await response.json());
    return result.success
      ? { ok: true as const, data: result.data.data, meta: result.data.meta }
      : { ok: false as const, status: 502 };
  } catch {
    return { ok: false as const, status: 502 };
  }
}

export async function getWithdrawerNames(accessToken: string, withdrawals: Withdrawal[]) {
  const ids = new Set(withdrawals.map(({ userId }) => userId));
  const names = new Map<string, string>();

  await Promise.allSettled(Array.from(ids, async (id) => {
    const response = await fetch(backendApiUrl(`/user/${id}`), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return;

    const user = userNameResponse.safeParse(await response.json());
    if (user.success && user.data.data._id.toLowerCase() === id.toLowerCase()) {
      names.set(id, user.data.data.fullName);
    }
  }));

  return names;
}
