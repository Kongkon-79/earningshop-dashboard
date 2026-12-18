import SubmissionsContainer from "./_components/submissions-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

type Settings = { status?: string | string[]; kind?: string | string[]; page?: string | string[] };

export default async function SubmissionsPage({ searchParams }: { searchParams?: Settings }) {
  await requireDashboardPermission("submissions.manage");
  const status = searchParams?.status;
  const filter = status === "approved" || status === "rejected" || status === "all" ? status : "pending";
  const rawKind = searchParams?.kind;
  const kind = rawKind === "task" || rawKind === "work" ? rawKind : "all";
  const rawPage = searchParams?.page;
  const page = typeof rawPage === "string" && /^\d{1,6}$/.test(rawPage) ? Math.max(1, Number(rawPage)) : 1;

  return <SubmissionsContainer filter={filter} kind={kind} page={page} />;
}
