import { ArrowLeft, ArrowRight, PackageSearch } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import { getProducts, productsPerPage } from "./product-data";
import { ProductDelete, ProductEditor, RetryProducts } from "./product-form";
import ProductPhoto from "./product-photo";

const pageLinkClass = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700";

function productsHref(page: number) {
  return page === 1 ? "/products" : `/products?page=${page}`;
}

export default async function ProductsContainer({ page }: { page: number }) {
  const { accessToken } = await getDashboardUser();
  const result = await getProducts(accessToken, page);
  const pageCount = Math.max(1, Math.ceil((result?.total ?? 0) / productsPerPage));
  if (result && page > pageCount) redirect(productsHref(pageCount));

  return (
    <section aria-label="প্রোডাক্ট ক্যাটালগ ব্যবস্থাপনা" className="space-y-4 pt-[var(--dashboard-gutter)]">
      <div className="flex justify-end">
        <ProductEditor rewardRate={result?.purchaseRewardRate ?? 0} resellRate={result?.resellCommissionRate ?? 0} />
      </div>

      {result?.products.length ? (
        <ul aria-label="প্রোডাক্ট তালিকা" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {result.products.map((product) => {
            const active = product.status === "active";
            const status = active ? "সক্রিয়" : product.status === "inactive" ? "নিষ্ক্রিয়" : product.status;
            return (
              <li key={product.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4 sm:px-5 sm:py-4">
                <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
                  <ProductPhoto src={product.images[0]} />
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="min-w-0 font-bold leading-snug text-slate-900">{product.name}</h2>
                      <span className={cn(
                        "max-w-full rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-600",
                      )}>
                        {status || "অজানা"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {product.discountPrice === null ? "দাম যোগ করা হয়নি" : formatProductPrice(product.discountPrice)}
                      {product.originalPrice !== null && product.discountPrice !== null && product.originalPrice > product.discountPrice && (
                        <del className="ml-2 text-slate-500">{formatProductPrice(product.originalPrice)}</del>
                      )}
                      {product.category && <> · {product.category}</>}
                    </p>
                    {product.profit && product.profit.netProfit !== null && product.profit.profit !== null ? (
                      <p className="mt-1 text-xs font-medium text-slate-700">
                        ক্রয়: {formatProductPrice(product.profit.purchasePrice ?? 0)}
                        {" · "}লাভ: {formatProductPrice(product.profit.profit)}
                        {" · "}
                        <span className={product.profit.netProfit < 0 ? "font-semibold text-red-700" : "font-semibold text-emerald-800"}>
                          নিট লাভ: {formatProductPrice(product.profit.netProfit)}
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-xs font-medium text-amber-800">ক্রয় মূল্য যোগ করা হয়নি</p>
                    )}
                    {product.rewardTokens > 0 && (
                      <p className="mt-1 text-xs font-medium text-emerald-800">
                        শপিং টোকেন: +{formatProductPrice(product.rewardTokens)} (শুধু স্থায়ী সদস্য)
                      </p>
                    )}
                  </div>
                </div>
                <div className="ml-auto flex shrink-0 gap-2">
                  <ProductEditor product={product} rewardRate={result?.purchaseRewardRate ?? 0} resellRate={result?.resellCommissionRate ?? 0} />
                  <ProductDelete product={product} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
          <PackageSearch aria-hidden="true" className="size-7 text-slate-500" />
          <p className="text-sm font-semibold text-slate-700">
            {result ? "ক্যাটালগে এখনো কোনো প্রোডাক্ট নেই।" : "প্রোডাক্টের তালিকা লোড করা যায়নি।"}
          </p>
          {!result && <RetryProducts />}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="প্রোডাক্ট তালিকার পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 && (
            <Link href={productsHref(page - 1)} prefetch={false} className={pageLinkClass}>
              <ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ
            </Link>
          )}
          <span className="text-sm text-slate-600">পেজ {page.toLocaleString("bn-BD")} / {pageCount.toLocaleString("bn-BD")}</span>
          {page < pageCount && (
            <Link href={productsHref(page + 1)} prefetch={false} className={pageLinkClass}>
              পরের পেজ <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
