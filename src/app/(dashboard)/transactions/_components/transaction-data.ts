import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

const ledgerTypes = [
  "task_reward", "generation_commission", "withdrawal", "adjustment",
  "referral_income", "subadmin_income", "reselling_income", "other_work_income",
  "purchase_reward", "order_payment", "order_refund",
] as const;
export const transactionTypes = ["all", ...ledgerTypes] as const;
export const transactionType = z.enum(transactionTypes);
export const transactionsPerPage = 15;

const transaction = z.object({
  _id: z.string().min(1),
  userId: z.string().min(1),
  type: z.enum(ledgerTypes),
  source: z.enum(["main", "token", "work"]).nullish(),
  amount: z.number().finite(),
  createdAt: z.string().nullish(),
  level: z.number().int().nullish(),
  status: z.string().nullish(),
  serviceCharge: z.number().nullish(),
  netAmount: z.number().nullish(),
  adjustmentType: z.enum(["credit", "debit"]).nullish(),
  note: z.string().nullish(),
  user: z.object({
    fullName: z.string().nullish(),
    email: z.string().nullish(),
  }).nullish(),
});

const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    data: z.array(transaction),
    meta: z.object({
      total: z.number().int().nonnegative(),
      page: z.number().int().positive(),
      limit: z.number().int().positive(),
    }),
  }),
});

export type WalletTransaction = z.infer<typeof transaction>;
export type TransactionFilter = z.infer<typeof transactionType>;

export async function getAdminTransactions(
  accessToken: string,
  { page, type, userId }: { page: number; type: TransactionFilter; userId: string },
) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(transactionsPerPage),
    type,
  });
  if (userId) query.set("userId", userId);

  try {
    const response = await fetch(backendApiUrl("/wallet/transactions/all", query), {
      headers: { Authorization: "Bearer " + accessToken },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { ok: false as const, status: response.status };
    const parsed = responseSchema.safeParse(await response.json());
    return parsed.success
      ? { ok: true as const, items: parsed.data.data.data, meta: parsed.data.data.meta }
      : { ok: false as const, status: 502 };
  } catch {
    return { ok: false as const, status: 502 };
  }
}
