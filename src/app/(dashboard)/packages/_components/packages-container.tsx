import { BadgeCheck, ChevronLeft, ChevronRight, Package, RefreshCw, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import LogoutModal from "@/components/modals/LogoutModal";
import { Button } from "@/components/ui/button";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import ConfirmDelete from "../../_components/confirm-delete";
import {
  getPackagePurchases, getPackages, packagePageSize, purchaseFilter,
  type PackagePageMeta, type PackagePurchase, type PackageRecord, type PurchaseFilter,
} from "./package-data";
import { PackageAvailabilityButton, PackageEditor } from "./package-editor";
import PackagePurchaseReview from "./package-purchase-review";
import { deletePackageRecord } from "./package-actions";

type SearchParams = { tab?: string | string[]; status?: string | string[]; page?: string | string[] };

const packageListHref = (page = 1) => `/packages?tab=packages${page > 1 ? `&page=${page}` : ""}`;
const purchaseHref = (status: PurchaseFilter) => status === "pending" ? "/packages" : `/packages?status=${status}`;

const number = new Intl.NumberFormat("bn-BD");
const dateTime = new Intl.DateTimeFormat("bn-BD", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
});
const paymentLabels = { bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট", cod: "ক্যাশ অন ডেলিভারি" };
const purchaseStatuses = {
  pending: { label: "অপেক্ষমাণ", color: "border-amber-200 bg-amber-50 text-amber-800" },
  active: { label: "অনুমোদিত", color: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  rejected: { label: "প্রত্যাখ্যাত", color: "border-rose-200 bg-rose-50 text-rose-800" },
};
const statusBadge = "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold";
const outlineButton = "min-h-11 rounded-xl border-slate-300 bg-white text-slate-800 hover:bg-slate-50";

function EmptyState({ tab, children }: { tab: "packages" | "purchases"; children?: ReactNode }) {
  const Icon = tab === "packages" ? Package : BadgeCheck;

  return (
    <div role="status" className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-slate-300 bg-white/75 px-4 py-9 text-center">
      <div className="space-y-2">
        <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        {children}
      </div>
    </div>
  );
}

function PackageList({ items, meta }: { items: PackageRecord[]; meta: PackagePageMeta }) {
  const pages = Math.ceil(meta.count / meta.limit);

  if (!items.length) {
    return (
      <EmptyState tab="packages">
        <h2 className="font-semibold text-slate-900">এখনও কোনো প্যাকেজ নেই</h2>
        <p className="text-sm text-slate-600">নতুন প্যাকেজ যোগ করলে এখানে দেখা যাবে।</p>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="grid gap-4 md:grid-cols-2 lg:gap-5">
        {items.map((item) => (
          <li key={item._id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold leading-snug [overflow-wrap:anywhere]">{item.name}</h2>
                <p className="mt-1 text-xl font-bold text-emerald-800 [overflow-wrap:anywhere]">{formatProductPrice(item.price)}</p>
              </div>
              <span className={cn(statusBadge, item.status === "active"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-slate-100 text-slate-700")}>
                {item.status === "active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
              </span>
            </div>
            {item.description && <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{item.description}</p>}
            <dl className="flex flex-wrap items-baseline gap-x-2 text-sm [overflow-wrap:anywhere]">
              <dt className="text-slate-600">জেনারেশন কমিশন</dt>
              <dd className="font-semibold text-slate-800">{number.format(item.generationCount)} × {formatProductPrice(item.perGeneration)}</dd>
            </dl>
            <dl className="grid grid-cols-2 gap-x-2 gap-y-1 rounded-xl bg-slate-50 p-2.5 text-xs">
              <dt className="text-slate-600">রেফার বোনাস</dt>
              <dd className="text-right font-semibold">{formatProductPrice(item.referralBonus ?? 30)}</dd>
              <dt className="text-slate-600">সাব-অ্যাডমিন</dt>
              <dd className="text-right font-semibold">{formatProductPrice(item.subAdminBonus ?? 7)}</dd>
              <dt className="text-slate-600">কোম্পানির লাভ</dt>
              <dd className="text-right font-bold text-emerald-800">{formatProductPrice(Math.round((item.price - (item.referralBonus ?? 30) - item.generationCount * item.perGeneration - (item.subAdminBonus ?? 7)) * 100) / 100)}</dd>
            </dl>
            <div className="mt-auto flex flex-wrap items-center gap-2">
              <PackageEditor item={item} />
              <PackageAvailabilityButton item={item} />
              <ConfirmDelete
                title="প্যাকেজ মুছবেন?"
                description={`“${item.name}” স্থায়ীভাবে মুছে যাবে। এই কাজটি ফিরিয়ে নেওয়া যাবে না।`}
                triggerLabel={`${item.name} মুছুন`}
                successMessage="প্যাকেজ মুছে ফেলা হয়েছে।"
                returnHref="/packages?tab=packages"
                deleteAction={deletePackageRecord.bind(null, item._id)}
              />
            </div>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <nav aria-label="প্যাকেজ তালিকার পৃষ্ঠা" className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>পৃষ্ঠা {number.format(meta.page)} / {number.format(pages)}</span>
          <div className="flex flex-wrap gap-2">
            {meta.page > 1 && (
              <Button asChild variant="outline" className={outlineButton}>
                <Link href={packageListHref(meta.page - 1)}><ChevronLeft aria-hidden="true" /> আগের পৃষ্ঠা</Link>
              </Button>
            )}
            {meta.page < pages && (
              <Button asChild variant="outline" className={outlineButton}>
                <Link href={packageListHref(meta.page + 1)}>পরের পৃষ্ঠা <ChevronRight aria-hidden="true" /></Link>
              </Button>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

function PurchaseList({ items, status }: { items: PackagePurchase[]; status: PurchaseFilter }) {
  const filters = ["pending", "active", "rejected", "all"] as const;

  return (
    <div className="space-y-3">
      <nav aria-label="পারচেজ স্ট্যাটাস" className="flex flex-wrap gap-x-1 gap-y-1">
        {filters.map((filter) => (
          <Link
            key={filter}
            href={purchaseHref(filter)}
            scroll={false}
            aria-current={filter === status ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-full px-2.5 text-sm outline-emerald-700",
              filter === status ? "bg-emerald-50 font-semibold text-emerald-800" : "text-slate-600 hover:bg-white hover:text-slate-900",
            )}
          >
            {filter === "all" ? "সব পারচেজ" : purchaseStatuses[filter].label}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <EmptyState tab="purchases">
          <h2 className="font-semibold text-slate-900">
            {status === "all" ? "কোনো পারচেজ নেই" : `কোনো ${purchaseStatuses[status].label} পারচেজ নেই`}
          </h2>
          {(status === "pending" || status === "all") && (
            <p className="text-sm text-slate-600">ইউজার প্যাকেজ কিনলে এখানে দেখা যাবে।</p>
          )}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {items.map((purchase) => {
            const buyer = typeof purchase.userId === "object" ? purchase.userId : null;
            const createdAt = purchase.createdAt ? new Date(purchase.createdAt) : null;
            const badge = purchaseStatuses[purchase.status];

            return (
              <li key={purchase._id} className="min-w-0 space-y-3 p-4 [overflow-wrap:anywhere] sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 basis-44">
                    <h2 className="text-base font-bold leading-snug">{purchase.packageName}</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {[buyer?.fullName, buyer?.email].filter(Boolean).join(" · ") || "ক্রেতার তথ্য পাওয়া যায়নি"}
                    </p>
                    {createdAt && !Number.isNaN(createdAt.getTime()) && (
                      <time dateTime={createdAt.toISOString()} className="text-sm text-slate-500">{dateTime.format(createdAt)}</time>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-bold text-emerald-800">{formatProductPrice(purchase.amount)}</span>
                    <span className={cn(statusBadge, badge.color)}>{badge.label}</span>
                  </div>
                </div>
                <dl className="grid gap-2.5 rounded-xl bg-slate-50 p-3 text-sm min-[480px]:grid-cols-2 xl:grid-cols-3">
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-600">পেমেন্ট মাধ্যম</dt>
                    <dd className="mt-0.5 font-semibold">{paymentLabels[purchase.paymentMethod]}</dd>
                  </div>
                  {purchase.senderPhone && <div className="min-w-0">
                    <dt className="text-xs text-slate-600">প্রেরকের নম্বর</dt>
                    <dd className="mt-0.5 select-all font-semibold"><bdi dir="ltr">{purchase.senderPhone}</bdi></dd>
                  </div>}
                  {purchase.transactionId && <div className="min-w-0">
                    <dt className="text-xs text-slate-600">ট্রানজেকশন আইডি</dt>
                    <dd className="mt-0.5 select-all font-semibold"><bdi>{purchase.transactionId}</bdi></dd>
                  </div>}
                </dl>
                {purchase.note && <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700"><strong className="font-semibold">ইউজারের নোট</strong> · {purchase.note}</p>}
                {purchase.status === "pending" && <PackagePurchaseReview purchase={purchase} />}
                {purchase.rejectionNote && (
                  <p className="text-sm leading-relaxed text-slate-700">
                    <strong className="font-semibold">প্রত্যাখ্যানের কারণ</strong> · {purchase.rejectionNote}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PackageLoadError({ status, href, adminId }: { status: number; href: string; adminId?: string }) {
  const forbidden = status === 403;
  const expired = status === 401;
  const Icon = forbidden || expired ? ShieldAlert : RefreshCw;

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:p-6">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-800">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 space-y-2">
        <h2 className="font-bold">
          {forbidden ? "প্যাকেজ পরিচালনার অনুমতি প্রয়োজন" : expired ? "সেশন শেষ হয়েছে" : "তালিকা লোড করা যায়নি"}
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          {forbidden
            ? <>সুপার অ্যাডমিন <strong>অ্যাডমিন অনুমতি</strong> পেজ থেকে সক্রিয় অ্যাডমিনকে <strong>প্যাকেজ পরিচালনা</strong> (<bdi className="font-semibold">packages.manage</bdi>) অনুমতি দিতে পারবেন।</>
            : expired ? "অ্যাকাউন্টে আবার লগইন করুন।" : "তালিকা দেখতে আবার চেষ্টা করুন।"}
        </p>
        {forbidden && adminId && (
          <p className="text-sm text-slate-600">অ্যাডমিন আইডি <bdi className="select-all break-all font-semibold text-slate-900">{adminId}</bdi></p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {expired ? (
            <LogoutModal callbackUrl="/login">
              <Button type="button" variant="outline" className={outlineButton}>আবার লগইন করুন</Button>
            </LogoutModal>
          ) : (
            <Button asChild variant="outline" className={outlineButton}>
              <a href={href}><RefreshCw aria-hidden="true" /> আবার চেষ্টা করুন</a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function PackagesContainer({ searchParams }: { searchParams?: SearchParams }) {
  const { accessToken, id, role } = await getDashboardUser();
  const isPackageList = searchParams?.tab === "packages";
  const status = purchaseFilter.safeParse(searchParams?.status).data ?? "pending";
  const requestedPage = typeof searchParams?.page === "string" && /^[1-9]\d*$/.test(searchParams.page)
    ? Number(searchParams.page) : 1;
  const page = Number.isSafeInteger(requestedPage * packagePageSize) ? requestedPage : 1;
  const result = isPackageList ? await getPackages(accessToken, page) : await getPackagePurchases(accessToken, status);
  const currentHref = isPackageList ? packageListHref(page) : purchaseHref(status);
  const tabs = [
    { href: "/packages", label: "পারচেজ যাচাই", current: !isPackageList },
    { href: packageListHref(), label: "প্যাকেজ তালিকা", current: isPackageList },
  ];

  if (result.ok && "meta" in result.value) {
    const { page: currentPage, limit, count } = result.value.meta;
    const lastPage = Math.max(1, Math.ceil(count / limit));
    if (currentPage > lastPage) redirect(packageListHref(lastPage));
  }

  return (
    <section lang="bn" aria-label="প্যাকেজ ও পারচেজ পরিচালনা" className="mx-auto w-full max-w-[69rem] space-y-4 pt-[var(--dashboard-gutter)] sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="প্যাকেজের ট্যাব" className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl bg-slate-200/55 p-1">
          {tabs.map(({ href, label, current }) => (
            <Link
              key={href}
              href={href}
              scroll={false}
              aria-current={current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-xl px-3 text-sm font-medium outline-emerald-700 transition-colors",
                current ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:bg-white/70 hover:text-slate-900",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        {result.ok && <PackageEditor />}
      </div>

      {result.ok
        ? "meta" in result.value
          ? <PackageList items={result.value.data} meta={result.value.meta} />
          : <PurchaseList items={result.value.data} status={status} />
        : <PackageLoadError status={result.status} href={currentHref} adminId={role === "admin" ? id : undefined} />}
    </section>
  );
}
