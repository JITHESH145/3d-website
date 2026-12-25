import type { Metadata } from "next";
import { site } from "@/content/site";
import "./privacy.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this website stores when you send an enquiry or a review, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

// TODO(client): the owner should check this wording before launch.
export default function PrivacyPage() {
  return (
    <main className="privacy" id="content">
      <div className="wrap wrap--wide">
        <h1 className="type-display">Privacy</h1>
        <p className="type-body-lg">
          You can read this whole website without giving us any details. We keep something only when you send us an enquiry
          or a review.
        </p>

        <h2 className="type-title">When you send an enquiry</h2>
        <p>
          We keep your name, phone number, what you are planning and your message, so we can call you back. Only Future Nest
          sees them. If you send your enquiry on WhatsApp instead, it goes through WhatsApp and their privacy terms apply.
        </p>

        <h2 className="type-title">When you write a review</h2>
        <p>
          You sign in with Google, and we keep your name, email address, Google account number, rating and review. The
          website shows your first name, last initial, rating and review. Your email address is never shown. We never see
          your Google password.
        </p>

        <h2 className="type-title">Stopping spam</h2>
        <p>
          With each enquiry we keep a scrambled code made from your internet address. It lets us limit repeated messages, and
          we do not use it to find out who you are.
        </p>

        <h2 className="type-title">Where it is kept</h2>
        <p>In a private database run by Cloudflare. We do not sell your details or use them for advertising.</p>

        <h2 className="type-title">How long, and how to have it removed</h2>
        <p>
          We keep enquiries and reviews until they are no longer needed. To see, correct or delete what we hold about you,
          {site.email ? (
            <>
              {" "}
              email <a href={`mailto:${site.email}`}>{site.email}</a> or
            </>
          ) : null}{" "}
          call <a href={`tel:${site.phones[0].tel}`}>{site.phones[0].label}</a>.
        </p>
      </div>
    </main>
  );
}
