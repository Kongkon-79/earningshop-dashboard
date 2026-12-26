import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const submissionsPerPage = 12;
const submissionStatus = z.enum(["pending", "approved", "rejected"]);
export type SubmissionStatus = z.infer<typeof submissionStatus>;
export type SubmissionFilter = SubmissionStatus | "all";
export type SubmissionKindFilter = "all" | "task" | "work";
export type SubmissionDecision = "approve" | "reject" | "delete";
export const submissionId = /^[a-f0-9]{24}$/i;

const person = z.object({
  _id: z.string().optional(),
  fullName: z.string().nullish(),
  email: z.string().nullish(),
  phoneNumber: z.string().nullish(),
});
const webUrl = z.url({ protocol: /^https?$/ });

const submissionRecord = z.object({
  _id: z.string().regex(submissionId),
  taskTitle: z.string().nullish(),
  kind: z.enum(["task", "work"]).nullish(),
  taskId: z.union([z.string(), z.object({ title: z.string().nullish(), kind: z.enum(["task", "work"]).nullish() })]).nullish(),
  userId: z.union([z.string(), person]).nullish(),
  status: submissionStatus,
  reward: z.number().nonnegative().nullish(),
  claimedAmount: z.number().nonnegative().nullish(),
  approvedAmount: z.number().nonnegative().nullish(),
  imageUrl: z.string().nullish(),
  walletAddress: z.string().nullish(),
  paymentMethod: z.string().nullish(),
  phoneNumber: z.string().nullish(),
  note: z.string().nullish(),
  createdAt: z.string().nullish(),
  reviewedAt: z.string().nullish(),
}).transform(({ _id, taskTitle, kind, taskId, userId, status, reward, claimedAmount, approvedAmount, imageUrl, walletAddress, paymentMethod, phoneNumber, note, createdAt, reviewedAt }) => ({
  id: _id,
  taskTitle: taskTitle?.trim() || (typeof taskId === "object" ? taskId?.title?.trim() : undefined) || "কাজের জমা",
  kind: kind ?? (typeof taskId === "object" ? taskId?.kind ?? undefined : undefined) ?? "task",
  userId: typeof userId === "string" ? userId : userId?._id,
  userName: typeof userId === "object" ? userId?.fullName?.trim() || userId?.phoneNumber?.trim() || userId?.email?.trim() || undefined : undefined,
  status,
  reward: reward ?? undefined,
  claimedAmount: claimedAmount ?? undefined,
  approvedAmount: approvedAmount ?? undefined,
  imageUrl: webUrl.safeParse(imageUrl).data,
  /** Member's profile link (stored in walletAddress). */
  profileLink: walletAddress?.trim() || undefined,
  /** Permanent কাজ: where the member wants the money. */
  payoutMethod: paymentMethod?.trim() || undefined,
  payoutNumber: phoneNumber?.trim() || undefined,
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
  action?: { id: string; decision: SubmissionDecision; note?: string; amount?: number };
}) {
  const { action, query } = options;
  const id = action?.id ?? options.id;
  const path = id ? "/task/submissions/" + id : "/task/submissions";
  const reviewAction = action?.decision === "approve" || action?.decision === "reject";
  const body =
    action?.decision === "reject"
      ? JSON.stringify({ note: action.note })
      : action?.decision === "approve" && (action.amount !== undefined || action.note)
        ? JSON.stringify({
            ...(action.amount !== undefined ? { amount: action.amount } : {}),
            ...(action.note ? { note: action.note } : {}),
          })
        : undefined;
  return fetch(backendApiUrl(reviewAction ? path + "/" + action.decision : path, query), {
    method: reviewAction ? "PATCH" : action?.decision === "delete" ? "DELETE" : "GET",
    headers: {
      Authorization: "Bearer " + accessToken,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}

export async function getSubmissions(
  accessToken: string,
  filter: SubmissionFilter,
  page: number,
  kind: SubmissionKindFilter = "all",
) {
  try {
    const query = new URLSearchParams({ page: String(page), limit: String(submissionsPerPage), sortBy: "createdAt", sortOrder: "desc" });
    if (filter !== "all") query.set("status", filter);
    if (kind !== "all") query.set("kind", kind);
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
