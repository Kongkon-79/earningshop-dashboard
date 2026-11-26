import { z } from "zod";
import { backendApiUrl } from "./backend-url";

const balanceResponse = z.object({
  success: z.literal(true),
  data: z.object({ balance: z.number(), currency: z.literal("BDT") }),
});

const countResponse = z.object({
  success: z.literal(true),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

const pendingSubmissionsResponse = countResponse.extend({
  data: z.array(z.object({
    _id: z.string(),
    taskTitle: z.string().min(1),
    reward: z.number().nullish(),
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

export async function getTaskRewardBalance(accessToken: string) {
  const reward = await readOverviewData(balanceResponse, "/task/rewards/balance", accessToken);
  return reward?.data.balance ?? null;
}

export async function getAdminOverview(accessToken: string) {
  const [users, submissions] = await Promise.all([
    readOverviewData(countResponse, "/user", accessToken, { role: "user", limit: "1" }),
    readOverviewData(pendingSubmissionsResponse, "/task/submissions", accessToken, {
      status: "pending",
      sortBy: "createdAt",
      sortOrder: "desc",
      limit: "4",
    }),
  ]);

  return {
    totalUsers: users?.meta.total ?? null,
    pendingCount: submissions?.meta.total ?? null,
    pendingSubmissions: submissions?.data ?? null,
  };
}
