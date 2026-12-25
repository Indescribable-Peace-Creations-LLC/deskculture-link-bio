"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { LinkRecord } from "@/lib/types";
import { CATALOG_GROUPS } from "@/lib/types";
import { tapLabel, validateLinkFields } from "@/lib/validation";

type AdminPanelProps = {
  open: boolean;
  canAdmin: boolean;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
};

const emptyForm: {
  title: string;
  url: string;
  group: string;
  isAffiliate: boolean;
} = {
  title: "",
  url: "",
  group: CATALOG_GROUPS[0],
  isAffiliate: false,
};

const FOCUS_RING =
  "focus-visible:ring-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

export function AdminPanel({ open, canAdmin, onClose, onChanged }: AdminPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [sessionSignedIn, setSessionSignedIn] = useState<boolean | null>(null);
  const signedIn = sessionSignedIn ?? canAdmin;
  const [links, setLinks] = useState<LinkRecord[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ title?: string; url?: string }>({});
  const [summaryErrors, setSummaryErrors] = useState<{ title?: string; url?: string; form?: string }>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [reranking, setReranking] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      const session = await fetch("/api/admin/session", { cache: "no-store" });
      if (cancelled) return;
      const sessionData = session.ok
        ? ((await session.json()) as { signedIn?: boolean })
        : { signedIn: false };
      if (!sessionData.signedIn) {
        setSessionSignedIn(false);
        setLinks([]);
        setStatus("");
        return;
      }
      setSessionSignedIn(true);
      const response = await fetch("/api/admin/links", { cache: "no-store" });
      if (cancelled) return;
      if (response.status === 401) {
        setSessionSignedIn(false);
        setLinks([]);
        return;
      }
      if (!response.ok) {
        setStatus("Could not load admin links.");
        return;
      }
      const data = (await response.json()) as { links: LinkRecord[] };
      setLinks(data.links);
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  async function refresh() {
    const response = await fetch("/api/admin/links", { cache: "no-store" });
    if (response.status === 401) {
      setSessionSignedIn(false);
      setLinks([]);
      return;
    }
    if (!response.ok) {
      setStatus("Could not load admin links.");
      return;
    }
    const data = (await response.json()) as { links: LinkRecord[] };
    setLinks(data.links);
  }

  const catalog = useMemo(
    () => [...links].sort((a, b) => a.position - b.position || a.title.localeCompare(b.title)),
    [links],
  );

  function validateCurrent() {
    const nextErrors: { title?: string; url?: string } = {};
    if (!form.title.trim()) nextErrors.title = "Title is required.";
    const urlCheck = validateLinkFields({
      title: form.title || "x",
      url: form.url,
      group: form.group,
    });
    if (!form.url.trim()) nextErrors.url = "URL is required.";
    else if (!urlCheck.ok && urlCheck.error.includes("URL")) nextErrors.url = urlCheck.error;
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setFormError("");
    if (!validateCurrent()) {
      const nextSummary: { title?: string; url?: string } = {};
      if (!form.title.trim()) nextSummary.title = "Title is required.";
      const urlCheck = validateLinkFields({
        title: form.title || "x",
        url: form.url,
        group: form.group,
      });
      if (!form.url.trim()) nextSummary.url = "URL is required.";
      else if (!urlCheck.ok && urlCheck.error.includes("URL")) nextSummary.url = urlCheck.error;
      setSummaryErrors(nextSummary);
      window.setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        url: form.url.trim(),
        group: form.group,
        isAffiliate: form.isAffiliate,
      };
      const response = await fetch(editingId ? `/api/admin/links/${editingId}` : "/api/admin/links", {
        method: editingId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        setSessionSignedIn(false);
        return;
      }
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        const message = data.error ?? "Could not save this link.";
        setFormError(message);
        setSummaryErrors({ form: message });
        window.setTimeout(() => summaryRef.current?.focus(), 0);
        return;
      }
      setForm(emptyForm);
      setEditingId(null);
      setSubmitted(false);
      setErrors({});
      setSummaryErrors({});
      setStatus("Link saved");
      await refresh();
      await onChanged();
      titleRef.current?.focus();
    } catch {
      setFormError("Could not save this link.");
      setSummaryErrors({ form: "Could not save this link." });
      window.setTimeout(() => summaryRef.current?.focus(), 0);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(link: LinkRecord) {
    setActingId(link.id);
    try {
      const response = await fetch(`/api/admin/links/${link.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: !link.active }),
      });
      if (response.status === 401) {
        setSessionSignedIn(false);
        return;
      }
      if (response.ok) {
        setStatus(link.active ? "Link hidden" : "Link shown");
        await refresh();
        await onChanged();
      }
    } finally {
      setActingId(null);
    }
  }

  async function removeLink(link: LinkRecord) {
    setActingId(link.id);
    try {
      const response = await fetch(`/api/admin/links/${link.id}`, { method: "DELETE" });
      if (response.status === 401) {
        setSessionSignedIn(false);
        return;
      }
      if (response.ok) {
        if (editingId === link.id) {
          setEditingId(null);
          setForm(emptyForm);
        }
        setStatus("Link deleted");
        await refresh();
        await onChanged();
      }
    } finally {
      setActingId(null);
    }
  }

  async function rerank() {
    setReranking(true);
    try {
      const response = await fetch("/api/admin/rerank", { method: "POST" });
      if (response.status === 401) {
        setSessionSignedIn(false);
        return;
      }
      if (response.ok) {
        setStatus("Links re-ranked");
        await refresh();
        await onChanged();
      }
    } finally {
      setReranking(false);
    }
  }

  function startEdit(link: LinkRecord) {
    setEditingId(link.id);
    setForm({
      title: link.title,
      url: link.url,
      group: link.group,
      isAffiliate: link.isAffiliate,
    });
    setErrors({});
    setSummaryErrors({});
    setFormError("");
    setSubmitted(false);
    titleRef.current?.focus();
  }

  const summaryItems = [
    summaryErrors.title ? { id: "admin-title", text: summaryErrors.title } : null,
    summaryErrors.url ? { id: "admin-url", text: summaryErrors.url } : null,
    summaryErrors.form ? { id: "admin-form-error", text: summaryErrors.form } : null,
  ].filter((item): item is { id: string; text: string } => item !== null);

  const busy = saving || reranking || actingId !== null;

  return (
    <dialog
      ref={dialogRef}
      id="admin-dialog"
      className="admin-dialog"
      aria-labelledby="admin-title-heading"
      closedby="any"
    >
      <div className="admin-sheet">
        <div className="admin-head">
          <div>
            <h1 id="admin-title-heading">Creator admin demo</h1>
            <p className="note">
              Sign in to add, edit, hide, delete, or re-rank links. Counts here are sample data.
            </p>
          </div>
          <button
            type="button"
            className={`ghost-btn ${FOCUS_RING}`}
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        </div>

        {!signedIn ? (
          <div className="admin-gate" role="status">
            <h2>Sign in to continue</h2>
            <p className="muted">
              The public gear list stays open. Catalog changes need a signed-in owner.
            </p>
          </div>
        ) : (
          <>
            <div className="admin-toolbar">
              <button
                type="button"
                className={`primary-btn ${FOCUS_RING}`}
                onClick={() => void rerank()}
                disabled={busy}
                aria-busy={reranking}
              >
                {reranking ? "Re-ranking…" : "Re-rank now"}
              </button>
            </div>

            <form
              className={`admin-form${submitted ? " submitted" : ""}`}
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
              aria-busy={saving}
            >
              <h2>{editingId ? "Edit link" : "Add a link"}</h2>
              {submitted && summaryItems.length > 0 ? (
                <div
                  ref={summaryRef}
                  className="error-summary"
                  role="alert"
                  tabIndex={-1}
                  aria-labelledby="admin-error-summary"
                >
                  <p id="admin-error-summary">Fix the highlighted fields, then save again.</p>
                  <ul>
                    {summaryItems.map((item) => (
                      <li key={item.id}>
                        <a className={FOCUS_RING} href={`#${item.id}`}>
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <label htmlFor="admin-title">
                Title
                <input
                  ref={titleRef}
                  id="admin-title"
                  className={FOCUS_RING}
                  name="title"
                  value={form.title}
                  autoFocus={open && signedIn}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  onBlur={() => submitted && validateCurrent()}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? "title-error" : undefined}
                />
                <span id="title-error" className="field-error">
                  {errors.title ?? ""}
                </span>
              </label>
              <label htmlFor="admin-url">
                URL
                <input
                  id="admin-url"
                  className={FOCUS_RING}
                  name="url"
                  value={form.url}
                  onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
                  onBlur={() => submitted && validateCurrent()}
                  aria-invalid={Boolean(errors.url)}
                  aria-describedby={errors.url ? "url-hint url-error" : "url-hint"}
                />
                <span id="url-hint" className="muted">
                  Must start with https://, http://, or mailto:
                </span>
                <span id="url-error" className="field-error">
                  {errors.url ?? ""}
                </span>
              </label>
              <label htmlFor="admin-group">
                Group
                <select
                  id="admin-group"
                  className={FOCUS_RING}
                  name="group"
                  value={form.group}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      group: event.target.value,
                    }))
                  }
                >
                  {[...CATALOG_GROUPS, "Featured"].map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check-row" htmlFor="admin-affiliate">
                <input
                  id="admin-affiliate"
                  className={FOCUS_RING}
                  type="checkbox"
                  name="isAffiliate"
                  checked={form.isAffiliate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, isAffiliate: event.target.checked }))
                  }
                />
                Mark as affiliate
              </label>
              {formError ? (
                <p id="admin-form-error" className="field-error">
                  {formError}
                </p>
              ) : null}
              <div className="admin-actions">
                <button type="submit" className={`primary-btn ${FOCUS_RING}`} disabled={saving} aria-busy={saving}>
                  {saving ? "Saving…" : editingId ? "Save link" : "Add link"}
                </button>
                {editingId ? (
                  <button
                    type="button"
                    className={`ghost-btn ${FOCUS_RING}`}
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyForm);
                      setErrors({});
                      setSummaryErrors({});
                      setSubmitted(false);
                    }}
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>
            </form>

            {status ? (
              <p className="note" role="status">
                {status}
              </p>
            ) : null}

            <ul className="admin-list">
              {catalog.map((link) => (
                <li key={link.id} className={`admin-item${link.active ? "" : " inactive"}`}>
                  <div>
                    <strong>{link.title}</strong>
                    <p className="muted">
                      {link.group}
                      {", "}
                      {tapLabel(link.clicks)}
                      {", position "}
                      {link.position}
                      {link.active ? "" : ", hidden"}
                    </p>
                  </div>
                  <div className="admin-actions">
                    <button
                      type="button"
                      className={`ghost-btn ${FOCUS_RING}`}
                      onClick={() => startEdit(link)}
                      disabled={busy}
                    >
                      Edit link
                    </button>
                    <button
                      type="button"
                      className={`ghost-btn ${FOCUS_RING}`}
                      onClick={() => void toggleActive(link)}
                      disabled={busy}
                      aria-busy={actingId === link.id}
                    >
                      {link.active ? "Hide link" : "Show link"}
                    </button>
                    <button
                      type="button"
                      className={`danger-btn ${FOCUS_RING}`}
                      onClick={() => void removeLink(link)}
                      disabled={busy}
                      aria-busy={actingId === link.id}
                    >
                      Delete link
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </dialog>
  );
}
