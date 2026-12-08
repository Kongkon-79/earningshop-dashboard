import VideosContainer from "./_components/videos-container";
import { requireDashboardPermission } from "@/lib/require-dashboard-permission";

export default async function VideosPage({ searchParams }: { searchParams?: { page?: string | string[] } }) {
  await requireDashboardPermission("videos.manage");
  const value = searchParams?.page;
  const page = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.max(1, Number(value)) : 1;

  return <VideosContainer page={page} />;
}
