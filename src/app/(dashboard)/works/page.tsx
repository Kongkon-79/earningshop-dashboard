import WorksContainer from "./_components/works-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function WorksPage({ searchParams }: { searchParams?: { tasksPage?: string | string[] } }) {
  await requireDashboardPermission("tasks.manage");
  const value = searchParams?.tasksPage;
  const tasksPage = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.max(1, Number(value)) : 1;
  return <WorksContainer tasksPage={tasksPage} kind="task" />;
}
