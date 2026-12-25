"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Art, Drafting } from "@/components/art";
import { StarIcon } from "@/components/icons";
import { nameFromCredential, renderGoogleButton, signOutOfGoogle } from "@/lib/reviews/google-client";
import "./trust.css";

type PublicReview = { id: number; name: string; rating: number; body: string; reply: string | null; date: string };
type ReviewData = {
  open: boolean;
  signIn: "google" | "dev" | null;
  reviews: PublicReview[];
  summary: { count: number; average: number | null };
};
type Step = "idle" | "signin" | "form" | "sent";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const BODY_MIN = 20;
const BODY_MAX = 1200;
const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} width={size} height={size} filled={n <= Math.round(value)} />
      ))}
    </span>
  );
}

function formatDate(value: string) {
  const date = new Date(value.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

/**
 * Reviews from customers who sign in with Google. Nothing here is written by the
 * firm: until a real review is approved, the section shows an empty state. Reviews
 * are stored in Cloudflare D1 (app/api/reviews) and appear after moderation
 * (/admin/reviews).
 */
export function Reviews() {
  const [data, setData] = useState<ReviewData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [step, setStep] = useState<Step>("idle");
  const [credential, setCredential] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [sending, setSending] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/reviews")
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((json: ReviewData) => alive && setData(json))
      .catch(() => alive && setLoadFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const onCredential = useCallback((value: string) => {
    setCredential(value);
    setError(null);
    setStep("form");
  }, []);

  // Google's button, drawn once the visitor asks to write a review.
  useEffect(() => {
    if (step !== "signin" || data?.signIn !== "google" || !buttonRef.current) return;
    renderGoogleButton(buttonRef.current, GOOGLE_CLIENT_ID, onCredential).catch(() =>
      setError({ message: "Google sign-in could not be reached. Check your connection and try again." }),
    );
  }, [step, data?.signIn, onCredential]);

  const signOut = () => {
    signOutOfGoogle();
    setCredential("");
    setStep("idle");
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = body.trim();
    if (!rating) return setError({ field: "rating", message: "Choose a rating from one to five stars." });
    if (text.length < BODY_MIN) return setError({ field: "body", message: `Write at least ${BODY_MIN} characters.` });
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, rating, body: text }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) setStep("signin");
        setError({ field: json.field, message: json.error ?? "Your review could not be sent. Please try again." });
        return;
      }
      setStep("sent");
    } catch {
      setError({ message: "Your review could not be sent. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  };

  const reviews = data?.reviews ?? [];
  const summary = data?.summary;
  const signedInAs = credential ? nameFromCredential(credential) : "";

  return (
    <section className="section reviews has-art" id="reviews" data-sheet data-tone="navy" aria-labelledby="reviews-title">
      <Drafting />
      <div className="wrap reviews__layout">
        <div className="reviews__head">
          <p className="section__kicker">Reviews</p>
          <h2 className="section__title type-headline" id="reviews-title" data-ink>
            What our customers say
          </h2>

          {summary && summary.count > 0 && summary.average !== null ? (
            <div className="reviews__score" aria-label={`Rated ${summary.average.toFixed(1)} out of 5 from ${summary.count} reviews`}>
              <span className="reviews__average">{summary.average.toFixed(1)}</span>
              <span className="reviews__score-meta">
                <Stars value={summary.average} size={20} />
                <span className="type-label">
                  {summary.count} {summary.count === 1 ? "review" : "reviews"} from Google-verified customers
                </span>
              </span>
            </div>
          ) : (
            <p className="section__lead type-body-lg">
              Every review here comes from a customer who signed in with Google, and appears after a quick check by our team.
            </p>
          )}

          {/* Writing a review */}
          <div className="reviews__write glass" aria-live="polite">
            {!data ? (
              <p className="reviews__muted">{loadFailed ? "Reviews could not be loaded right now." : "Loading reviews…"}</p>
            ) : !data.open ? (
              <p className="reviews__muted">Reviews will open here shortly.</p>
            ) : step === "idle" ? (
              <>
                <p className="reviews__prompt">Built or renovated with Future Nest? Tell other homeowners how it went.</p>
                <button className="btn btn--primary" type="button" onClick={() => setStep("signin")}>
                  <StarIcon />
                  Write a review
                </button>
              </>
            ) : step === "signin" ? (
              <>
                <p className="reviews__prompt">Sign in with Google so we know each review comes from a real person. We show your first name and last initial only.</p>
                {data.signIn === "google" ? (
                  <div className="reviews__google" ref={buttonRef} />
                ) : (
                  <button className="btn btn--quiet" type="button" onClick={() => onCredential("dev:Local Tester:tester@example.com")}>
                    Sign in (local test only)
                  </button>
                )}
                {error ? <p className="field__error">{error.message}</p> : null}
                <button className="reviews__link" type="button" onClick={() => setStep("idle")}>
                  Cancel
                </button>
              </>
            ) : step === "form" ? (
              <form className="reviews__form" onSubmit={submit} noValidate>
                <p className="reviews__muted">
                  Signed in as {signedInAs || "your Google account"}.{" "}
                  <button className="reviews__link" type="button" onClick={signOut}>
                    Not you?
                  </button>
                </p>
                <fieldset className="reviews__rating" aria-describedby={error?.field === "rating" ? "review-rating-error" : undefined}>
                  <legend className="field__label type-label">Your rating</legend>
                  <div className="reviews__stars" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label key={n} className="reviews__star" data-on={n <= (hover || rating)} onMouseEnter={() => setHover(n)}>
                        <input
                          className="visually-hidden"
                          type="radio"
                          name="rating"
                          value={n}
                          checked={rating === n}
                          onChange={() => setRating(n)}
                        />
                        <StarIcon width={30} height={30} filled={n <= (hover || rating)} />
                        <span className="visually-hidden">
                          {n} {n === 1 ? "star" : "stars"}, {RATING_WORDS[n]}
                        </span>
                      </label>
                    ))}
                    <span className="reviews__rating-word type-label" aria-hidden="true">
                      {RATING_WORDS[hover || rating]}
                    </span>
                  </div>
                  {error?.field === "rating" ? (
                    <p className="field__error" id="review-rating-error">
                      {error.message}
                    </p>
                  ) : null}
                </fieldset>
                <div className="field">
                  <label className="field__label type-label" htmlFor="review-body">
                    Your review
                  </label>
                  <textarea
                    className="field__input field__input--area"
                    id="review-body"
                    rows={5}
                    maxLength={BODY_MAX}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    placeholder="What did we build or fit for you, and how was it working with us?"
                    aria-invalid={error?.field === "body" ? true : undefined}
                    aria-describedby="review-body-hint"
                  />
                  <p className="reviews__hint type-label" id="review-body-hint">
                    {error?.field === "body" ? <span className="field__error">{error.message} </span> : null}
                    {body.trim().length}/{BODY_MAX}
                  </p>
                </div>
                {error && !error.field ? <p className="field__error">{error.message}</p> : null}
                <button className="btn btn--primary" type="submit" disabled={sending}>
                  {sending ? "Sending…" : "Submit review"}
                </button>
                <p className="reviews__muted">
                  By sending it you agree to show your review here. <Link href="/privacy" prefetch={false}>What we keep</Link>
                </p>
              </form>
            ) : (
              <p className="reviews__prompt" role="status">
                Thank you. Your review will appear here once our team has checked it.
              </p>
            )}
          </div>
        </div>

        <div className="reviews__list">
          {reviews.length ? (
            <ul className="reviews__items">
              {reviews.map((review) => (
                <li className="review glass" key={review.id} data-rise>
                  <div className="review__top">
                    <Stars value={review.rating} />
                    <span className="visually-hidden">Rated {review.rating} out of 5</span>
                    <span className="review__date type-label">{formatDate(review.date)}</span>
                  </div>
                  <p className="review__body">{review.body}</p>
                  <p className="review__name type-label">{review.name}</p>
                  {review.reply ? (
                    <div className="review__reply">
                      <p className="type-label">Reply from Future Nest</p>
                      <p>{review.reply}</p>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="reviews__empty">
              <Stars value={0} size={28} />
              <p className="reviews__empty-title type-title">No reviews yet</p>
              <p className="reviews__muted">
                We are collecting reviews from homeowners we have built for. The first ones will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
      <Art name="living" className="art--living" />
    </section>
  );
}
