import { ArrowLeft, ArrowRight, Video } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardUser } from "@/lib/dashboard-auth";
import { cn } from "@/lib/utils";
import { getVideoPreviewSource, getVideos, videosPerPage } from "./video-data";
import { RetryVideos, VideoDelete, VideoEditor } from "./video-form";
import VideoPreview from "./video-preview";

const pageNumber = new Intl.NumberFormat("bn-BD");
const videoDate = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});
const pageLinkClass = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

function videosHref(page: number) {
  return page === 1 ? "/videos" : `/videos?page=${page}`;
}

export default async function VideosContainer({ page = 1 }: { page?: number }) {
  const { accessToken } = await getDashboardUser();
  const result = await getVideos(accessToken, page);
  const pageCount = Math.max(1, Math.ceil((result?.total ?? 0) / videosPerPage));
  if (result && page > pageCount) redirect(videosHref(pageCount));

  return (
    <section aria-label="ভিডিও ব্যবস্থাপনা" className="space-y-4 pt-[var(--dashboard-gutter)]">
      <div className="flex justify-end">
        <VideoEditor />
      </div>

      {result?.videos.length ? (
        <ul aria-label="ভিডিও তালিকা" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {result.videos.map((video) => {
            const active = video.status === "active";
            const status = active ? "সক্রিয়" : video.status === "inactive" ? "নিষ্ক্রিয়" : video.status;
            const preview = getVideoPreviewSource(video);
            const { href } = preview;
            const date = new Date(video.createdAt);
            const hasDate = Number.isFinite(date.getTime());

            return (
              <li key={video.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3 sm:gap-4">
                  <VideoPreview title={video.title} {...preview} />
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="min-w-0 font-bold leading-snug text-slate-900">{video.title}</h2>
                      <span className={cn(
                        "max-w-full rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        active ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-600",
                      )}>
                        {status}
                      </span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-relaxed text-slate-600">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" dir="ltr" className="max-w-full rounded-sm underline-offset-2 hover:text-emerald-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                          {video.videoUrl}
                        </a>
                      ) : (
                        <span dir="auto">{video.videoUrl || "ভিডিও লিংক নেই"}</span>
                      )}
                      {hasDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <time dateTime={video.createdAt} lang="en" className="whitespace-nowrap">{videoDate.format(date)}</time>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="ml-auto flex shrink-0 gap-2">
                  <VideoEditor video={video} />
                  <VideoDelete video={video} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center">
          <Video aria-hidden="true" className="size-7 text-slate-500" />
          <p className="text-sm font-semibold text-slate-700">
            {result ? "এখনো কোনো ভিডিও যোগ করা হয়নি।" : "ভিডিও তালিকা লোড করা যায়নি।"}
          </p>
          {!result && <RetryVideos />}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="ভিডিও তালিকার পেজ" className="flex flex-wrap items-center justify-center gap-3">
          {page > 1 && (
            <Link href={videosHref(page - 1)} className={pageLinkClass} prefetch={false}>
              <ArrowLeft aria-hidden="true" className="size-4" /> আগের পেজ
            </Link>
          )}
          <span aria-current="page" className="text-sm text-slate-600">
            পেজ {pageNumber.format(page)} / {pageNumber.format(pageCount)}
          </span>
          {page < pageCount && (
            <Link href={videosHref(page + 1)} className={pageLinkClass} prefetch={false}>
              পরের পেজ <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
