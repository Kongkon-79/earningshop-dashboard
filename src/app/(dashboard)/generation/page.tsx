import { generationNumbers } from "@/lib/backend-generations";
import GenerationContainer from "./_components/generation-container";

export default function GenerationPage({ searchParams }: { searchParams?: { level?: string | string[] } }) {
  const level = generationNumbers.find((number) => String(number) === searchParams?.level);
  return <GenerationContainer level={level} />;
}
