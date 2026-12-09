import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";
import SettingsForm from "./_components/settings-form";

const settingsResponse = z.object({
  success: z.literal(true),
  data: z.object({
    serviceChargeRate: z.number(),
    tokenWithdrawChargeRate: z.number().default(7),
    purchaseRewardRate: z.number(),
    minWithdrawal: z.number(),
    noticeTitle: z.string(),
    noticeText: z.string(),
    noticeActive: z.boolean(),
    bkashNumber: z.string().default(""),
    nagadNumber: z.string().default(""),
    rocketNumber: z.string().default(""),
  }),
});

export default async function PlatformSettingsPage() {
  const user = await requireDashboardPermission("settings.manage");
  let settings: z.infer<typeof settingsResponse>["data"] | null = null;
  try {
    const response = await fetch(backendApiUrl("/settings"), {
      headers: { Authorization: `Bearer ${user.accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) settings = settingsResponse.safeParse(await response.json()).data?.data ?? null;
  } catch {
    settings = null;
  }

  return (
    <div className="mx-auto w-full max-w-4xl pt-[var(--dashboard-gutter)]">
      {settings ? <SettingsForm settings={settings} isSuperadmin={user.role === "superadmin"} /> : (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">সেটিংস লোড করা যায়নি।</p>
      )}
    </div>
  );
}
