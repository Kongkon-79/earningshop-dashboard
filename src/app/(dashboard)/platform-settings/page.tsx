import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";
import BannerManager, { type Banner } from "./_components/banner-manager";
import SettingsForm from "./_components/settings-form";

const bannerResponse = z.object({
  success: z.literal(true),
  data: z.array(z.object({
    _id: z.string(),
    image: z.string().nullish(),
    heading: z.string().nullish(),
    description: z.string().nullish(),
    placement: z.enum(["dashboard", "home", "both"]).nullish(),
  })),
});

async function getBanners(): Promise<Banner[] | null> {
  try {
    const query = new URLSearchParams({ limit: "50", sortBy: "createdAt", sortOrder: "desc" });
    const response = await fetch(backendApiUrl("/banner", query), { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    return bannerResponse.safeParse(await response.json()).data?.data ?? null;
  } catch {
    return null;
  }
}

const settingsResponse = z.object({
  success: z.literal(true),
  data: z.object({
    serviceChargeRate: z.number(),
    tokenWithdrawChargeRate: z.number().default(7),
    purchaseRewardRate: z.number(),
    resellCommissionRate: z.number().default(30),
    minWithdrawal: z.number(),
    // Backend before this field existed: show its default.
    tokenMinWithdrawal: z.number().default(50),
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

  const banners = await getBanners();

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pt-[var(--dashboard-gutter)]">
      {settings ? <SettingsForm settings={settings} isSuperadmin={user.role === "superadmin"} /> : (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">সেটিংস লোড করা যায়নি।</p>
      )}
      <BannerManager banners={banners} />
    </div>
  );
}
