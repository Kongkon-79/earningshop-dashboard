import { z } from "zod";
import { backendApiUrl } from "./backend-url";

export const generationNumbers = [1, 2, 3, 4, 5] as const;
export type GenerationNumber = (typeof generationNumbers)[number];

const generationNumber = z.literal(generationNumbers);
const member = z.object({
  _id: z.string().min(1),
  fullName: z.string(),
  referredBy: z.string().nullish(),
});
const generationLevel = z.object({ level: generationNumber, members: z.array(member) });
const generationTree = z.array(generationLevel).length(generationNumbers.length)
  .refine((levels) => levels.every(({ level }, index) => level === generationNumbers[index]));
const generationSummary = z.object({
  totalMembers: z.number().int().nonnegative(),
  levels: z.array(z.object({
    level: generationNumber,
    totalMembers: z.number().int().nonnegative(),
  })).length(generationNumbers.length)
    .refine((levels) => levels.every(({ level }, index) => level === generationNumbers[index])),
});

export type GenerationMember = z.infer<typeof member>;
export type GenerationLevel = z.infer<typeof generationLevel>;

async function readGeneration<T>(path: string, accessToken: string, dataSchema: z.ZodType<T>): Promise<T | null> {
  try {
    const response = await fetch(backendApiUrl(path), {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;

    const result = z.object({ success: z.literal(true), data: dataSchema }).safeParse(await response.json());
    return result.success ? result.data.data : null;
  } catch {
    return null;
  }
}

export function getGenerationTree(accessToken: string) {
  return readGeneration("/generations/tree", accessToken, generationTree);
}

export function getGenerationSummary(accessToken: string) {
  return readGeneration("/generations/summary", accessToken, generationSummary);
}

export async function getGenerationLevel(accessToken: string, level: GenerationNumber) {
  const result = await readGeneration(`/generations/level/${level}`, accessToken, generationLevel);
  return result?.level === level ? result : null;
}
