"use client";

import { ImagePlus, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { deleteProduct, saveProduct } from "./product-actions";
import type { ManagedProduct } from "./product-data";
import ProductPhoto from "./product-photo";
import { productImageHint, validateProductImage } from "./product-image";

const focusClass = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const buttonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold disabled:opacity-60 ${focusClass}`;
const primaryClass = `${buttonClass} bg-emerald-800 text-white shadow-sm hover:bg-emerald-900`;
const secondaryClass = `${buttonClass} border border-slate-200 bg-white text-slate-800 hover:bg-slate-50`;
const dangerClass = `${buttonClass} border border-red-200 bg-white text-red-700 hover:bg-red-50`;
const dialogClass = "max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-xl overflow-y-auto rounded-2xl bg-[#faf9f5] p-4 sm:p-6 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center";
const fieldClass = "mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white/75 px-3 py-2 text-base font-normal text-slate-900 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700";

export function ProductEditor({ product }: { product?: ManagedProduct }) {
  const router = useRouter();
  const imageHintId = useId();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [removedImages, setRemovedImages] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const status = product?.status || "active";
  const defaults = {
    name: product?.name ?? "",
    description: product?.description ?? "",
    category: product?.category || "Baby Products",
    originalPrice: product?.originalPrice ?? "",
    discountPrice: product?.discountPrice ?? "",
    rewardTokens: product?.rewardTokens ?? 0,
    tokenPrice: product?.tokenPrice ?? "",
    status,
  };
  const title = product ? "প্রোডাক্ট সম্পাদনা" : "নতুন প্রোডাক্ট";
  const imageName = selectedImage?.name;
  const savedImage = product?.images.find((source) => !removedImages.includes(source));
  const selectedPreview = selectedImage ? previewUrl : undefined;
  const previewSource = selectedPreview ?? savedImage;

  useEffect(() => {
    if (!open || !selectedImage || validateProductImage(selectedImage)) {
      setPreviewUrl(undefined);
      return;
    }

    const source = URL.createObjectURL(selectedImage);
    setPreviewUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [open, selectedImage]);

  function removePreview() {
    if (selectedImage) {
      if (imageInputRef.current) imageInputRef.current.value = "";
      setSelectedImage(null);
    } else if (savedImage) {
      setRemovedImages((current) => [...current, savedImage]);
    }
    setError("");
    imageInputRef.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    if (product) {
      for (const [name, initial] of Object.entries(defaults)) {
        if (String(fields.get(name)).trim() === String(initial).trim()) fields.delete(name);
      }
    }
    const image = fields.get("image");
    if (image && typeof image !== "string" && image.name) {
      const imageError = validateProductImage(image);
      if (imageError) {
        setError(imageError);
        return;
      }
    } else {
      fields.delete("image");
      for (const source of removedImages) fields.append("removeImage", source);
    }

    if (product && Array.from(fields.keys()).length === 0) {
      setOpen(false);
      return;
    }

    setError("");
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
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (pending) return;
      if (next) {
        setError("");
        setSelectedImage(null);
        setRemovedImages([]);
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
        <form onSubmit={submit} aria-busy={pending} className="min-w-0">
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
              <label className="block min-w-0 text-sm font-semibold text-slate-800">
                রিওয়ার্ড টোকেন
                <input name="rewardTokens" type="number" min={0} max={Number.MAX_SAFE_INTEGER} step={1} inputMode="numeric" defaultValue={defaults.rewardTokens} className={fieldClass} />
              </label>
              <label className="block min-w-0 text-sm font-semibold text-slate-800">
                টোকেন মূল্য (ঐচ্ছিক)
                <input name="tokenPrice" type="number" min={1} max={Number.MAX_SAFE_INTEGER} step={1} inputMode="numeric" placeholder="যেমন, ২০০" defaultValue={defaults.tokenPrice} className={fieldClass} />
              </label>
            </div>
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
                  aria-describedby={imageHintId}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0] ?? null;
                    setSelectedImage(file);
                    setError(file ? validateProductImage(file) ?? "" : "");
                  }}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
                <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
                  <ImagePlus className="size-4" /> ছবি বাছুন
                </span>
                <span aria-hidden="true" title={imageName || undefined} className="min-w-0 flex-[1_1_7rem] truncate text-xs font-normal text-slate-600">
                  {imageName || "কোনো ফাইল বাছাই করা হয়নি"}
                </span>
              </span>
              <span id={imageHintId} className="mt-1 block text-xs font-normal text-slate-600">
                {productImageHint}
                {Boolean(product?.images.length) && " নতুন ছবি বাছলে আগের ছবিগুলো বদলে যাবে।"}
              </span>
            </label>
            {(previewSource || selectedImage) && (
              <div className="relative min-w-0">
                <ProductPhoto
                  src={previewSource}
                  alt={selectedPreview ? "নির্বাচিত প্রোডাক্টের ছবি" : "বর্তমান প্রোডাক্টের ছবি"}
                  preview
                />
                <button
                  type="button"
                  onClick={removePreview}
                  aria-label={selectedImage ? "নির্বাচিত ছবি বাতিল করুন" : "সংরক্ষিত ছবি সরান"}
                  title={selectedImage ? "নির্বাচিত ছবি বাতিল করুন" : "সংরক্ষিত ছবি সরান"}
                  className={`absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm hover:border-red-200 hover:bg-red-50 hover:text-red-700 ${focusClass}`}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
            )}
            {removedImages.length > 0 && !selectedImage && (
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
