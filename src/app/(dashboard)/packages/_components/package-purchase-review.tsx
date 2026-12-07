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
            <BadgeCheck aria-hidden="true" /> {purchase.paymentMethod === "cod" ? "অর্ডার গ্রহণ" : "পেমেন্ট যাচাই"}
          </Button>
        )}
        title={purchase.paymentMethod === "cod" ? "ক্যাশ অন ডেলিভারি অর্ডার গ্রহণ করুন" : "পেমেন্ট নিশ্চিত করুন"}
        description={purchase.paymentMethod === "cod"
          ? `অর্ডারের তথ্য যাচাই করে গ্রহণ করুন। গ্রহণ করলে “${purchase.packageName}” প্যাকেজটি সক্রিয় হবে।`
          : `লেনদেনের সঙ্গে জমা দেওয়া তথ্য মিলিয়ে দেখুন। অনুমোদন করলে “${purchase.packageName}” পারচেজটি সক্রিয় হবে।`}
        submitLabel={purchase.paymentMethod === "cod" ? "অর্ডার গ্রহণ করুন" : "অনুমোদন করুন"}
        onSubmit={(form) => reviewPackagePurchase(purchase._id, "approve", form)}
      >
        <dl className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-slate-600">পেমেন্ট মাধ্যম</dt>
            <dd className="font-semibold">{purchase.paymentMethod === "cod" ? "ক্যাশ অন ডেলিভারি" : purchase.paymentMethod === "bkash" ? "বিকাশ" : purchase.paymentMethod === "nagad" ? "নগদ" : "রকেট"}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-slate-600">{purchase.paymentMethod === "cod" ? "প্যাকেজের মূল্য" : "জমা দেওয়া পরিমাণ"}</dt>
            <dd className="font-semibold text-emerald-800">{formatProductPrice(purchase.amount)}</dd>
          </div>
          {purchase.senderPhone && <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-slate-600">প্রেরকের নম্বর</dt>
            <dd className="select-all break-all font-semibold"><bdi dir="ltr">{purchase.senderPhone}</bdi></dd>
          </div>}
          {purchase.transactionId && <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-slate-600">ট্রানজেকশন আইডি</dt>
            <dd className="select-all break-all font-semibold"><bdi>{purchase.transactionId}</bdi></dd>
          </div>}
          {purchase.note && <div>
            <dt className="text-slate-600">ইউজারের নোট</dt>
            <dd className="mt-0.5 whitespace-pre-line font-medium">{purchase.note}</dd>
          </div>}
        </dl>
      </PackageDialog>
    </div>
  );
}
