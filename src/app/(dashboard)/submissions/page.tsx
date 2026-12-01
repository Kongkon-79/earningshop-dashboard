import SubmissionsContainer from "./_components/submissions-container";

type Settings = { status?: string | string[]; page?: string | string[] };

export default function SubmissionsPage({ searchParams }: { searchParams?: Settings }) {
  const status = searchParams?.status;
  const filter = status === "approved" || status === "rejected" || status === "all" ? status : "pending";
  const rawPage = searchParams?.page;
  const page = typeof rawPage === "string" && /^\d{1,6}$/.test(rawPage) ? Math.max(1, Number(rawPage)) : 1;

  return <SubmissionsContainer filter={filter} page={page} />;
}
