"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { nameFromCredential, renderGoogleButton } from "@/lib/reviews/google-client";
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
  created: string;
};

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const TABS: (Status | "all")[] = ["pending", "approved", "rejected", "all"];

/**
 * Review moderation: sign in with a Google account listed in REVIEW_ADMIN_EMAILS,
 * then approve, reject or delete. Not linked from the site and not indexed.
 */
export function ReviewsAdmin() {
  const [credential, setCredential] = useState("");
  const [signIn, setSignIn] = useState<"google" | "dev" | null | undefined>(undefined);
  const [devEmail, setDevEmail] = useState("");
  const [tab, setTab] = useState<Status | "all">("pending");
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/reviews")
      .then((response) => response.json())
      .then((json) => setSignIn(json.signIn ?? null))
      .catch(() => setSignIn(null));
  }, []);

  useEffect(() => {
    if (credential || signIn !== "google" || !buttonRef.current) return;
    renderGoogleButton(buttonRef.current, GOOGLE_CLIENT_ID, setCredential).catch(() =>
      setMessage("Google sign-in could not be reached."),
    );
  }, [credential, signIn]);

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
    if (error.status === 401) setCredential("");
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

  return (
    <main className="admin wrap">
      <h1 className="type-headline">Review moderation</h1>

      {!credential ? (
        <section className="admin__signin">
          {signIn === undefined ? (
            <p>Loading…</p>
          ) : signIn === null ? (
            <p>Reviews are not configured yet: set the Google client ID and the Cloudflare D1 settings (see .env.example).</p>
          ) : signIn === "google" ? (
            <>
              <p>Sign in with a moderator&apos;s Google account.</p>
              <div ref={buttonRef} />
            </>
          ) : (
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
          {message ? <p className="field__error">{message}</p> : null}
        </section>
      ) : (
        <section>
          <p className="admin__who">
            Signed in as {nameFromCredential(credential)}.{" "}
            <button className="admin__link" type="button" onClick={() => setCredential("")}>
              Sign out
            </button>
          </p>
          <div className="admin__tabs" role="tablist" aria-label="Review status">
            {TABS.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                className={tab === name ? "btn btn--primary btn--compact" : "btn btn--quiet btn--compact"}
                onClick={() => setTab(name)}
              >
                {name[0].toUpperCase() + name.slice(1)}
              </button>
            ))}
          </div>
          {message ? <p className="field__error">{message}</p> : null}
          {!reviews.length ? <p>No {tab === "all" ? "" : tab} reviews.</p> : null}
          <ul className="admin__list">
            {reviews.map((review) => (
              <li className="admin__item glass" key={review.id}>
                <p className="admin__meta type-label">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)} · {review.name} ({review.email}) · shown as {review.shownAs} · {review.created} ·{" "}
                  <strong>{review.status}</strong>
                </p>
                <p className="admin__body">{review.body}</p>
                <div className="admin__actions">
                  {review.status !== "approved" ? (
                    <button className="btn btn--primary btn--compact" type="button" disabled={busy} onClick={() => act(review.id, "approved")}>
                      Approve
                    </button>
                  ) : null}
                  {review.status !== "rejected" ? (
                    <button className="btn btn--quiet btn--compact" type="button" disabled={busy} onClick={() => act(review.id, "rejected")}>
                      Reject
                    </button>
                  ) : null}
                  <button className="btn btn--quiet btn--compact" type="button" disabled={busy} onClick={() => act(review.id, "delete")}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
