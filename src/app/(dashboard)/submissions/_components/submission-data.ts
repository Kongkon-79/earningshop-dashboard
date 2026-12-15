import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const submissionsPerPage = 12;
const submissionStatus = z.enum(["pending", "approved", "rejected"]);
export type SubmissionStatus = z.infer<typeof submissionStatus>;
export type SubmissionFilter = SubmissionStatus | "all";
export type SubmissionDecision = "approve" | "reject" | "delete";
export const submissionId = /^[a-f0-9]{24}$/i;

const person = z.object({ fullName: z.string().nullish() });
const webUrl = z.url({ protocol: /^https?$/ });

const submissionRecord = z.object({
  _id: z.string().regex(submissionId),
  taskTitle: z.string().nullish(),
  taskId: z.union([z.string(), z.object({ title: z.string().nullish() })]).nullish(),
  userId: z.union([z.string(), person]).nullish(),
  status: submissionStatus,
  reward: z.number().nonnegative().nullish(),
  imageUrl: z.string().nullish(),
  walletAddress: z.string().nullish(),
  note: z.string().nullish(),
  createdAt: z.string().nullish(),
  reviewedAt: z.string().nullish(),
}).transform(({ _id, taskTitle, taskId, userId, status, reward, imageUrl, walletAddress, note, createdAt, reviewedAt }) => ({
  id: _id,
  taskTitle: taskTitle?.trim() || (typeof taskId === "object" ? taskId?.title?.trim() : undefined) || "কাজের জমা",
  userName: typeof userId === "object" ? userId?.fullName?.trim() || undefined : undefined,
  status,
  reward: reward ?? undefined,
  imageUrl: webUrl.safeParse(imageUrl).data,
  /** Member's profile link (stored in walletAddress). */
  profileLink: walletAddress?.trim() || undefined,
  note: note?.trim() || undefined,
  createdAt: createdAt ?? undefined,
  reviewedAt: reviewedAt ?? undefined,
}));

export type AdminSubmission = z.infer<typeof submissionRecord>;

const listResponse = z.object({
  success: z.literal(true),
  data: z.array(z.unknown()),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

export function submissionRequest(accessToken: string, options: {
  query?: URLSearchParams;
  id?: string;
  action?: { id: string; decision: SubmissionDecision; note?: string };
}) {
  const { action, query } = options;
  const id = action?.id ?? options.id;
  const path = id ? "/task/submissions/" + id : "/task/submissions";
  const reviewAction = action?.decision === "approve" || action?.decision === "reject";
  return fetch(backendApiUrl(reviewAction ? path + "/" + action.decision : path, query), {
    method: reviewAction ? "PATCH" : action?.decision === "delete" ? "DELETE" : "GET",
    headers: {
      Authorization: "Bearer " + accessToken,
      ...(action?.decision === "reject" ? { "Content-Type": "application/json" } : {}),
    },
    body: action?.decision === "reject" ? JSON.stringify({ note: action.note }) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}

export async function getSubmissions(accessToken: string, filter: SubmissionFilter, page: number) {
  try {
    const query = new URLSearchParams({ page: String(page), limit: String(submissionsPerPage), sortBy: "createdAt", sortOrder: "desc" });
    if (filter !== "all") query.set("status", filter);
    const response = await submissionRequest(accessToken, { query });
    if (!response.ok) return { ok: false as const, status: response.status };
    const parsed = listResponse.parse(await response.json());
    const items = parsed.data.flatMap((item) => {
      const record = submissionRecord.safeParse(item);
      return record.success ? [record.data] : [];
    });
    if (parsed.data.length && !items.length) return { ok: false as const, status: 502 };
    return { ok: true as const, items, total: parsed.meta.total };
  } catch {
    return { ok: false as const, status: 502 };
  }
}

const detailResponse = z.object({ success: z.literal(true), data: submissionRecord });

export async function getSubmission(accessToken: string, id: string) {
  try {
    const response = await submissionRequest(accessToken, { id });
    if (!response.ok) return { ok: false as const, status: response.status };

    const result = detailResponse.safeParse(await response.json());
    if (!result.success || result.data.data.id !== id) return { ok: false as const, status: 502 };
    return { ok: true as const, submission: result.data.data };
  } catch {
    return { ok: false as const, status: 502 };
  }
}
