import { z } from "zod";
import { backendApiUrl } from "@/lib/backend-url";

export const videosPerPage = 12;

const videoRecord = z.object({
  _id: z.string().min(1),
  title: z.string(),
  description: z.string().nullish(),
  videoUrl: z.string().nullish(),
  thumbnailUrl: z.string().nullish(),
  status: z.string().nullish(),
  createdAt: z.string().nullish(),
}).transform((video) => ({
  id: video._id,
  title: video.title,
  description: video.description ?? "",
  videoUrl: video.videoUrl ?? "",
  thumbnailUrl: video.thumbnailUrl ?? "",
  status: video.status || "active",
  createdAt: video.createdAt ?? "",
}));

export type ManagedVideo = z.infer<typeof videoRecord>;

const youtubeHosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

function webUrl(value: string) {
  try {
    const url = new URL(value);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) return url;
  } catch {
    return undefined;
  }
}

function getYouTubeId(url: URL) {
  const [, format, pathId] = url.pathname.split("/");
  let id;
  if (url.hostname === "youtu.be") {
    id = format;
  } else if (youtubeHosts.has(url.hostname)) {
    if (format === "watch") id = url.searchParams.get("v");
    if (["embed", "shorts", "live"].includes(format)) id = pathId;
  }
  return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : undefined;
}

type VideoPlayer = { kind: "youtube" | "file"; src: string };

export function getVideoPreviewSource(video: Pick<ManagedVideo, "videoUrl" | "thumbnailUrl">) {
  const url = webUrl(video.videoUrl);
  const youtubeId = url && getYouTubeId(url);
  const thumbnails: string[] = [];
  const customThumbnail = webUrl(video.thumbnailUrl);
  if (customThumbnail) thumbnails.push(customThumbnail.href);

  let player: VideoPlayer | undefined;
  if (youtubeId) {
    const youtubeThumbnail = "https://i.ytimg.com/vi/" + youtubeId + "/hqdefault.jpg";
    if (!thumbnails.includes(youtubeThumbnail)) thumbnails.push(youtubeThumbnail);
    player = { kind: "youtube", src: "https://www.youtube-nocookie.com/embed/" + youtubeId + "?autoplay=1" };
  } else if (url && /\.(mp4|webm|ogg|ogv|m4v)$/i.test(url.pathname)) {
    player = { kind: "file", src: url.href };
  }

  return { href: url?.href, thumbnails, player };
}


const videoList = z.object({
  success: z.literal(true),
  data: z.array(videoRecord),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

const videoDetail = z.object({ success: z.literal(true), data: videoRecord });

export function videoRequest(accessToken: string, options: {
  id?: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: FormData | string;
  query?: URLSearchParams;
} = {}) {
  return fetch(backendApiUrl(options.id ? `/video/${options.id}` : "/video", options.query), {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(typeof options.body === "string" ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
}

export async function getManagedVideo(accessToken: string, id: string) {
  try {
    const response = await videoRequest(accessToken, { id });
    if (!response.ok) return { ok: false as const, status: response.status };

    const parsed = videoDetail.safeParse(await response.json());
    return parsed.success && parsed.data.data.id.toLowerCase() === id.toLowerCase()
      ? { ok: true as const, video: parsed.data.data }
      : { ok: false as const, status: 502 };
  } catch {
    return { ok: false as const, status: 502 };
  }
}

export async function getVideos(accessToken: string, page: number) {
  try {
    const query = new URLSearchParams({ page: String(page), limit: String(videosPerPage) });
    const response = await videoRequest(accessToken, { query });
    if (!response.ok) return null;

    const parsed = videoList.safeParse(await response.json());
    return parsed.success ? { videos: parsed.data.data, total: parsed.data.meta.total } : null;
  } catch {
    return null;
  }
}
