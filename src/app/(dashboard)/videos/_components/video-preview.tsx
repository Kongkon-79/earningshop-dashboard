"use client";

import { ArrowUpRight, Play, Video } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { getVideoPreviewSource } from "./video-data";

const tileClass = "group relative grid aspect-video w-24 shrink-0 place-items-center overflow-hidden rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-800 sm:w-28";
const focusClass = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

function VideoThumbnail({ sources, external = false }: { sources: string[]; external?: boolean }) {
  const [index, setIndex] = useState(0);
  const src = sources[index];
  const Icon = external ? ArrowUpRight : Play;

  return (
    <>
      {src && (
        <Image
          src={src}
          alt=""
          fill
          sizes="(min-width: 640px) 112px, 96px"
          unoptimized
          referrerPolicy="no-referrer"
          className="object-cover"
          onError={() => setIndex(index + 1)}
        />
      )}
      <span className="relative grid size-8 place-items-center rounded-full bg-slate-950/80 text-white shadow-sm group-hover:bg-emerald-800">
        <Icon aria-hidden="true" className="size-4" />
      </span>
    </>
  );
}

type VideoPreviewProps = ReturnType<typeof getVideoPreviewSource> & { title: string };

export default function VideoPreview({ title, href, thumbnails, player }: VideoPreviewProps) {
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const thumbnailKey = JSON.stringify(thumbnails);

  if (!href) {
    return (
      <span aria-hidden="true" className={tileClass}>
        <Video className="size-5" />
      </span>
    );
  }

  if (!player) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={title + " নতুন ট্যাবে খুলুন"} className={tileClass + " " + focusClass}>
        <VideoThumbnail key={thumbnailKey} sources={thumbnails} external />
      </a>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" aria-label={title + " দেখুন"} title="ভিডিও দেখুন" className={tileClass + " " + focusClass}>
          <VideoThumbnail key={thumbnailKey} sources={thumbnails} />
        </button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        closeLabel="ভিডিও বন্ধ করুন"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          titleRef.current?.focus();
        }}
        className="max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 sm:rounded-2xl sm:p-6 motion-reduce:animate-none [&>button]:grid [&>button]:size-11 [&>button]:place-items-center"
      >
        <DialogTitle ref={titleRef} tabIndex={-1} className="min-h-10 pr-12 text-lg font-bold leading-snug text-slate-900 [overflow-wrap:anywhere]">
          {title}
        </DialogTitle>
        <div className="aspect-video overflow-hidden rounded-xl bg-slate-950">
          {open && (player.kind === "youtube" ? (
            <iframe
              title={title}
              src={player.src}
              className="size-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (

            <video aria-label={title} src={player.src} className="size-full" controls autoPlay playsInline />
          ))}
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer" className={"inline-flex min-h-11 w-fit items-center gap-2 rounded-lg text-sm font-semibold text-emerald-800 hover:underline " + focusClass}>
          নতুন ট্যাবে ভিডিও খুলুন <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      </DialogContent>
    </Dialog>
  );
}
