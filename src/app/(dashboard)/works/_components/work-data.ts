import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const worksPerPage = 12;

/** task = admin's own task with a deadline ("টাস্ক"); work = permanent outside work ("কাজ"). */
export type WorkKind = "task" | "work";
export const workKindMeta: Record<WorkKind, { noun: string; path: string }> = {
  task: { noun: "টাস্ক", path: "/works" },
  work: { noun: "কাজ", path: "/permanent-works" },
};

const workRecord = z.object({
  _id: z.string().min(1),
  title: z.string(),
  description: z.string().nullish(),
  instructions: z.string().nullish(),
  reward: z.number().nonnegative(),
  deadlineAt: z.string().nullish(),
  image: z.string().nullish(),
  walletNumber: z.string().nullish(),
  quantity: z.number().nonnegative().nullish(),
  usedSlots: z.number().nonnegative().nullish(),
  url: z.string().nullish(),
  videoUrl: z.string().nullish(),
  status: z.string().nullish(),
  createdAt: z.string().nullish(),
}).transform(({ _id, title, description, instructions, reward, deadlineAt, image, walletNumber, quantity, usedSlots, url, videoUrl, status, createdAt }) => ({
  id: _id,
  title,
  description: description ?? "",
  instructions: instructions ?? "",
  reward,
  deadlineAt: deadlineAt ?? "",
  image: image ?? "",
  walletNumber: walletNumber ?? "",
  /** 0 = no limit. */
  quantity: quantity ?? 0,
  usedSlots: usedSlots ?? 0,
  url: url ?? "",
  videoUrl: videoUrl ?? "",
  status: status || "active",
  createdAt: createdAt ?? "",
}));

export type ManagedWork = z.infer<typeof workRecord>;

const workList = z.object({
  success: z.literal(true),
  data: z.array(workRecord),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

type WorkList = { kind: "ready"; items: ManagedWork[]; total: number } | { kind: "denied" | "error" };

export function workRequest(accessToken: string, options: {
  id?: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: string | FormData;
  query?: URLSearchParams;
} = {}) {
  return fetch(backendApiUrl(options.id ? `/task/${options.id}` : "/task", options.query), {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(typeof options.body === "string" ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body,
    cache: "no-store",
    signal: AbortSignal.timeout(options.body instanceof FormData ? 25000 : 12000),
  });
}

export async function getManagedWorks(accessToken: string, page: number, kind: WorkKind = "task"): Promise<WorkList> {
  try {
    const query = new URLSearchParams({ page: String(page), limit: String(worksPerPage), kind });
    const response = await workRequest(accessToken, { query });
    if (response.status === 401 || response.status === 403) return { kind: "denied" };
    if (!response.ok) return { kind: "error" };

    const parsed = workList.safeParse(await response.json());
    if (!parsed.success) return { kind: "error" };
    return { kind: "ready", items: parsed.data.data, total: parsed.data.meta.total };
  } catch {
    return { kind: "error" };
  }
}

const workDetail = z.object({ success: z.literal(true), data: workRecord });

export async function getManagedWork(accessToken: string, id: string) {
  try {
    const response = await workRequest(accessToken, { id });
    if (!response.ok) return { ok: false as const, status: response.status };

    const parsed = workDetail.safeParse(await response.json());
    if (!parsed.success || parsed.data.data.id !== id) return { ok: false as const, status: 502 };
    return { ok: true as const, work: parsed.data.data };
  } catch {
    return { ok: false as const, status: 502 };
  }
}
