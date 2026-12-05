"use client";

import { BadgeCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatProductPrice } from "@/lib/product-catalog";
import { cn } from "@/lib/utils";
import { reviewPackagePurchase } from "./package-actions";
import type { PackagePurchase } from "./package-data";
import PackageDialog, { packageFieldClass, packageOutlineButton, packagePrimaryButton } from "./package-dialog";

export default function PackagePurchaseReview({ purchase }: { purchase: PackagePurchase }) {
  return (
    <div className="flex flex-wrap gap-2">
      <PackageDialog
        trigger={(
          <Button type="button" variant="outline" className={cn(packageOutlineButton, "border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800")}>
            <X aria-hidden="true" /> প্রত্যাখ্যান
          </Button>
        )}
        title="পারচেজ প্রত্যাখ্যান করুন"
        description={`“${purchase.packageName}” পারচেজের পেমেন্ট যাচাই করা না গেলে কারণ লিখে প্রত্যাখ্যান করুন।`}
        submitLabel="প্রত্যাখ্যান করুন"
        destructive
        onSubmit={(form) => reviewPackagePurchase(purchase._id, "reject", form)}
      >
        <label className="block space-y-1.5 text-sm font-medium">
          <span>কারণ <span className="font-normal text-slate-500">(ঐচ্ছিক)</span></span>
          <textarea name="note" rows={3} maxLength={500} placeholder="যেমন ট্রানজেকশন আইডি মেলেনি" className={cn(packageFieldClass, "resize-y py-2.5")} />
        </label>
      </PackageDialog>
      <PackageDialog
        trigger={(
          <Button type="button" className={packagePrimaryButton}>
            <BadgeCheck aria-hidden="true" /> পেমেন্ট যাচাই
          </Button>
        )}
        title="পেমেন্ট নিশ্চিত করুন"
        description={`লেনদেনের সঙ্গে জমা দেওয়া তথ্য মিলিয়ে দেখুন। অনুমোদন করলে “${purchase.packageName}” পারচেজটি সক্রিয় হবে।`}
        submitLabel="অনুমোদন করুন"
        onSubmit={(form) => reviewPackagePurchase(purchase._id, "approve", form)}
      >
        <dl className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-slate-600">জমা দেওয়া পরিমাণ</dt>
            <dd className="font-semibold text-emerald-800">{formatProductPrice(purchase.amount)}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-slate-600">ট্রানজেকশন আইডি</dt>
            <dd className="select-all break-all font-semibold">{purchase.transactionId}</dd>
          </div>
        </dl>
      </PackageDialog>
    </div>
  );
}
