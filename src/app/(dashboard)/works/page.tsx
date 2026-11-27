import WorksContainer from "./_components/works-container";

export default function WorksPage({ searchParams }: { searchParams?: { tasksPage?: string | string[] } }) {
  const value = searchParams?.tasksPage;
  const tasksPage = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.max(1, Number(value)) : 1;
  return <WorksContainer tasksPage={tasksPage} />;
}
