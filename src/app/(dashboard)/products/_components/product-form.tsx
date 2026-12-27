"use client";

import { ImagePlus, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { formatProductPrice } from "@/lib/product-catalog";
import { toast } from "sonner";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { deleteProduct, loadProduct, saveProduct } from "./product-actions";
import type { ManagedProduct } from "./product-data";
import ProductPhoto from "./product-photo";
import { validateProductImages } from "./product-image";

const focusClass = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const buttonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold disabled:opacity-60 ${focusClass}`;
const primaryClass = `${buttonClass} bg-emerald-800 text-white shadow-sm hover:bg-emerald-900`;
const secondaryClass = `${buttonClass} border border-slate-200 bg-white text-slate-800 hover:bg-slate-50`;
const dangerClass = `${buttonClass} border border-red-200 bg-white text-red-700 hover:bg-red-50`;
const dialogClass = "max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-xl overflow-y-auto rounded-2xl bg-[#faf9f5] p-4 sm:p-6 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center";
const fieldClass = "mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white/75 px-3 py-2 text-base font-normal text-slate-900 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700";

type ProfitInputs = { sale: string; purchase: string; reward: string; resell: string; resellPercent: string };

const toNumber = (value: string) => {
  const number = Number(value);
  return value.trim() !== "" && Number.isFinite(number) ? number : null;
};
const round2 = (value: number) => Math.round(value * 100) / 100;

/** Live per-piece breakdown, same formula as the backend (product-profit.ts). */
function ProfitPreview({ inputs, rewardRate }: { inputs: ProfitInputs; rewardRate: number }) {
  const sale = toNumber(inputs.sale);
  const purchase = toNumber(inputs.purchase);
  const fixedToken = toNumber(inputs.reward) ?? 0;
  const token = fixedToken > 0 ? round2(fixedToken) : sale === null ? 0 : round2((sale * rewardRate) / 100);
  // A % commission (if set) wins over the fixed ৳ amount, same as the server.
  const resellPercent = Math.max(0, toNumber(inputs.resellPercent) ?? 0);
  const resell = resellPercent > 0 && sale !== null
    ? Math.round(sale * resellPercent) / 100
    : Math.max(0, toNumber(inputs.resell) ?? 0);

  if (sale === null || purchase === null) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 px-3 py-2 text-sm text-slate-600">
        ক্রয় মূল্য আর বিক্রয়মূল্য দিলে এখানে লাভ ও নিট লাভ দেখাবে।
      </p>
    );
  }

  const profit = round2(sale - purchase);
  const net = round2(profit - token - resell);
  const row = "flex items-center justify-between gap-3";
  return (
    <div aria-live="polite" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700">
      <p className="mb-1.5 font-semibold text-slate-900">লাভের হিসাব (প্রতি পিস)</p>
      <p className={row}><span>বিক্রয়মূল্য − ক্রয় মূল্য</span><span>{formatProductPrice(sale)} − {formatProductPrice(purchase)}</span></p>
      <p className={`${row} font-semibold`}><span>লাভ</span><span className={profit < 0 ? "text-red-700" : "text-slate-900"}>{formatProductPrice(profit)}</span></p>
      <p className={row}><span>− শপিং টোকেন{fixedToken > 0 ? "" : ` (সেটিংসের ${rewardRate.toLocaleString("bn-BD")}%)`}</span><span>{formatProductPrice(token)}</span></p>
      <p className={row}><span>− রিসেলিং কমিশন</span><span>{formatProductPrice(resell)}</span></p>
      <p className={`${row} mt-1.5 border-t border-slate-200 pt-1.5 font-bold`}>
        <span>নিট লাভ</span>
        <span className={net < 0 ? "text-red-700" : "text-emerald-800"}>{formatProductPrice(net)}</span>
      </p>
    </div>
  );
}

export function ProductEditor({ product, rewardRate = 0 }: { product?: ManagedProduct; rewardRate?: number }) {
  const router = useRouter();
  const imageHintId = useId();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [details, setDetails] = useState<ManagedProduct>();
  const [detailError, setDetailError] = useState("");
  const detailRequest = useRef(0);
  const saving = useRef(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const status = details?.status || "active";
  const defaults = {
    name: details?.name ?? "",
    description: details?.description ?? "",
    category: details?.category || "Baby Products",
    originalPrice: details?.originalPrice ?? "",
    discountPrice: details?.discountPrice ?? "",
    purchasePrice: details?.purchasePrice ?? "",
    rewardTokens: details?.rewardTokens ?? 0,
    productCode: details?.productCode ?? "",
    resellCommission: details?.resellCommission ?? 0,
    resellCommissionPercent: details?.resellCommissionPercent ?? 0,
    status,
  };
  const [profitInputs, setProfitInputs] = useState<ProfitInputs>({ sale: "", purchase: "", reward: "0", resell: "0", resellPercent: "0" });
  const title = product ? "প্রোডাক্ট সম্পাদনা" : "নতুন প্রোডাক্ট";
  const hasNewImages = selectedImages.length > 0;
  const imageNames = selectedImages.map((image) => image.name).join(", ");
  const previews = hasNewImages ? previewUrls : (details?.images ?? []).filter((source) => !removedImages.includes(source));

  useEffect(() => {
    const urls = open ? selectedImages.map((image) => URL.createObjectURL(image)) : [];
    setPreviewUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [open, selectedImages]);

  useEffect(() => {
    if (!open) return;
    setProfitInputs({
      sale: String(details?.discountPrice ?? ""),
      purchase: String(details?.purchasePrice ?? ""),
      reward: String(details?.rewardTokens ?? 0),
      resell: String(details?.resellCommission ?? 0),
      resellPercent: String(details?.resellCommissionPercent ?? 0),
    });
  }, [open, details]);

  function trackProfit(form: HTMLFormElement) {
    const value = (name: string) => String(new FormData(form).get(name) ?? "");
    setProfitInputs({
      sale: value("discountPrice"),
      purchase: value("purchasePrice"),
      reward: value("rewardTokens"),
      resell: value("resellCommission"),
      resellPercent: value("resellCommissionPercent"),
    });
  }

  async function readDetails(id: string) {
    const request = ++detailRequest.current;
    setDetails(undefined);
    setDetailError("");
    try {
      const result = await loadProduct(id);
      if (request !== detailRequest.current) return;
      if (result.success) setDetails(result.product);
      else setDetailError(result.message);
    } catch {
      if (request === detailRequest.current) setDetailError("প্রোডাক্টের বিস্তারিত লোড করা যায়নি।");
    }
  }

  function removePreview(source: string, index: number) {
    if (hasNewImages) setSelectedImages((current) => current.filter((_, position) => position !== index));
    else setRemovedImages((current) => [...current, source]);
    setError("");
    imageInputRef.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || (product && !details)) return;
    const fields = new FormData(event.currentTarget);
    if (details) {
      for (const [name, initial] of Object.entries(defaults)) {
        if (String(fields.get(name)).trim() === String(initial).trim()) fields.delete(name);
      }
    }
    fields.delete("image");
    if (hasNewImages) {
      const imageError = validateProductImages(selectedImages);
      if (imageError) {
        setError(imageError);
        return;
      }
      for (const image of selectedImages) fields.append("image", image, image.name);
    } else {
      for (const source of removedImages) fields.append("removeImage", source);
    }

    if (product && Array.from(fields.keys()).length === 0) {
      setOpen(false);
      return;
    }

    setError("");
    saving.current = true;
    setPending(true);
    try {
      const result = await saveProduct(product?.id ?? null, fields);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setOpen(false);
      toast.success(product ? "প্রোডাক্ট আপডেট হয়েছে।" : "নতুন প্রোডাক্ট যোগ হয়েছে।");
      if (!product) router.replace("/products");
    } catch {
      setError("প্রোডাক্ট সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (saving.current) return;
      if (next) {
        setError("");
        setSelectedImages([]);
        setRemovedImages([]);
        if (product) void readDetails(product.id);
      } else {
        detailRequest.current++;
      }
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        {product ? (
          <button type="button" aria-label={`${product.name} সম্পাদনা করুন`} className={secondaryClass}>
            <Pencil aria-hidden="true" className="size-4" />
          </button>
        ) : (
          <button id="new-product" type="button" className={primaryClass}>
            <Plus aria-hidden="true" className="size-5" /> নতুন প্রোডাক্ট
          </button>
        )}
      </DialogTrigger>
      <DialogContent closeLabel="প্রোডাক্ট ফর্ম বন্ধ করুন" className={dialogClass}>
        <DialogTitle className="pr-12 text-xl font-bold leading-snug text-slate-900">{title}</DialogTitle>
        <DialogDescription className="sr-only">প্রোডাক্টের তথ্য দিয়ে সংরক্ষণ করুন।</DialogDescription>
        {product && !details ? (
          <div className="space-y-3 py-2 text-sm text-slate-700">
            <p role={detailError ? "alert" : "status"}>{detailError || "প্রোডাক্টের বিস্তারিত লোড হচ্ছে…"}</p>
            {detailError && <button type="button" className={secondaryClass} onClick={() => void readDetails(product.id)}>আবার চেষ্টা করুন</button>}
          </div>
        ) : (
        <form onSubmit={submit} onInput={(event) => trackProfit(event.currentTarget)} aria-busy={pending} className="min-w-0">
          <fieldset disabled={pending} className="grid min-w-0 gap-3.5 sm:gap-4">
            <label className="block text-sm font-semibold text-slate-800">
              প্রোডাক্টের নাম
              <input name="name" placeholder="যেমন, বেবি ফিডিং বোতল" defaultValue={defaults.name} required maxLength={160} className={fieldClass} />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              বর্ণনা
              <textarea name="description" placeholder="প্রোডাক্টের আকার, উপাদান ও ব্যবহার লিখুন" defaultValue={defaults.description} rows={3} maxLength={3000} className={`${fieldClass} min-h-20 resize-y`} />
            </label>
            <div className="grid min-w-0 gap-3.5 sm:grid-cols-2 sm:gap-4">
              <label className="block min-w-0 text-sm font-semibold text-slate-800">
                মূল দাম (৳)
                <input name="originalPrice" type="number" min={0} step="any" inputMode="decimal" placeholder="যেমন, ৩২০" defaultValue={defaults.originalPrice} required className={fieldClass} />
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800">
                বিক্রয়মূল্য (৳)
                <input name="discountPrice" type="number" min={0} step="any" inputMode="decimal" placeholder="যেমন, ৩০০" defaultValue={defaults.discountPrice} required className={fieldClass} />
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800 sm:col-span-2">
                ক্রয় মূল্য (৳)
                <input name="purchasePrice" type="number" min={0} step="any" inputMode="decimal" placeholder="যেমন, ২৮০" defaultValue={defaults.purchasePrice} className={fieldClass} />
                <span className="mt-1 block text-xs font-normal text-slate-600">
                  শুধু অ্যাডমিন দেখবে। ওয়েবসাইটে বা কাস্টমারের কাছে কখনো দেখাবে না।
                </span>
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800 sm:col-span-2">
                প্রোডাক্ট কোড (ওয়েবসাইটে কার্ডে দেখাবে)
                <input name="productCode" type="text" maxLength={60} placeholder="যেমন, BP-101" defaultValue={defaults.productCode} className={fieldClass} />
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800">
                রিসেলিং কমিশন / পিস (৳)
                <input name="resellCommission" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={defaults.resellCommission} className={fieldClass} />
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800">
                অথবা রিসেলিং কমিশন (%) (ঐচ্ছিক)
                <input name="resellCommissionPercent" type="number" min={0} max={100} step="0.01" inputMode="decimal" placeholder="যেমন, ৫" defaultValue={defaults.resellCommissionPercent} className={fieldClass} />
                <span className="mt-1 block text-xs font-normal text-slate-600">
                  বিক্রয়মূল্যের % হিসেবে। % দিলে ৳ এর ঘর বাদ দিয়ে এটাই হিসাব হবে; দাম বদলালে কমিশনও অটো বদলাবে। ০ রাখলে উপরের ৳ অনুযায়ী।
                </span>
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800 sm:col-span-2">
                শপিং টোকেন রিওয়ার্ড / পিস (৳) (ঐচ্ছিক)
                <input name="rewardTokens" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={defaults.rewardTokens} className={fieldClass} />
                <span className="mt-1 block text-xs font-normal text-slate-600">
                  শুধুমাত্র স্থায়ী সদস্যরা ডেলিভারির পর এই টোকেন পাবেন (০ রাখলে সেটিংসের % অনুযায়ী যোগ হবে)। সাধারণ কাস্টমার এটি দেখবে না।
                </span>
              </label>
            </div>
            <ProfitPreview inputs={profitInputs} rewardRate={rewardRate} />
            <label className="block text-sm font-semibold text-slate-800">
              ক্যাটাগরি
              <input name="category" placeholder="যেমন, Baby Products" defaultValue={defaults.category} required maxLength={120} className={fieldClass} />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              প্রোডাক্টের ছবি (ঐচ্ছিক)
              <span className="relative mt-1.5 flex min-h-12 min-w-0 flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/75 p-2 shadow-sm focus-within:outline focus-within:outline-2 focus-within:outline-emerald-700">
                <input
                  ref={imageInputRef}
                  type="file"
                  name="image"
                  accept="image/*"
                  multiple
                  aria-describedby={imageHintId}
                  onChange={(event) => {
                    const files = Array.from(event.currentTarget.files ?? []);
                    const error = validateProductImages(files);
                    if (error) {
                      event.currentTarget.value = "";
                      setError(error);
                      return;
                    }
                    setSelectedImages(files);
                    setError("");
                  }}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
                <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
                  <ImagePlus className="size-4" /> ছবি বাছুন
                </span>
                <span aria-live="polite" title={imageNames || undefined} className="min-w-0 flex-[1_1_7rem] truncate text-xs font-normal text-slate-600">
                  {imageNames || "কোনো ফাইল বাছাই করা হয়নি"}
                </span>
              </span>
              <span id={imageHintId} className="mt-1 block text-xs font-normal text-slate-600">
                সব ছবির মোট আকার সর্বোচ্চ ৪ এমবি।
                {Boolean(details?.images.length) && " নতুন ছবি বাছলে আগের ছবিগুলো বদলে যাবে।"}
              </span>
            </label>
            {previews.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {previews.map((source, index) => (
                  <div key={source} className="relative min-w-0">
                    <ProductPhoto src={source} alt={(hasNewImages ? "নির্বাচিত ছবি " : "সংরক্ষিত ছবি ") + (index + 1).toLocaleString("bn-BD")} preview />
                    <button type="button" onClick={() => removePreview(source, index)}
                      aria-label={`${(index + 1).toLocaleString("bn-BD")} নম্বর ছবি সরান`}
                      className={`absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-red-50 hover:text-red-700 ${focusClass}`}>
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {removedImages.length > 0 && !hasNewImages && (
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-amber-50 px-3 py-1 text-sm text-amber-950">
                <p role="status">সংরক্ষণ করলে সরানো ছবি তালিকা থেকে বাদ যাবে।</p>
                <button
                  type="button"
                  onClick={() => {
                    setRemovedImages([]);
                    imageInputRef.current?.focus();
                  }}
                  className={`min-h-11 rounded-md px-1 font-semibold text-emerald-800 hover:underline ${focusClass}`}
                >
                  ফিরিয়ে আনুন
                </button>
              </div>
            )}
            <label className="block text-sm font-semibold text-slate-800">
              স্ট্যাটাস
              <select name="status" defaultValue={defaults.status} required className={fieldClass}>
                <option value="active">সক্রিয়</option>
                <option value="inactive">নিষ্ক্রিয়</option>
                {status !== "active" && status !== "inactive" && <option value={status}>{status}</option>}
              </select>
            </label>
          </fieldset>
          {error && <p role="alert" className="mt-3 text-sm leading-relaxed text-red-800">{error}</p>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <button type="button" disabled={pending} className={secondaryClass}>বাতিল</button>
            </DialogClose>
            <button type="submit" disabled={pending} className={primaryClass}>
              {pending ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
            </button>
          </div>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ProductDelete({ product }: { product: ManagedProduct }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (pending) return;
    setError("");
    setPending(true);
    try {
      const result = await deleteProduct(product.id);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setOpen(false);
      toast.success("প্রোডাক্ট মুছে ফেলা হয়েছে।");
      requestAnimationFrame(() => document.getElementById("new-product")?.focus());
    } catch {
      setError("প্রোডাক্ট মুছে ফেলা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (pending) return;
      if (next) setError("");
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <button type="button" aria-label={`${product.name} মুছে ফেলুন`} className={dangerClass}>
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </DialogTrigger>
      <DialogContent closeLabel="বন্ধ করুন" className={`${dialogClass} max-w-md`}>
        <DialogTitle className="pr-12 text-lg font-bold leading-snug text-slate-900">প্রোডাক্ট মুছে ফেলবেন?</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed text-slate-600 [overflow-wrap:anywhere]">
          <strong>{product.name}</strong> ক্যাটালগ থেকে স্থায়ীভাবে মুছে যাবে।
        </DialogDescription>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <button type="button" disabled={pending} className={secondaryClass}>বাতিল</button>
          </DialogClose>
          <button type="button" disabled={pending} onClick={remove} className={`${buttonClass} bg-red-700 text-white hover:bg-red-800`}>
            {pending ? "মুছে ফেলা হচ্ছে…" : "মুছে ফেলুন"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function RetryProducts() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button type="button" disabled={pending} className={secondaryClass} onClick={() => startTransition(() => router.refresh())}>
      <RefreshCw aria-hidden="true" className="size-4" />
      {pending ? "লোড হচ্ছে…" : "আবার চেষ্টা করুন"}
    </button>
  );
}
