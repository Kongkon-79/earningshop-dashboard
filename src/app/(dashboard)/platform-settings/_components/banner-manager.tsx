"use client";

import { ImagePlus, LoaderCircle, Pencil, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createBanner, deleteBanner, updateBanner } from "./banner-actions";

export type BannerPlacement = "dashboard" | "home" | "both";
export type Banner = {
  _id: string;
  image?: string | null;
  heading?: string | null;
  description?: string | null;
  placement?: BannerPlacement | null;
};

const placementLabels: Record<BannerPlacement, string> = {
  home: "ওয়েবসাইট হোমপেজ",
  dashboard: "ইউজার ড্যাশবোর্ড",
  both: "হোমপেজ ও ড্যাশবোর্ড দুইটাতেই",
};

const field = "mt-1.5 block h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm";
const fileField = "mt-1.5 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm";

function BannerFields({ banner, imageRequired }: { banner?: Banner; imageRequired: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold sm:col-span-2">
        {imageRequired ? "ছবি" : "নতুন ছবি (বদলাতে চাইলে)"} {imageRequired && <span className="text-red-700">*</span>}
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required={imageRequired} className={fileField} />
        <span className="mt-1 block text-xs font-normal text-slate-600">চওড়া ছবি দিন (যেমন 1200×500), সর্বোচ্চ ৪ MB।</span>
      </label>
      <label className="text-sm font-semibold sm:col-span-2">
        কোথায় দেখাবে <span className="text-red-700">*</span>
        <select name="placement" required defaultValue={banner?.placement ?? (banner ? "dashboard" : "home")} className={field}>
          <option value="home">{placementLabels.home}</option>
          <option value="dashboard">{placementLabels.dashboard}</option>
          <option value="both">{placementLabels.both}</option>
        </select>
      </label>
      <label className="text-sm font-semibold">
        শিরোনাম (ঐচ্ছিক)
        <input name="heading" maxLength={150} defaultValue={banner?.heading ?? ""} className={field} />
      </label>
      <label className="text-sm font-semibold">
        ছোট লেখা (ঐচ্ছিক)
        <input name="description" maxLength={500} defaultValue={banner?.description ?? ""} className={field} />
      </label>
    </div>
  );
}

function BannerRow({ banner }: { banner: Banner }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy("save");
    try {
      const result = await updateBanner(banner._id, new FormData(event.currentTarget));
      if (!result.success) return void toast.error(result.message);
      toast.success("ব্যানার আপডেট হয়েছে।");
      setEditing(false);
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (busy || !window.confirm("এই স্লাইড ছবিটি মুছে ফেলবেন?")) return;
    setBusy("delete");
    try {
      const result = await deleteBanner(banner._id);
      if (!result.success) return void toast.error(result.message);
      toast.success("ব্যানার মুছে ফেলা হয়েছে।");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="space-y-3 rounded-xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center gap-3">
        {banner.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner.image} alt={banner.heading || "স্লাইড ছবি"} className="h-20 w-40 shrink-0 rounded-lg border object-cover" />
        ) : (
          <span className="grid h-20 w-40 shrink-0 place-items-center rounded-lg border border-dashed text-xs text-slate-500">ছবি নেই</span>
        )}
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-slate-900">{banner.heading || "শিরোনাম নেই"}</p>
          <p className="mt-1 inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
            {placementLabels[banner.placement ?? "dashboard"]}
          </p>
          {banner.description && <p className="text-slate-600">{banner.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => setEditing((value) => !value)} disabled={Boolean(busy)} className="h-10 rounded-lg">
            {editing ? <X aria-hidden="true" className="size-4" /> : <Pencil aria-hidden="true" className="size-4" />}
            {editing ? "বন্ধ" : "এডিট"}
          </Button>
          <Button type="button" variant="outline" onClick={remove} disabled={Boolean(busy)} className="h-10 rounded-lg border-rose-200 text-rose-700 hover:bg-rose-50">
            {busy === "delete" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Trash2 aria-hidden="true" className="size-4" />}
            মুছুন
          </Button>
        </div>
      </div>
      {editing && (
        <form onSubmit={save} className="space-y-3 rounded-lg bg-slate-50 p-3">
          <fieldset disabled={Boolean(busy)}>
            <BannerFields banner={banner} imageRequired={false} />
          </fieldset>
          <Button type="submit" disabled={Boolean(busy)} className="h-10 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
            {busy === "save" && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />} সংরক্ষণ করুন
          </Button>
        </form>
      )}
    </li>
  );
}

/** Slider images for the website homepage and/or the member dashboard. */
export default function BannerManager({ banners }: { banners: Banner[] | null }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await createBanner(new FormData(event.currentTarget));
      if (!result.success) return void toast.error(result.message);
      formRef.current?.reset();
      toast.success("নতুন স্লাইড ছবি যোগ হয়েছে।");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-bold">স্লাইডার ছবি</h2>
        <p className="mt-1 text-sm text-slate-600">
          ওয়েবসাইটের হোমপেজ আর ইউজার ড্যাশবোর্ডের উপরে যে ছবিগুলো স্লাইড হয়। প্রতিটা ছবির জন্য কোথায় দেখাবে বেছে নিন। প্রতিটা জায়গায় সর্বশেষ ৮টি ছবি দেখাবে, নতুনটা আগে।
        </p>
        <p className="mt-1 text-sm text-slate-600">
          হোমপেজের জন্য কোনো ছবি না থাকলে ওয়েবসাইট আগের ৩টা ডিফল্ট স্লাইড দেখায়। হোমপেজের জন্য একটা ছবি যোগ করলেই ডিফল্টগুলো সরে যাবে।
        </p>
      </div>

      {banners === null ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">ছবির তালিকা লোড করা যায়নি।</p>
      ) : banners.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-600">এখনও কোনো স্লাইড ছবি নেই।</p>
      ) : (
        <ul className="space-y-3">
          {banners.map((banner) => <BannerRow key={banner._id} banner={banner} />)}
        </ul>
      )}

      <form ref={formRef} onSubmit={add} className="space-y-3 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 p-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-900"><ImagePlus aria-hidden="true" className="size-4" /> নতুন স্লাইড ছবি যোগ করুন</h3>
        <fieldset disabled={busy}>
          <BannerFields imageRequired />
        </fieldset>
        <Button type="submit" disabled={busy} className="h-10 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
          {busy && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />} ছবি যোগ করুন
        </Button>
      </form>
    </section>
  );
}
