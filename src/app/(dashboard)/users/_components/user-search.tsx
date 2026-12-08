"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

export default function UserSearch({ query }: { query: string }) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const timeoutRef = useRef<number | null>(null);
  const lastSubmittedRef = useRef(query);
  const observedQueryRef = useRef(query);

  const submitSearch = useCallback((searchValue: string) => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    const normalized = searchValue.trim().slice(0, 100);
    lastSubmittedRef.current = normalized;
    setIsDebouncing(false);

    const params = new URLSearchParams();
    if (normalized) params.set("q", normalized);
    startTransition(() => {
      router.replace(params.size ? `/users?${params.toString()}` : "/users", { scroll: false });
    });
  }, [router]);

  useEffect(() => {
    if (observedQueryRef.current === query) return;
    observedQueryRef.current = query;

    // Keep newer typing intact if an earlier debounced navigation finishes late.
    const hasUnsubmittedEdit = value.trim().slice(0, 100) !== lastSubmittedRef.current;
    if (!hasUnsubmittedEdit) {
      setValue(query);
      lastSubmittedRef.current = query;
    }
  }, [query, value]);

  useEffect(() => {
    const normalized = value.trim().slice(0, 100);
    if (normalized === query || normalized === lastSubmittedRef.current) {
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);
    const timeout = window.setTimeout(() => {
      timeoutRef.current = null;
      submitSearch(value);
    }, 400);
    timeoutRef.current = timeout;
    return () => {
      window.clearTimeout(timeout);
      if (timeoutRef.current === timeout) timeoutRef.current = null;
    };
  }, [query, submitSearch, value]);

  const isSearching = isDebouncing || isPending;

  return (
    <form
      action="/users"
      role="search"
      aria-label="ইউজার খুঁজুন"
      aria-busy={isSearching}
      onSubmit={(event) => {
        event.preventDefault();
        submitSearch(value);
      }}
      className="flex min-h-12 w-full max-w-[34rem] items-center rounded-2xl border border-slate-200 bg-[#faf9f5] pr-2 shadow-sm transition-[border-color,box-shadow] focus-within:border-teal-700 focus-within:ring-2 focus-within:ring-teal-700/20 sm:min-h-14"
    >
      <button
        type="submit"
        aria-label="সার্চ করুন"
        className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-teal-50 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 sm:size-12"
      >
        <Search aria-hidden="true" className="size-4" />
      </button>
      <input
        type="search"
        name="q"
        aria-label="নাম বা ইমেইল দিয়ে খুঁজুন"
        placeholder="নাম বা ইমেইল দিয়ে খুঁজুন"
        value={value}
        onChange={(event) => setValue(event.target.value.slice(0, 100))}
        maxLength={100}
        autoComplete="off"
        className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none sm:min-h-12 sm:text-base [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="সার্চ মুছুন"
          onClick={() => {
            setValue("");
            submitSearch("");
          }}
          className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
      {isSearching && (
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center text-teal-800">
          <LoaderCircle className="size-4 animate-spin" />
        </span>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {isSearching ? "ইউজার খোঁজা হচ্ছে" : ""}
      </span>
    </form>
  );
}
