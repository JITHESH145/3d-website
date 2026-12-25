"use client";

import Image from "next/image";
import { useEffect } from "react";
import { primaryPhone } from "@/content/site";

/** Shown in place of a page that failed while it was being drawn. The visitor can try again or call. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="status" id="content">
      <div className="wrap status__inner">
        <Image className="status__mark" src="/brand/mark.png" alt="" width={56} height={56} />
        <p className="status__code type-label">Something went wrong</p>
        <h1 className="type-display">This page did not load properly</h1>
        <p className="status__text">Try it again. If it keeps happening, call us and we will help you directly.</p>
        <div className="status__actions">
          <button className="btn btn--primary" type="button" onClick={() => retry()}>
            Try again
          </button>
          <a className="btn btn--quiet" href={`tel:${primaryPhone.tel}`}>
            Call {primaryPhone.label}
          </a>
        </div>
      </div>
    </main>
  );
}
