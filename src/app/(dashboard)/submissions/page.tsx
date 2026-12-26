import SubmissionsContainer from "./_components/submissions-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

type Settings = { status?: string | string[]; kind?: string | string[]; page?: string | string[] };

export default async function SubmissionsPage({ searchParams }: { searchParams?: Settings }) {
  await requireDashboardPermission("submissions.manage");
  const status = searchParams?.status;
  const filter = status === "approved" || status === "rejected" || status === "all" ? status : "pending";
  // Client: জমা যাচাই is for টাস্ক only; কাজ withdraws are reviewed on the উইথড্র page.
  const kind = "task" as const;
  const rawPage = searchParams?.page;
  const page = typeof rawPage === "string" && /^\d{1,6}$/.test(rawPage) ? Math.max(1, Number(rawPage)) : 1;

  return <SubmissionsContainer filter={filter} kind={kind} page={page} />;
}
