import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const usersPerPage = 12;

export const userListResponse = z.object({
  success: z.literal(true),
  meta: z.object({ total: z.number().int().nonnegative() }),
  data: z.array(z.object({
    _id: z.string().min(1),
    fullName: z.string().trim().min(1),
    email: z.string().trim().min(1),
    status: z.string().nullish(),
    role: z.string().nullish(),
    referralCode: z.string().nullish(),
    referredBy: z.string().nullish(),
    createdAt: z.string().nullish(),
    balance: z.number().nullish(),
    isSubAdmin: z.boolean().nullish(),
  })),
});

export async function getAdminUsers(accessToken: string, query: string, page: number) {
  try {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(usersPerPage),
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    if (query) {
      params.set("searchTerm", query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    }

    const response = await fetch(backendApiUrl("/user", params), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;

    const result = userListResponse.safeParse(await response.json());
    return result.success ? { users: result.data.data, total: result.data.meta.total } : null;
  } catch {
    return null;
  }
}
