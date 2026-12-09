import Link from "next/link";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";
import { cn } from "@/lib/utils";
import ResellReview from "./_components/resell-review";

const statuses = ["pending", "approved", "rejected", "all"] as const;
const statusLabels = { pending: "পেন্ডিং", approved: "নিশ্চিত", rejected: "প্রত্যাখ্যাত", all: "সব" };
const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });

const listSchema = z.object({
  success: z.literal(true),
  meta: z.object({ total: z.number(), page: z.number(), limit: z.number() }),
  data: z.array(z.object({
    _id: z.string(),
    productCode: z.string(),
    productName: z.string().nullish(),
    screenshotUrl: z.string(),
    quantity: z.number().nullish(),
    customerName: z.string().nullish(),
    customerPhone: z.string().nullish(),
    customerAddress: z.string().nullish(),
    note: z.string().nullish(),
    status: z.enum(["pending", "approved", "rejected"]),
    rewardAmount: z.number().nullish(),
    adminNote: z.string().nullish(),
    createdAt: z.string().nullish(),
    userId: z.object({ fullName: z.string().nullish(), email: z.string().nullish(), phoneNumber: z.string().nullish() }).nullish(),
    productId: z.object({ resellCommission: z.number().nullish() }).nullish(),
  }).passthrough()),
});

export default async function ResellingAdminPage({ searchParams }: { searchParams?: { status?: string; page?: string } }) {
  const user = await requireDashboardPermission("reselling.manage");
  const status = statuses.find((value) => value === searchParams?.status) ?? "pending";
  const page = /^\d{1,6}$/.test(searchParams?.page ?? "") ? Math.max(1, Number(searchParams?.page)) : 1;

  let result: z.infer<typeof listSchema> | null = null;
  try {
    const response = await fetch(backendApiUrl("/reselling", new URLSearchParams({ status, page: String(page), limit: "20" })), {
      headers: { Authorization: `Bearer ${user.accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) result = listSchema.safeParse(await response.json()).data ?? null;
  } catch {
    result = null;
  }
  const pageCount = result ? Math.max(1, Math.ceil(result.meta.total / result.meta.limit)) : 1;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 pt-[var(--dashboard-gutter)]">
      <nav aria-label="স্ট্যাটাস" className="flex flex-wrap gap-2">
        {statuses.map((value) => (
          <Link
            key={value}
            href={`/reselling?status=${value}`}
            aria-current={value === status ? "page" : undefined}
            className={cn("rounded-full px-3 py-1.5 text-sm font-semibold", value === status ? "bg-teal-800 text-white" : "border border-slate-200 bg-white text-slate-700")}
          >
            {statusLabels[value]}
          </Link>
        ))}
      </nav>

      {!result ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">রিসেলিং তালিকা লোড করা যায়নি।</p>
      ) : result.data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">কোনো সাবমিশন নেই।</p>
      ) : (
        <ul className="space-y-3">
          {result.data.map((item) => {
            const suggested = (item.productId?.resellCommission ?? 0) * (item.quantity ?? 1);
            return (
              <li key={item._id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap justify-between gap-3">
                  <div className="min-w-0 space-y-0.5 text-sm">
                    <p className="font-bold text-slate-900">{item.productName ?? "অজানা প্রোডাক্ট"} <span className="font-normal text-slate-500">· কোড {item.productCode} · {item.quantity ?? 1} পিস</span></p>
                    <p className="text-slate-700">সদস্য: {item.userId?.fullName ?? "—"} ({item.userId?.phoneNumber ?? item.userId?.email ?? "—"})</p>
                    {(item.customerName || item.customerPhone || item.customerAddress) && (
                      <div className="mt-1 space-y-0.5 rounded-lg bg-slate-50 px-3 py-2 text-slate-700">
                        {item.customerName && <p>কাস্টমার: <span className="font-semibold text-slate-900">{item.customerName}</span></p>}
                        {item.customerPhone && <p>মোবাইল: <bdi dir="ltr">{item.customerPhone}</bdi></p>}
                        {item.customerAddress && <p>ঠিকানা: {item.customerAddress}</p>}
                      </div>
                    )}
                    {item.note && <p className="text-slate-600">নোট: {item.note}</p>}
                    {item.createdAt && <p className="text-xs text-slate-500">{dateFormat.format(new Date(item.createdAt))}</p>}
                    {item.status !== "pending" && (
                      <p className="text-xs font-semibold text-slate-700">
                        {statusLabels[item.status]}{item.rewardAmount != null ? ` · ৳${amountFormat.format(item.rewardAmount)}` : ""}{item.adminNote ? ` · ${item.adminNote}` : ""}
                      </p>
                    )}
                  </div>
                  <a href={item.screenshotUrl} target="_blank" rel="noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.screenshotUrl} alt="স্ক্রিনশট" className="h-24 w-24 rounded-lg border object-cover" />
                  </a>
                </div>
                {item.status === "pending" && <ResellReview id={item._id} suggested={suggested} />}
              </li>
            );
          })}
        </ul>
      )}

      {pageCount > 1 && (
        <nav aria-label="পেজ" className="flex justify-between text-sm font-semibold text-teal-800">
          {page > 1 ? <Link href={`/reselling?status=${status}&page=${page - 1}`}>← আগের</Link> : <span />}
          {page < pageCount ? <Link href={`/reselling?status=${status}&page=${page + 1}`}>পরের →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
