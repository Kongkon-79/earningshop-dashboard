import { z } from "zod";
import { getOverviewTotals } from "./backend-dashboard";
import { backendApiUrl } from "./backend-url";

const countResponse = z.object({
  success: z.literal(true),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

const pendingSubmissionsResponse = countResponse.extend({
  data: z.array(z.object({
    _id: z.string(),
    taskTitle: z.string().min(1),
    reward: z.number().nullish(),
    phoneNumber: z.string().nullish(),
    paymentMethod: z.string().nullish(),
    userId: z.object({ fullName: z.string().nullish() }).nullish(),
  })),
});

async function readOverviewData<T>(
  schema: z.ZodType<T>,
  path: string,
  accessToken: string,
  params?: Record<string, string>,
): Promise<T | null> {
  try {
    const response = await fetch(backendApiUrl(path, params ? new URLSearchParams(params) : undefined), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;

    const result = schema.safeParse(await response.json());
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export async function getAdminOverview(accessToken: string) {
  const pendingOf = (kind: "task" | "work") =>
    readOverviewData(pendingSubmissionsResponse, "/task/submissions", accessToken, {
      status: "pending",
      kind,
      sortBy: "createdAt",
      sortOrder: "desc",
      limit: "4",
    });
  // Tasks are reviewed on the submissions page; permanent-work submissions are
  // withdraw requests and belong with the pending withdrawals.
  const [totals, submissions, workWithdrawals] = await Promise.all([
    getOverviewTotals(accessToken),
    pendingOf("task"),
    pendingOf("work"),
  ]);

  const [users, orders] = totals.ok ? [null, null] : await Promise.all([
    readOverviewData(countResponse, "/user", accessToken, { role: "user", limit: "1" }),
    readOverviewData(countResponse, "/order", accessToken, { status: "pending", limit: "1" }),
  ]);
  const overview = totals.ok ? totals.data : null;
  return {
    totalUsers: overview?.totalUsers ?? users?.meta.total ?? null,
    pendingCount: submissions?.meta.total ?? overview?.pendingSubmissions ?? null,
    pendingSubmissions: submissions?.data ?? null,
    pendingWorkWithdrawals: workWithdrawals?.data ?? null,
    pendingWorkWithdrawalCount: workWithdrawals?.meta.total ?? null,
    pendingOrders: overview?.pendingOrders ?? orders?.meta.total ?? null,
    pendingWithdrawals: overview?.pendingWithdrawals ?? null,
    pendingPackagePurchases: overview?.pendingPackagePurchases ?? null,
  };
}
