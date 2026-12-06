import { UserRound } from "lucide-react";
import type { GenerationMember } from "@/lib/backend-generations";

export function GenerationMemberName({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-800">
        <UserRound aria-hidden="true" className="size-4" />
      </span>
      <span className="min-w-0 text-sm font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]">
        {name.trim() || "নাম পাওয়া যায়নি"}
      </span>
    </span>
  );
}

export default function GenerationMembers({ members }: { members: GenerationMember[] }) {
  return (
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
      {members.map(({ _id, fullName }) => (
        <li key={_id} className="min-w-0 px-3 py-2.5 sm:px-4">
          <GenerationMemberName name={fullName} />
        </li>
      ))}
    </ul>
  );
}
