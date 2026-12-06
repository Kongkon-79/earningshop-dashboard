import { ChevronDown } from "lucide-react";
import type { GenerationLevel, GenerationMember, GenerationNumber } from "@/lib/backend-generations";
import { GenerationMemberName } from "../../_components/generation-members";

type Branch = GenerationMember & { level: GenerationNumber; children: Branch[] };

function GenerationBranches({ branches }: { branches: Branch[] }) {
  return (
    <ul className="space-y-2">
      {branches.map((branch) => (
        <li key={branch._id} className="min-w-0">
          {branch.children.length > 0 ? (
            <details className="group/branch">
              <summary className="flex min-h-12 min-w-0 cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 hover:border-teal-300 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700 sm:px-3 [&::-webkit-details-marker]:hidden">
                <GenerationMemberName name={branch.fullName} />
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-900">
                  <span className="sr-only">সরাসরি সদস্য </span>
                  {branch.children.length.toLocaleString("bn-BD")}
                  <ChevronDown aria-hidden="true" className="size-4 group-open/branch:rotate-180" />
                </span>
              </summary>
              <div className="ml-2 border-l border-teal-200 pb-1 pl-2 pt-2 sm:ml-4 sm:pl-3">
                <GenerationBranches branches={branch.children} />
              </div>
            </details>
          ) : (
            <div className="rounded-xl border border-slate-200 px-2.5 py-2 sm:px-3">
              <GenerationMemberName name={branch.fullName} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function GenerationTree({ levels }: { levels: GenerationLevel[] }) {
  const branches = levels.flatMap(({ level, members }) =>
    members.map((member): Branch => ({ ...member, level, children: [] })),
  );
  const byId = new Map(branches.map((branch) => [branch._id, branch]));
  const roots: Branch[] = [];

  for (const branch of branches) {
    const parent = branch.referredBy ? byId.get(branch.referredBy) : undefined;
    if (parent && parent.level + 1 === branch.level) parent.children.push(branch);
    else roots.push(branch);
  }

  return <GenerationBranches branches={roots} />;
}
