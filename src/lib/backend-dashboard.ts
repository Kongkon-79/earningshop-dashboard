import { z } from "zod";
import { backendApiUrl } from "./backend-url";

const count = z.number().int().nonnegative();
const report = z.object({
  currency: z.literal("BDT"),
  balance: z.number(),
  approvedSubmissions: count,
  paidWithdrawalCount: count,
  taskRewards: z.number(),
  generationCommission: z.number(),
  pendingWithdrawals: z.number().nonnegative(),
  paidWithdrawals: z.number().nonnegative(),
  verifiedOrderPayments: z.number().nonnegative(),
  verifiedPackagePayments: z.number().nonnegative(),
  referralBonus: z.number().nonnegative().optional(),
  adjustmentCredits: z.number().nonnegative().optional(),
  adjustmentDebits: z.number().nonnegative().optional(),
  totalIncome: z.number().optional(),
  tokenBalance: z.number().optional(),
  mainBalance: z.number().optional(),
  referralIncome: z.number().optional(),
  resellingIncome: z.number().optional(),
  otherWorkIncome: z.number().optional(),
  otherIncome: z.number().optional(),
  purchaseReward: z.number().optional(),
  subAdminIncome: z.number().optional(),
  orderWalletUsed: z.number().optional(),
  subAdmins: count.optional(),
  profit: z.object({
    packageReferralPaid: z.number(),
    packageGenerationPaid: z.number(),
    packageSubAdminPaid: z.number(),
    packageCompanyProfit: z.number(),
    withdrawalServiceCharges: z.number(),
    walletOrderServiceCharges: z.number(),
    totalCompanyProfit: z.number(),
  }).optional(),
  transactionCounts: z.object({
    taskRewards: count.optional(),
    generationCommissions: count.optional(),
    referralBonuses: count.optional(),
    pendingWithdrawals: count.optional(),
    paidWithdrawals: count.optional(),
    rejectedWithdrawals: count.optional(),
    adjustmentCredits: count.optional(),
    adjustmentDebits: count.optional(),
  }).optional(),
});
const overview = z.object({
  totalUsers: count,
  pendingSubmissions: count,
  pendingOtherWork: count.optional(),
  pendingReselling: count.optional(),
  pendingPackagePurchases: count,
  pendingOrders: count,
  pendingWithdrawals: count,
});

async function readDashboard<T>(accessToken: string, path: string, schema: z.ZodType<T>) {
  try {
    const response = await fetch(backendApiUrl(path), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { ok: false as const, status: response.status };

    const result = z.object({ success: z.literal(true), data: schema }).safeParse(await response.json());
    return result.success
      ? { ok: true as const, data: result.data.data }
      : { ok: false as const, status: 502 };
  } catch {
    return { ok: false as const, status: 502 };
  }
}

export function getOverviewTotals(accessToken: string) {
  return readDashboard(accessToken, "/dashboard/overview", overview);
}

export function getReportTotals(accessToken: string) {
  return readDashboard(accessToken, "/dashboard/reports", report);
}
