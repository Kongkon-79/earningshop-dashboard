"use server";

import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { getDashboardUser } from "@/lib/dashboard-auth";
const adminIdSchema = z.string().trim().regex(/^[0-9a-f]{24}$/i);
const permissionSchema = z.string().regex(/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/).max(100);
const permissionsSchema = z.array(permissionSchema).max(100)
  .refine((permissions) => new Set(permissions).size === permissions.length);
const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({ adminId: adminIdSchema, permissions: permissionsSchema }),
});
const adminAccountsResponseSchema = z.object({
  success: z.literal(true),
  meta: z.object({ total: z.number().int().nonnegative() }),
  data: z.array(z.object({
    _id: adminIdSchema,
    fullName: z.string().trim().min(1),
    email: z.email(),
    role: z.literal("admin"),
    status: z.string().nullish(),
  })),
});
const uncertainResult = "অনুমতি সংরক্ষণের ফল নিশ্চিত করা যায়নি। ওই অ্যাডমিনের অনুমতি আবার যাচাই করুন।";

export type AdminAccountOption = {
  id: string;
  fullName: string;
  email: string;
  status?: string | null;
};

export async function getAdminAccounts(): Promise<
  | { success: true; admins: AdminAccountOption[] }
  | { success: false; message: string }
> {
  const user = await getDashboardUser();
  if (user.role !== "superadmin") {
    return { success: false, message: "শুধু superadmin admin তালিকা দেখতে পারবেন।" };
  }

  const query = new URLSearchParams({ role: "admin", page: "1", limit: "1000", sortBy: "createdAt", sortOrder: "desc" });
  try {
    const response = await fetch(backendApiUrl("/user", query), {
      headers: { Authorization: "Bearer " + user.accessToken },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "অ্যাডমিন তালিকা দেখার অনুমতি নেই।" };
    if (!response.ok) return { success: false, message: "অ্যাডমিন তালিকা লোড হয়নি। আবার চেষ্টা করুন।" };

    const result = adminAccountsResponseSchema.safeParse(await response.json());
    if (!result.success) return { success: false, message: "অ্যাডমিন তালিকার তথ্য যাচাই করা যায়নি।" };

    return {
      success: true,
      admins: result.data.data
        .filter((admin) => admin.role === "admin")
        .map(({ _id, fullName, email, status }) => ({ id: _id, fullName, email, status })),
    };
  } catch {
    return { success: false, message: "অ্যাডমিন তালিকা লোড হয়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।" };
  }
}

export async function getAdminPermissions(adminIdValue: string): Promise<
  | { success: true; adminId: string; permissions: string[] }
  | { success: false; message: string }
> {
  const user = await getDashboardUser();
  if (user.role !== "superadmin") return { success: false, message: "এই তথ্য দেখতে সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  const adminId = adminIdSchema.safeParse(adminIdValue);
  if (!adminId.success) return { success: false, message: "অ্যাডমিনের ২৪ অক্ষরের ইউজার আইডি দিন।" };

  try {
    const response = await fetch(backendApiUrl(`/admin-permission/${adminId.data}`), {
      headers: { Authorization: "Bearer " + user.accessToken },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401) return { success: false, message: "সেশন শেষ হয়েছে। আবার লগইন করুন।" };
    if (response.status === 403) return { success: false, message: "অনুমতি দেখতে সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
    if (response.status === 400 || response.status === 404) return { success: false, message: "এই আইডিতে কোনো অ্যাডমিন পাওয়া যায়নি।" };
    if (!response.ok) return { success: false, message: "অ্যাডমিনের অনুমতি লোড করা যায়নি। আবার চেষ্টা করুন।" };

    const parsed = responseSchema.safeParse(await response.json());
    if (!parsed.success || parsed.data.data.adminId.toLowerCase() !== adminId.data.toLowerCase()) {
      return { success: false, message: "অ্যাডমিনের অনুমতির তথ্য যাচাই করা যায়নি।" };
    }
    return { success: true, adminId: parsed.data.data.adminId, permissions: parsed.data.data.permissions };
  } catch {
    return { success: false, message: "অ্যাডমিনের অনুমতি লোড করা যায়নি। আবার চেষ্টা করুন।" };
  }
}

export async function saveAdminPermissions(form: FormData): Promise<{ success: boolean; message: string }> {
  const user = await getDashboardUser();
  if (user.role !== "superadmin") {
    return { success: false, message: "অনুমতি সেট করতে সক্রিয় সুপার অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।" };
  }

  const adminId = adminIdSchema.safeParse(form instanceof FormData ? form.get("adminId") : null);
  if (!adminId.success) return { success: false, message: "অ্যাডমিনের ২৪ অক্ষরের ইউজার আইডি দিন।" };
  const permissions = permissionsSchema.safeParse(form.getAll("permissions"));
  if (!permissions.success) return { success: false, message: "অনুমতির তালিকা যাচাই করুন।" };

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
