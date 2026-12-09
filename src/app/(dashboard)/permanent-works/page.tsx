import WorksContainer from "../works/_components/works-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

/** "কাজ" – permanent outside work with no deadline. */
export default async function PermanentWorksPage({ searchParams }: { searchParams?: { tasksPage?: string | string[] } }) {
  await requireDashboardPermission("tasks.manage");
  const value = searchParams?.tasksPage;
  const tasksPage = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.max(1, Number(value)) : 1;
  return <WorksContainer tasksPage={tasksPage} kind="work" />;
}
