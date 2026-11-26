"use client";

import { House, LogOut, Wallet } from "lucide-react";
import { signOut } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { storefrontUrl } from "@/lib/storefront-url";

import { dashboardLinks } from "./dashboard-links";

const itemClass = "flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium leading-snug";

export default function UserDashboardSidebar({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const linkClass = cn(itemClass, collapsed && "justify-center px-0");
  const labelClass = collapsed ? "sr-only" : undefined;
  const storeHref = storefrontUrl();
  const logoutLabel = isSigningOut ? "লগআউট হচ্ছে…" : "লগআউট";

  async function logout() {
    setIsSigningOut(true);
    try {
      await signOut({ callbackUrl: "/" });
    } catch {
      toast.error("লগআউট করা যায়নি। আবার চেষ্টা করুন।");
      setIsSigningOut(false);
    }
  }

  return (
    <div className={cn(
      "flex h-full min-h-0 flex-col pb-3 pt-2 sm:pb-4 [@media(max-height:400px)]:pb-2",
      collapsed ? "px-2" : "px-3 sm:px-4",
    )}>
      <Link
        href="/"
        onClick={onNavigate}
        title={collapsed ? "Earningshop Limited" : undefined}
        className={cn(
          "inline-flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700",
          collapsed ? "w-11 justify-center self-center" : "w-fit px-2",
        )}
      >
        <Image
          src="/assets/images/logo.png"
          alt="Earningshop Limited"
          width={715}
          height={349}
          sizes={collapsed ? "44px" : "(max-height: 400px) 96px, (min-width: 1280px) 144px, 128px"}
          className={cn(
            "aspect-[5/2] h-auto object-cover",
            collapsed ? "w-11" : "w-32 xl:w-36 [@media(max-height:400px)]:w-24",
          )}
          priority={!onNavigate}
        />
      </Link>

      <div
        title="ব্যালেন্সের তথ্য পাওয়া যায়নি"
        className={cn(
          "mt-2 shrink-0 rounded-2xl bg-slate-900 text-white",
          collapsed ? "grid min-h-11 place-items-center" : "px-4 py-3 [@media(max-height:400px)]:px-3 [@media(max-height:400px)]:py-1.5",
        )}
      >
        {collapsed ? (
          <>
            <Wallet aria-hidden="true" className="size-5 text-slate-200" />
            <span className="sr-only">ব্যালেন্সের তথ্য পাওয়া যায়নি</span>
          </>
        ) : (
          <dl>
            <dt className="text-xs font-medium text-slate-300">ব্যালেন্স</dt>
            <dd className="mt-0.5 text-xl font-bold leading-none">
              <span aria-hidden="true">—</span>
              <span className="sr-only">তথ্য পাওয়া যায়নি</span>
            </dd>
          </dl>
        )}
      </div>

      <nav aria-label="ড্যাশবোর্ড ন্যাভিগেশন" className="-mx-1 mt-1 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-y-contain px-1 py-1 lg:mt-2 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
        {dashboardLinks.map(({ href, label, icon: Icon }) => {
          const current = pathname === href;
          const inSection = href !== "/" && pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : inSection ? "location" : undefined}
              title={collapsed ? label : undefined}
              onClick={onNavigate}
              className={cn(
                linkClass,
                "border border-transparent focus-visible:outline-teal-700",
                current || inSection
                  ? "border-emerald-700 bg-emerald-700 font-semibold text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-50 hover:text-teal-900",
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className={labelClass}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 shrink-0 space-y-1 border-t border-slate-200 pt-3 lg:mt-5 [@media(max-height:400px)]:mt-2 [@media(max-height:400px)]:pt-2">
        {storeHref && (
          <a href={storeHref} title={collapsed ? "স্টোরে ফিরুন" : undefined} className={cn(linkClass, "text-slate-700 hover:bg-slate-50 focus-visible:outline-teal-700")}>
            <House aria-hidden="true" className="size-4 shrink-0" />
            <span className={labelClass}>স্টোরে ফিরুন</span>
          </a>
        )}
        <button type="button" disabled={isSigningOut} onClick={logout} title={collapsed ? logoutLabel : undefined} className={cn(linkClass, "w-full text-slate-700 hover:bg-red-50 hover:text-red-800 focus-visible:outline-teal-700 disabled:opacity-60")}>
          <LogOut aria-hidden="true" className="size-4 shrink-0" />
          <span className={labelClass}>{logoutLabel}</span>
        </button>
      </div>
    </div>
  );
}
