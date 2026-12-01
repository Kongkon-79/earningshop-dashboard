"use server";

import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { adminPermissionOptions } from "./admin-permission-options";

const adminIdSchema = z.string().trim().regex(/^[0-9a-f]{24}$/i);
const permissionSchema = z.enum(adminPermissionOptions.map(({ value }) => value));
const permissionsSchema = z.array(permissionSchema).min(1).max(adminPermissionOptions.length)
  .refine((permissions) => new Set(permissions).size === permissions.length);
const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({ adminId: adminIdSchema, permissions: permissionsSchema }),
});
const uncertainResult = "অনুমতি সংরক্ষণের ফল নিশ্চিত করা যায়নি। ওই অ্যাডমিনের অর্ডার অ্যাক্সেস আবার যাচাই করুন।";

export async function saveAdminPermissions(form: FormData): Promise<{ success: boolean; message: string }> {
  const user = await getDashboardUser();
  if (user.role !== "superadmin") {
    return { success: false, message: "অনুমতি সেট করতে সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  }

  const adminId = adminIdSchema.safeParse(form instanceof FormData ? form.get("adminId") : null);
  if (!adminId.success) return { success: false, message: "অ্যাডমিনের ২৪ অক্ষরের ইউজার আইডি দিন।" };
  const permissions = permissionsSchema.safeParse(form.getAll("permissions"));
  if (!permissions.success) return { success: false, message: "তালিকা থেকে অন্তত একটি অনুমতি বেছে নিন।" };

  try {
    const response = await fetch(backendApiUrl(`/admin-permission/${adminId.data}`), {
      method: "POST",
      headers: {
        Authorization: "Bearer " + user.accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ permissions: permissions.data }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "অনুমতি সেট করতে সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
    if (response.status === 400 || response.status === 404) {
      return { success: false, message: "অ্যাডমিন আইডি ও নির্বাচিত অনুমতিগুলো যাচাই করুন।" };
    }
    if (!response.ok) return { success: false, message: uncertainResult };

    const saved = responseSchema.safeParse(await response.json());
    if (!saved.success || saved.data.data.adminId.toLowerCase() !== adminId.data.toLowerCase()) {
      return { success: false, message: uncertainResult };
    }
    const applied = saved.data.data.permissions;
    if (applied.length !== permissions.data.length || !permissions.data.every((permission) => applied.includes(permission))) {
      return { success: false, message: uncertainResult };
    }
    return { success: true, message: "অ্যাডমিনের অনুমতির তালিকা সংরক্ষণ হয়েছে।" };
  } catch {
    return { success: false, message: uncertainResult };
  }
}
