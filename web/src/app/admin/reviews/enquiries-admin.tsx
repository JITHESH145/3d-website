"use client";

import { useCallback, useEffect, useState } from "react";

type Enquiry = { id: number; name: string; phone: string; plan: string; message: string; status: "new" | "called"; created: string };

/** Enquiries from the contact form: call, mark as called, delete. */
export function EnquiriesAdmin({ credential, onFail }: { credential: string; onFail(error: Error & { status?: number }): void }) {
  const [enquiries, setEnquiries] = useState<Enquiry[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const call = useCallback(
    async (method: "GET" | "PATCH" | "DELETE", body?: object) => {
      const response = await fetch("/api/enquiries/admin", {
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
    [credential],
  );

  const fail = useCallback(
    (reason: Error & { status?: number }) => {
      setError(reason.message);
      if (reason.status === 401 || reason.status === 403) onFail(reason);
    },
    [onFail],
  );

  useEffect(() => {
    let alive = true;
    call("GET").then(
      (json) => alive && setEnquiries(json.enquiries),
      (reason) => alive && fail(reason),
    );
    return () => {
      alive = false;
    };
  }, [call, fail]);

  const act = async (method: "PATCH" | "DELETE", body: object) => {
    setBusy(true);
    try {
      await call(method, body);
      setEnquiries((await call("GET")).enquiries);
      setError("");
    } catch (reason) {
      fail(reason as Error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {error ? <p className="field__error">{error}</p> : null}
      {enquiries && !enquiries.length ? <p>No enquiries yet.</p> : null}
      <ul className="admin__list">
        {(enquiries ?? []).map((item) => (
          <li className="admin__item glass" key={item.id}>
            <p className="admin__meta type-label">
              {item.status === "called" ? "Called" : "New"} · {item.created}
            </p>
            <p className="admin__body">
              <strong>{item.name}</strong>, {item.phone}
              {"\n"}
              {item.plan}
              {item.message ? `\n${item.message}` : ""}
            </p>
            <div className="admin__actions">
              <a className="btn btn--primary btn--compact" href={`tel:${item.phone}`}>
                Call
              </a>
              <button
                className="btn btn--quiet btn--compact"
                type="button"
                disabled={busy}
                onClick={() => act("PATCH", { id: item.id, status: item.status === "new" ? "called" : "new" })}
              >
                {item.status === "new" ? "Mark as called" : "Mark as new"}
              </button>
              <button
                className="btn btn--quiet btn--compact"
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Delete this enquiry for good? This cannot be undone.")) act("DELETE", { id: item.id });
                }}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
