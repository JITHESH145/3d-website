"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { nameFromCredential, renderGoogleButton, signOutOfGoogle } from "@/lib/reviews/google-client";
import { EnquiriesAdmin } from "./enquiries-admin";
import "@/components/sections/sections.css";
import "./admin.css";

type Status = "pending" | "approved" | "rejected";
type AdminReview = {
  id: number;
  name: string;
  shownAs: string;
  email: string;
  rating: number;
  body: string;
  status: Status;
  reply: string | null;
  created: string;
};

const TABS: { value: Status; label: string }[] = [
  { value: "pending", label: "Waiting" },
  { value: "approved", label: "On the website" },
  { value: "rejected", label: "Hidden" },
];

/**
 * The owner's admin area: sign in with a Google account listed in REVIEW_ADMIN_EMAILS,
 * then manage reviews and enquiries. Not linked from the site and not indexed.
 *
 * This page is only a shell and is public like any other page. It holds no reviews or
 * enquiries: each one comes from /api/reviews/admin or /api/enquiries/admin, and those
 * check the Google sign-in on the server on every request (lib/reviews/moderator.ts).
 * The sign-in is kept in memory only, never in a cookie or in browser storage, so it is
 * gone when the tab is closed or reloaded.
 */
export function ReviewsAdmin() {
  const [credential, setCredential] = useState("");
  const [signIn, setSignIn] = useState<"google" | "dev" | null | undefined>(undefined);
  const [clientId, setClientId] = useState("");
  const [devEmail, setDevEmail] = useState("");
  const [tab, setTab] = useState<Status>("pending");
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [message, setMessage] = useState("");
  const [area, setArea] = useState<"reviews" | "enquiries">("reviews");
  const [replying, setReplying] = useState<{ id: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/reviews")
      .then((response) => response.json())
      .then((json) => {
        setClientId(typeof json.clientId === "string" ? json.clientId : "");
        setSignIn(json.signIn ?? null);
      })
      .catch(() => setSignIn(null));
  }, []);

  useEffect(() => {
    if (credential || signIn !== "google" || !clientId || !buttonRef.current) return;
    renderGoogleButton(buttonRef.current, clientId, setCredential).catch(() =>
      setMessage("Google sign-in could not be reached."),
    );
  }, [credential, signIn, clientId]);

  const signOut = () => {
    signOutOfGoogle();
    setCredential("");
    setReviews([]);
    setReplying(null);
    setMessage("");
  };

  const call = useCallback(
    async (method: "GET" | "PATCH" | "DELETE", body?: object) => {
      const response = await fetch(`/api/reviews/admin${method === "GET" ? `?status=${tab}` : ""}`, {
        method,
        headers: { Authorization: `Bearer ${credential}`, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw Object.assign(new Error(json.error ?? `Request failed (${response.status}).`), { status: response.status });
      }
      return json;
    },
    [credential, tab],
  );

  /** A failed request: an expired sign-in sends the moderator back to the sign-in button. */
  const fail = useCallback((error: Error & { status?: number }) => {
    // 401: the sign-in has expired. 403: this account is not an administrator. Either way,
    // back to the sign-in button with nothing from the lists left on screen.
    if (error.status === 401 || error.status === 403) {
      setCredential("");
      setReviews([]);
    }
    setMessage(error.message);
  }, []);

  const load = useCallback(
    () =>
      call("GET").then((json) => {
        setReviews(json.reviews);
        setMessage("");
      }, fail),
    [call, fail],
  );

  // The list for the current tab, whenever the moderator or the tab changes.
  useEffect(() => {
    if (!credential) return;
    let alive = true;
    call("GET").then(
      (json) => alive && (setReviews(json.reviews), setMessage("")),
      (error) => alive && fail(error),
    );
    return () => {
      alive = false;
    };
  }, [call, credential, fail]);

  const act = async (id: number, action: Status | "delete") => {
    if (action === "delete" && !window.confirm("Delete this review for good? This cannot be undone.")) return;
    setBusy(true);
    try {
      await (action === "delete" ? call("DELETE", { id }) : call("PATCH", { id, status: action }));
      await load();
    } catch (error) {
      fail(error as Error);
    } finally {
      setBusy(false);
    }
  };

  const saveReply = async () => {
    if (!replying) return;
    setBusy(true);
    try {
      await call("PATCH", { id: replying.id, reply: replying.text });
      setReplying(null);
      await load();
    } catch (error) {
      // What was typed stays in the box.
      fail(error as Error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin wrap" id="content">
      <h1 className="type-headline">Future Nest admin</h1>

      {!credential ? (
        <section className="admin__signin">
          {signIn === undefined ? (
            <p>Loading…</p>
          ) : signIn === null ? (
            <p>The admin area is not set up yet: set the Google client ID and the Cloudflare D1 settings (see .env.example).</p>
          ) : signIn === "google" ? (
            <>
              <p>Sign in with the owner&apos;s Google account.</p>
              <div ref={buttonRef} />
            </>
          ) : process.env.NODE_ENV === "production" ? null : (
            // The made-up sign-in, for local testing. Written as a direct comparison so a
            // production build removes this branch from the code sent to browsers.
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setCredential(`dev:Moderator:${devEmail}`);
              }}
            >
              <p>Local test sign-in. Use an email listed in REVIEW_ADMIN_EMAILS.</p>
              <input className="field__input" type="email" value={devEmail} onChange={(event) => setDevEmail(event.target.value)} aria-label="Email" required />
              <button className="btn btn--primary" type="submit">
                Sign in
              </button>
            </form>
          )}
          {message ? (
            <p className="field__error" role="alert">
              {message}
            </p>
          ) : null}
        </section>
      ) : (
        <section>
          <p className="admin__who">
            Signed in as {nameFromCredential(credential)}.{" "}
            <button className="admin__link" type="button" onClick={signOut}>
              Sign out
            </button>
          </p>
          <div className="admin__tabs" role="group" aria-label="What to manage">
            {(["reviews", "enquiries"] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={area === name}
                className={area === name ? "btn btn--primary btn--compact" : "btn btn--quiet btn--compact"}
                onClick={() => setArea(name)}
              >
                {name === "reviews" ? "Reviews" : "Enquiries"}
              </button>
            ))}
          </div>
          {area === "enquiries" ? (
            <EnquiriesAdmin credential={credential} onFail={fail} />
          ) : (
          <>
          <div className="admin__tabs admin__tabs--sub" role="tablist" aria-label="Review status">
            {TABS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className="admin__tab"
                onClick={() => setTab(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {message ? (
            <p className="field__error" role="alert">
              {message}
            </p>
          ) : null}
          {!reviews.length ? <p>Nothing here.</p> : null}
          <ul className="admin__list">
            {reviews.map((review) => (
              <li className="admin__item glass" key={review.id}>
                <p className="admin__meta type-label">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)} · {review.name} ({review.email}) · shown as {review.shownAs} · {review.created}
                </p>
                <p className="admin__body">{review.body}</p>
                {replying?.id === review.id ? (
                  <div className="admin__reply">
                    <textarea
                      className="field__input field__input--area"
                      rows={3}
                      maxLength={800}
                      value={replying.text}
                      aria-label="Your reply"
                      onChange={(event) => setReplying({ id: review.id, text: event.target.value })}
                    />
                    <div className="admin__actions">
                      <button className="btn btn--primary btn--compact" type="button" disabled={busy} onClick={saveReply}>
                        Save reply
                      </button>
                      <button className="btn btn--quiet btn--compact" type="button" onClick={() => setReplying(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : review.reply ? (
                  <p className="admin__answer">Your reply: {review.reply}</p>
                ) : null}
                <div className="admin__actions">
                  {review.status !== "approved" ? (
                    <button className="btn btn--primary btn--compact" type="button" disabled={busy} onClick={() => act(review.id, "approved")}>
                      Approve
                    </button>
                  ) : null}
                  {review.status !== "rejected" ? (
                    <button className="btn btn--quiet btn--compact" type="button" disabled={busy} onClick={() => act(review.id, "rejected")}>
                      Hide
                    </button>
                  ) : null}
                  <button
                    className="btn btn--quiet btn--compact"
                    type="button"
                    disabled={busy}
                    onClick={() => setReplying({ id: review.id, text: review.reply ?? "" })}
                  >
                    {review.reply ? "Edit reply" : "Reply"}
                  </button>
                  <button className="btn btn--quiet btn--compact" type="button" disabled={busy} onClick={() => act(review.id, "delete")}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
          </>
          )}
        </section>
      )}
    </main>
  );
}
