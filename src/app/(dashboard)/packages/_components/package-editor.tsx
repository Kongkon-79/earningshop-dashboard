"use client";

import { Pencil, Plus, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { changePackageStatus, savePackage } from "./package-actions";
import type { PackageRecord } from "./package-data";
import PackageDialog, { packageFieldClass, packageOutlineButton, packagePrimaryButton } from "./package-dialog";

const fieldLabel = "block min-w-0 space-y-1.5 text-sm font-medium text-slate-800";
const inputClass = cn(packageFieldClass, "h-11 md:text-base");

export function PackageEditor({ item }: { item?: PackageRecord }) {
  const title = item ? "প্যাকেজ সম্পাদনা" : "নতুন প্যাকেজ";

  return (
    <PackageDialog
      trigger={item ? (
        <Button type="button" variant="outline" className={packageOutlineButton} aria-label={`${item.name} সম্পাদনা করুন`}>
          <Pencil aria-hidden="true" /> এডিট
        </Button>
      ) : (
        <Button type="button" className={cn(packagePrimaryButton, "w-full sm:w-auto")}>
          <Plus aria-hidden="true" /> নতুন প্যাকেজ
        </Button>
      )}
      title={title}
      description="প্যাকেজের মূল্য, স্ট্যাটাস ও প্রতি জেনারেশনের কমিশন নির্ধারণ করুন।"
      submitLabel="সংরক্ষণ করুন"
      onSubmit={(form) => savePackage(item?._id ?? null, form)}
      successHref={item ? undefined : "/packages?tab=packages"}
    >
      <label className={fieldLabel}>
        <span>নাম <span className="text-rose-700" aria-hidden="true">*</span></span>
        <Input name="name" defaultValue={item?.name} required placeholder="যেমন স্টার্টার প্যাকেজ" className={inputClass} />
      </label>
      <label className={fieldLabel}>
        <span>বিবরণ <span className="font-normal text-slate-500">(ঐচ্ছিক)</span></span>
        <textarea name="description" rows={2} defaultValue={item?.description ?? ""} placeholder="প্যাকেজ সম্পর্কে সংক্ষেপে লিখুন" className={cn(packageFieldClass, "resize-y py-2.5")} />
      </label>
      <div className="grid min-w-0 grid-cols-1 gap-3.5 min-[400px]:grid-cols-2">
        <label className={fieldLabel}>
          <span>মূল্য (৳) <span className="text-rose-700" aria-hidden="true">*</span></span>
          <Input name="price" type="number" inputMode="decimal" min="0.01" step="0.01" defaultValue={item?.price ?? 70} placeholder="70" required className={inputClass} />
        </label>
        <label className={fieldLabel}>
          <span>জেনারেশন সংখ্যা <span className="text-rose-700" aria-hidden="true">*</span></span>
          <Input name="generationCount" type="number" inputMode="numeric" min={0} max={5} step={1} defaultValue={item?.generationCount ?? 5} placeholder="0–5" required className={inputClass} />
        </label>
        <label className={fieldLabel}>
          <span>প্রতি জেনারেশনে (৳) <span className="text-rose-700" aria-hidden="true">*</span></span>
          <Input name="perGeneration" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={item?.perGeneration ?? 4} placeholder="4" required className={inputClass} />
        </label>
        <label className={fieldLabel}>
          <span>সরাসরি রেফার বোনাস (৳) <span className="text-rose-700" aria-hidden="true">*</span></span>
          <Input name="referralBonus" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={item?.referralBonus ?? 30} placeholder="30" required className={inputClass} />
        </label>
        <label className={fieldLabel}>
          <span>সাব-অ্যাডমিন বোনাস (৳) <span className="text-rose-700" aria-hidden="true">*</span></span>
          <Input name="subAdminBonus" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={item?.subAdminBonus ?? 7} placeholder="7" required className={inputClass} />
        </label>
        <label className={fieldLabel}>
          <span>স্ট্যাটাস</span>
          <select name="status" defaultValue={item?.status ?? "active"} className={cn(packageFieldClass, "h-11")}>
            <option value="active">সক্রিয়</option>
            <option value="inactive">নিষ্ক্রিয়</option>
          </select>
        </label>
      </div>
    </PackageDialog>
  );
}

export function PackageAvailabilityButton({ item }: { item: PackageRecord }) {
  const activate = item.status === "inactive";
  const label = activate ? "সক্রিয় করুন" : "নিষ্ক্রিয় করুন";

  return (
    <PackageDialog
      trigger={(
        <Button
          type="button"
          variant="ghost"
          className={cn(
            "min-h-11 rounded-xl px-3",
            activate ? "text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900" : "text-rose-700 hover:bg-rose-50 hover:text-rose-800",
          )}
          aria-label={`${item.name} ${label}`}
        >
          <Power aria-hidden="true" /> {label}
        </Button>
      )}
      title={`প্যাকেজ ${label}`}
      description={activate
        ? `“${item.name}” সক্রিয় হলে ইউজাররা আবার এটি কিনতে পারবেন।`
        : `“${item.name}” নিষ্ক্রিয় করলে ইউজাররা নতুন করে এই প্যাকেজটি কিনতে পারবেন না।`}
      submitLabel={label}
      destructive={!activate}
      onSubmit={() => changePackageStatus(item._id, activate ? "active" : "inactive")}
    />
  );
}
