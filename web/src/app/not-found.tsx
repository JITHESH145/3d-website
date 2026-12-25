import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { primaryPhone } from "@/content/site";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/** Any address the site does not have. Plain and quick: no background picture, no 3D. */
export default function NotFound() {
  return (
    <main className="status" id="content">
      <div className="wrap status__inner">
        <Image className="status__mark" src="/brand/mark.png" alt="" width={56} height={56} />
        <p className="status__code type-label">Page not found</p>
        <h1 className="type-display">This page is not here</h1>
        <p className="status__text">
          The address may be mistyped, or the page may have moved. Our work, our services and how to reach us are all on the
          home page.
        </p>
        <div className="status__actions">
          <Link className="btn btn--primary" href="/">
            Go to the home page
          </Link>
          <a className="btn btn--quiet" href={`tel:${primaryPhone.tel}`}>
            Call {primaryPhone.label}
          </a>
        </div>
      </div>
    </main>
  );
}
