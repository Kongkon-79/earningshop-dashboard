"use client";

import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle, RefreshCw, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  getAdminAccounts, getAdminPermissions, saveAdminPermissions,
  type AdminAccountOption,
} from "./admin-permission-actions";
import { adminPermissionOptions } from "./admin-permission-options";

export default function AdminPermissionForm({ initialAdmins, initialAdminLoadError }: {
  initialAdmins: AdminAccountOption[];
  initialAdminLoadError: string;
}) {
  const submitting = useRef(false);
  const [admins, setAdmins] = useState(initialAdmins);
  const [adminLoadError, setAdminLoadError] = useState(initialAdminLoadError);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [loadedAdminId, setLoadedAdminId] = useState("");
  const [result, setResult] = useState<Awaited<ReturnType<typeof saveAdminPermissions>>>();
  const selectedAdmin = admins.find(({ id }) => id === selectedAdminId);

  async function refreshAdminList() {
    if (loadingAdmins || saving || loadingPermissions) return;
    setLoadingAdmins(true);
    setAdminLoadError("");
    try {
      const response = await getAdminAccounts();
      if (!response.success) {
        setAdminLoadError(response.message);
        return;
      }
      setAdmins(response.admins);
      if (!response.admins.some(({ id }) => id === selectedAdminId)) {
        setSelectedAdminId("");
        setLoadedAdminId("");
        setSelectedPermissions([]);
      }
    } catch {
      setAdminLoadError("Admin তালিকা লোড হয়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।");
    } finally {
      setLoadingAdmins(false);
    }
  }

  async function loadPermissions() {
    if (saving || loadingPermissions || !selectedAdminId) return;
    setLoadingPermissions(true);
    setResult(undefined);
    try {
      const loaded = await getAdminPermissions(selectedAdminId);
      if (!loaded.success) {
        setResult(loaded);
        return;
      }
      setSelectedPermissions(loaded.permissions);
      setLoadedAdminId(loaded.adminId.toLowerCase());
      setResult({ success: true, message: "বর্তমান অনুমতিগুলো লোড হয়েছে। প্রয়োজনমতো পরিবর্তন করে সংরক্ষণ করুন।" });
    } catch {
      setResult({ success: false, message: "অ্যাডমিনের অনুমতি লোড করা যায়নি। আবার চেষ্টা করুন।" });
    } finally {
      setLoadingPermissions(false);
    }
  }

  function selectAdmin(adminId: string) {
    setSelectedAdminId(adminId);
    setLoadedAdminId("");
    setSelectedPermissions([]);
    setResult(undefined);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const targetId = String(fields.get("adminId") ?? "").trim().toLowerCase();
    if (!loadedAdminId || loadedAdminId !== targetId) {
      setResult({ success: false, message: "প্রথমে এই অ্যাডমিনের বর্তমান অনুমতি লোড করুন, তারপর সংরক্ষণ করুন।" });
      return;
    }
    submitting.current = true;
    setSaving(true);
    setResult(undefined);
    try {
      const saved = await saveAdminPermissions(fields);
      setResult(saved);
    } catch {
      setResult({ success: false, message: "অনুমতি সংরক্ষণ করা যায়নি। সুপার অ্যাডমিন সেশনটি যাচাই করুন।" });
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={saving || loadingPermissions || loadingAdmins} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <fieldset disabled={saving || loadingPermissions || loadingAdmins} className="min-w-0 space-y-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="permission-admin-id" className="block text-sm font-semibold text-slate-900">অ্যাডমিন বেছে নিন</label>
            <Button type="button" variant="outline" onClick={() => void refreshAdminList()} disabled={saving || loadingPermissions || loadingAdmins} className="min-h-10 rounded-xl border-slate-300 px-3 text-sm">
              {loadingAdmins ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <RefreshCw aria-hidden="true" className="size-4" />}
              {loadingAdmins ? "তালিকা আপডেট হচ্ছে…" : "তালিকা রিফ্রেশ"}
            </Button>
          </div>

          {adminLoadError ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {adminLoadError} তালিকা রিফ্রেশ করে আবার চেষ্টা করুন।
            </div>
          ) : admins.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center">
              <UsersRound aria-hidden="true" className="mx-auto size-5 text-slate-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800">কোনো admin account পাওয়া যায়নি</p>
              <p className="mt-1 text-sm text-slate-600">Admin তৈরি হলে এই তালিকায় দেখা যাবে।</p>
            </div>
          ) : (
            <Select value={selectedAdminId} onValueChange={selectAdmin} disabled={loadingAdmins}>
              <SelectTrigger id="permission-admin-id" aria-describedby="permission-admin-help" className="min-h-12 rounded-xl border-slate-300 bg-white px-3 text-left">
                <SelectValue placeholder={loadingAdmins ? "Admin তালিকা লোড হচ্ছে…" : "নাম বা ইমেইল দেখে admin বেছে নিন"} />
              </SelectTrigger>
              <SelectContent className="max-h-72 rounded-xl border-slate-200 bg-white font-sans text-slate-900">
                {admins.map((admin) => (
                  <SelectItem key={admin.id} value={admin.id} className="min-h-11 rounded-lg py-2">
                    {admin.fullName} · {admin.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <p id="permission-admin-help" className="text-sm leading-relaxed text-slate-600">তালিকাটি backend থেকে `role=admin` দিয়ে আনা হয়েছে। নাম ও ইমেইল মিলিয়ে সঠিক account বেছে নিন।</p>

          {selectedAdmin && (
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-teal-100 bg-teal-50/70 p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-teal-800 ring-1 ring-teal-100">
                <UserRound aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-900">{selectedAdmin.fullName}</span>
                <span className="block truncate text-sm text-slate-600">{selectedAdmin.email}</span>
              </span>
              <span className="hidden shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 sm:inline-flex">Admin</span>
            </div>
          )}

          {selectedAdminId && <input type="hidden" name="adminId" value={selectedAdminId} />}
          <Button type="button" variant="outline" onClick={loadPermissions} disabled={saving || loadingPermissions || loadingAdmins || !selectedAdminId} className="min-h-11 rounded-xl border-slate-300">
            {loadingPermissions ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <RefreshCw aria-hidden="true" className="size-4" />}
            {loadingPermissions ? "অনুমতি লোড হচ্ছে…" : "বর্তমান অনুমতি লোড করুন"}
          </Button>
        </div>

        <fieldset disabled={!loadedAdminId || saving || loadingPermissions} className="min-w-0 space-y-2">
          <legend className="mb-2 font-semibold">কার্যকর অনুমতি</legend>
          <p className="rounded-xl border border-teal-100 bg-teal-50 px-3 py-2 text-sm leading-relaxed text-teal-900">
            নতুন admin ডিফল্টভাবে রেফারেল ও সেটিংস পাবে। এখানে অনুমতি দিলে সে নির্বাচিত অতিরিক্ত পেজগুলো ব্যবহার করতে পারবে।
          </p>
          <p className="pb-1 text-sm text-slate-600">আগে “বর্তমান অনুমতি লোড করুন” চাপুন, তারপর প্রয়োজনীয় ঘরগুলো বদলে সংরক্ষণ করুন। কোনো ঘর নির্বাচিত না থাকলে সব অনুমতি সরানো হবে।</p>
          {adminPermissionOptions.map(({ value, label, description }) => (
            <label key={value} className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50">
              <input
                type="checkbox"
                name="permissions"
                value={value}
                checked={selectedPermissions.includes(value)}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setSelectedPermissions((current) => checked
                    ? current.includes(value) ? current : [...current, value]
                    : current.filter((permission) => permission !== value));
                }}
                className="mt-0.5 size-4 shrink-0 accent-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              />
              <span className="min-w-0">
                <span className="block font-semibold text-slate-900">{label}</span>
                <span className="block text-sm leading-relaxed text-slate-600">{description}</span>
              </span>
            </label>
          ))}
          {loadedAdminId && <input type="hidden" name="loadedAdminId" value={loadedAdminId} />}
          {selectedPermissions.filter((permission) => !adminPermissionOptions.some(({ value }) => value === permission)).map((permission) => (
            <input key={permission} type="hidden" name="permissions" value={permission} />
          ))}
          {selectedPermissions.some((permission) => !adminPermissionOptions.some(({ value }) => value === permission)) && (
            <p className="text-sm text-slate-600">আগে থেকে থাকা অন্য অনুমতিগুলোও সংরক্ষিত থাকবে।</p>
          )}
        </fieldset>

        {result && (
          <p role={result.success ? "status" : "alert"} className={`rounded-xl px-3 py-2 text-sm ${result.success ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>
            {result.message}
          </p>
        )}
        <Button type="submit" className="min-h-11 w-full whitespace-normal rounded-xl bg-teal-900 px-4 text-white hover:bg-teal-800 sm:w-auto">
          <ShieldCheck aria-hidden="true" />
          {saving ? "সংরক্ষণ হচ্ছে…" : "অনুমতির তালিকা সংরক্ষণ করুন"}
        </Button>
      </fieldset>
    </form>
  );
}
