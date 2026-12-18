import Link from "next/link";
import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";
import { cn } from "@/lib/utils";
import OtherWorkReview from "./_components/other-work-review";
import UserWalletDialog from "../users/_components/user-wallet-dialog";

const statuses = ["pending", "approved", "rejected", "all"] as const;
const statusLabels = { pending: "পেন্ডিং", approved: "অনুমোদিত", rejected: "প্রত্যাখ্যাত", all: "সব" };
const dateFormat = new Intl.DateTimeFormat("bn-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const amountFormat = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });

const listSchema = z.object({
  success: z.literal(true),
  meta: z.object({ total: z.number(), page: z.number(), limit: z.number() }),
  data: z.array(z.object({
    _id: z.string(),
    workName: z.string(),
    claimedAmount: z.number().nullish(),
    screenshotUrl: z.string(),
    note: z.string().nullish(),
    status: z.enum(["pending", "approved", "rejected"]),
    approvedAmount: z.number().nullish(),
    adminNote: z.string().nullish(),
    createdAt: z.string().nullish(),
    userId: z.union([
      z.string(),
      z.object({ _id: z.string().optional(), fullName: z.string().nullish(), email: z.string().nullish(), phoneNumber: z.string().nullish() }),
    ]).nullish(),
  }).passthrough()),
});

export default async function OtherWorkAdminPage({ searchParams }: { searchParams?: { status?: string; page?: string } }) {
  const user = await requireDashboardPermission("otherwork.manage");
  const status = statuses.find((value) => value === searchParams?.status) ?? "pending";
  const page = /^\d{1,6}$/.test(searchParams?.page ?? "") ? Math.max(1, Number(searchParams?.page)) : 1;

  let result: z.infer<typeof listSchema> | null = null;
  try {
    const response = await fetch(backendApiUrl("/other-work", new URLSearchParams({ status, page: String(page), limit: "20" })), {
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
            href={`/other-work?status=${value}`}
            aria-current={value === status ? "page" : undefined}
            className={cn("rounded-full px-3 py-1.5 text-sm font-semibold", value === status ? "bg-teal-800 text-white" : "border border-slate-200 bg-white text-slate-700")}
          >
            {statusLabels[value]}
          </Link>
        ))}
      </nav>

      {!result ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">তালিকা লোড করা যায়নি।</p>
      ) : result.data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">কোনো সাবমিশন নেই।</p>
      ) : (
        <ul className="space-y-3">
          {result.data.map((item) => {
            const member = typeof item.userId === "object" && item.userId ? item.userId : null;
            const memberId = typeof item.userId === "string" ? item.userId : member?._id;
            const memberName = member?.fullName ?? member?.phoneNumber ?? member?.email ?? "সদস্য";
            return (
            <li key={item._id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap justify-between gap-3">
                <div className="min-w-0 space-y-0.5 text-sm">
                  <p className="font-bold text-slate-900">{item.workName}</p>
                  <p className="text-slate-700">সদস্য: {member?.fullName ?? "—"} ({member?.phoneNumber ?? member?.email ?? "—"})</p>
                  {item.claimedAmount != null && <p className="text-slate-700">সদস্যের দাবি: <strong>৳{amountFormat.format(item.claimedAmount)}</strong></p>}
                  {item.note && <p className="text-slate-600">নোট: {item.note}</p>}
                  {item.createdAt && <p className="text-xs text-slate-500">{dateFormat.format(new Date(item.createdAt))}</p>}
                  {item.status !== "pending" && (
                    <p className="text-xs font-semibold text-slate-700">
                      {statusLabels[item.status]}{item.approvedAmount != null ? ` · ৳${amountFormat.format(item.approvedAmount)} যোগ হয়েছে` : ""}{item.adminNote ? ` · ${item.adminNote}` : ""}
                    </p>
                  )}
                  {memberId && (
                    <div className="pt-2">
                      <UserWalletDialog userId={memberId} fullName={memberName} label="ব্যালেন্স যোগ করুন" />
                    </div>
                  )}
                </div>
                <a href={item.screenshotUrl} target="_blank" rel="noreferrer" className="shrink-0" title="বড় করে দেখুন">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.screenshotUrl} alt="টাকা তোলার স্ক্রিনশট" className="h-28 w-28 rounded-lg border object-cover" />
                </a>
              </div>
              {item.status === "pending" && <OtherWorkReview id={item._id} claimed={item.claimedAmount ?? null} />}
            </li>
            );
          })}
        </ul>
      )}

      {pageCount > 1 && (
        <nav aria-label="পেজ" className="flex justify-between text-sm font-semibold text-teal-800">
          {page > 1 ? <Link href={`/other-work?status=${status}&page=${page - 1}`}>← আগের</Link> : <span />}
          {page < pageCount ? <Link href={`/other-work?status=${status}&page=${page + 1}`}>পরের →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
