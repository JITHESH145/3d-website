"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ROOMS, type Room, type SitePhoto } from "@/content/photos";

const PAGE = 12;
/** How far a finger must travel sideways to count as a swipe. */
const SWIPE = 48;

/**
 * The photo grid: filter by room, load twelve at a time, open any photo large.
 * The large view is a native dialog, so focus is held inside it and Escape closes it.
 */
export function PhotoGallery({ photos }: { photos: SitePhoto[] }) {
  const [room, setRoom] = useState<Room | "All">("All");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const rooms = ROOMS.filter((name) => photos.some((photo) => photo.room === name));
  const list = room === "All" ? photos : photos.filter((photo) => photo.room === room);
  const current = open === null ? null : list[open];

  const step = (by: number) => setOpen((index) => (index === null ? null : (index + by + list.length) % list.length));

  // The page behind does not scroll while a photo is open.
  const isOpen = open !== null;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("[data-next]")?.focus();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      dialog.close();
    };
  }, [isOpen]);

  return (
    <>
      <div className="photos__filters" role="group" aria-label="Filter photos by room">
        {(["All", ...rooms] as const).map((name) => (
          <button
            className={`btn btn--compact ${room === name ? "btn--primary" : "btn--quiet"}`}
            type="button"
            key={name}
            aria-pressed={room === name}
            onClick={() => {
              setRoom(name);
              setShown(PAGE);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="visually-hidden" role="status">
        {list.length} {list.length === 1 ? "photo" : "photos"}
      </p>

      <ul className="photos__grid">
        {list.slice(0, shown).map((photo, index) => (
          <li key={photo.src}>
            <button className="photos__item" type="button" onClick={() => setOpen(index)}>
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                loading={index < 4 ? "eager" : "lazy"}
                sizes="(min-width: 1200px) 24vw, (min-width: 768px) 31vw, 46vw"
              />
            </button>
          </li>
        ))}
      </ul>

      {shown < list.length ? (
        <button className="btn btn--quiet photos__more" type="button" onClick={() => setShown((count) => count + PAGE)}>
          Show more photos
        </button>
      ) : null}

      <dialog
        className="lightbox"
        ref={dialogRef}
        aria-label="Photo"
        onClose={() => setOpen(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
        onTouchStart={(event) => {
          touchX.current = event.touches.length === 1 ? event.touches[0].clientX : null;
        }}
        onTouchEnd={(event) => {
          if (touchX.current === null) return;
          const moved = event.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(moved) > SWIPE) step(moved < 0 ? 1 : -1);
        }}
      >
        {current ? (
          <div className="lightbox__inner">
            <div className="lightbox__photo">
              <Image key={current.src} src={current.src} alt={current.alt} fill sizes="100vw" />
            </div>
            <div className="lightbox__bar">
              <p className="lightbox__count type-label" role="status">
                {(open ?? 0) + 1} of {list.length}
              </p>
              <Link className="lightbox__project type-label" href={`/projects/${current.project.slug}`} prefetch={false}>
                {current.project.title}
              </Link>
              <div className="lightbox__controls">
                <button className="btn btn--quiet btn--compact" type="button" onClick={() => step(-1)}>
                  Previous
                </button>
                <button className="btn btn--quiet btn--compact" type="button" data-next onClick={() => step(1)}>
                  Next
                </button>
                <button className="btn btn--primary btn--compact" type="button" onClick={() => setOpen(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
