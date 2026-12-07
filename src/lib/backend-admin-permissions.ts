import { z } from "zod";
import { backendApiUrl } from "./backend-url";

const permissionsResponse = z.object({
  success: z.literal(true),
  data: z.object({
    adminId: z.string().regex(/^[a-f0-9]{24}$/i),
    role: z.enum(["admin", "superadmin"]),
    permissions: z.array(z.string().max(100)),
    isSuperAdmin: z.boolean(),
  }),
});

export async function getMyAdminPermissions(accessToken: string): Promise<string[] | null> {
  try {
    const response = await fetch(backendApiUrl("/admin-permission/me"), {
      headers: { Authorization: "Bearer " + accessToken },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;
    const result = permissionsResponse.safeParse(await response.json());
    return result.success ? result.data.data.permissions : null;
  } catch {
    return null;
  }
}
