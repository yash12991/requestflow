"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { AuthenticatedUser } from "@/types/auth";
import type { RequestStatus } from "@/generated/prisma/enums";

type Item = {
  id: string;
  title: string;
  description: string;
  category: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
  creator: { name: string; email: string };
  reviewer: { name: string } | null;
};
type ListData = {
  items: Item[];
  pagination: { page: number; total: number; totalPages: number };
};
type ApiResult<T> =
  { success: true; data: T } | { success: false; error: { message: string } };
const statuses: RequestStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
];
const categories = [
  "IT_EQUIPMENT",
  "SOFTWARE_ACCESS",
  "LEAVE",
  "REIMBURSEMENT",
  "WORK_FROM_HOME",
  "TRAINING",
  "OFFICE_EQUIPMENT",
  "OTHER",
];
const label = (value: string | null) =>
  value
    ? value
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/^./, (c) => c.toUpperCase())
    : "Uncategorized";
const date = (value: string) =>
  new Date(value).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...options });
  const result: ApiResult<T> = await response.json();
  if (!result.success) throw new Error(result.error.message);
  return result.data;
}
function Badge({ status }: { status: RequestStatus }) {
  return (
    <span className={`badge ${status.toLowerCase()}`}>
      <span aria-hidden="true">●</span> {label(status)}
    </span>
  );
}

export function Workspace({
  user,
  mode,
  id,
}: {
  user: AuthenticatedUser;
  mode: "dashboard" | "list" | "new" | "detail";
  id?: string;
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [item, setItem] = useState<Item | null>(null);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isCreator = user.role === "CREATOR";
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (mode === "new") return;
      if (mode === "detail" && id) {
        setItem(await api<Item>(`/api/requests/${encodeURIComponent(id)}`));
        return;
      }
      const query = new URLSearchParams({
        page: String(page),
        pageSize: mode === "dashboard" ? "5" : "10",
      });
      if (mode === "list") {
        if (search) query.set("search", search);
        if (status) query.set("status", status);
        if (category) query.set("category", category);
      }
      const data = await api<ListData>(`/api/requests?${query}`);
      setItems(data.items);
      setPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
      if (mode === "dashboard") {
        const counts = await Promise.all(
          statuses.map(
            async (s) =>
              [
                s,
                (await api<ListData>(`/api/requests?status=${s}&pageSize=1`))
                  .pagination.total,
              ] as const,
          ),
        );
        setTotals(Object.fromEntries(counts));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load requests");
    } finally {
      setLoading(false);
    }
  }, [mode, id, page, search, status, category]);
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);
  async function signOut() {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign out");
    } finally {
      setBusy(false);
    }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api<Item>("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          ...(newCategory ? { category: newCategory } : {}),
        }),
      });
      router.push(`/requests/${created.id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create request");
    } finally {
      setBusy(false);
    }
  }
  async function transition(target: RequestStatus) {
    if (!item || !window.confirm(`${label(target)} this request?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await api<Item>(
        `/api/requests/${encodeURIComponent(item.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: target }),
        },
      );
      setItem(updated);
      setNotice(`Request ${label(target).toLowerCase()}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update request");
    } finally {
      setBusy(false);
    }
  }
  const heading =
    mode === "dashboard"
      ? "Overview"
      : mode === "new"
        ? "New request"
        : mode === "detail"
          ? "Request details"
          : isCreator
            ? "My requests"
            : "Review queue";
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link href="/dashboard" className="brand">
          <span className="brand-mark">R</span> RequestFlow
        </Link>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          <Link
            className={mode === "dashboard" ? "active" : ""}
            href="/dashboard"
          >
            <span>◫</span> Overview
          </Link>
          <Link
            className={mode !== "dashboard" ? "active" : ""}
            href="/requests"
          >
            <span>▤</span> {isCreator ? "My requests" : "Review queue"}
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <small>{isCreator ? "Employee" : "Reviewer"}</small>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
            aria-label="Toggle navigation"
          >
            ☰
          </button>
          <span className="breadcrumb">
            Workspace <span>/</span> {heading}
          </span>
          <button
            className="text-button signout"
            disabled={busy}
            onClick={signOut}
          >
            Sign out ↗
          </button>
        </header>
        <main className="content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">
                {isCreator ? "EMPLOYEE WORKSPACE" : "REVIEWER WORKSPACE"}
              </p>
              <h1>{heading}</h1>
              <p className="muted">
                {mode === "dashboard"
                  ? `Welcome back, ${user.name.split(" ")[0]}. Here’s what’s happening.`
                  : mode === "list"
                    ? "Find and follow the requests that matter to you."
                    : mode === "new"
                      ? "Tell us what you need. You can submit it for review later."
                      : "Review the details and current status of this request."}
              </p>
            </div>
            {isCreator && mode !== "new" && (
              <Link className="button primary" href="/requests/new">
                ＋ New request
              </Link>
            )}
          </div>
          {error && (
            <div className="alert error" role="alert">
              {error}{" "}
              {mode === "detail" && (
                <button className="text-button" onClick={() => void load()}>
                  Refresh
                </button>
              )}
            </div>
          )}
          {notice && (
            <div className="alert success" role="status">
              {notice}
            </div>
          )}
          {mode === "new" ? (
            <section className="panel form-panel">
              <form className="form-stack" onSubmit={create}>
                <label>
                  Request title <span className="required">*</span>
                  <input
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="e.g. New laptop for development"
                  />
                </label>
                <label>
                  Category <span className="muted">(optional)</span>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  >
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {label(c)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Description <span className="required">*</span>
                  <textarea
                    maxLength={2000}
                    rows={7}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    placeholder="Add the details your reviewer will need."
                  />
                  <small className="counter">
                    {description.length} / 2,000
                  </small>
                </label>
                <div className="form-actions">
                  <Link href="/requests" className="button secondary">
                    Cancel
                  </Link>
                  <button
                    className="button primary"
                    disabled={busy || !title.trim() || !description.trim()}
                  >
                    {busy ? "Saving…" : "Save as draft"}
                  </button>
                </div>
              </form>
            </section>
          ) : loading ? (
            <div className="panel empty">Loading requests…</div>
          ) : mode === "detail" ? (
            item && (
              <section className="panel detail">
                <div className="detail-top">
                  <div>
                    <p className="eyebrow">REQUEST DETAILS</p>
                    <h2>{item.title}</h2>
                    <span className="muted request-id">{item.id}</span>
                  </div>
                  <Badge status={item.status} />
                </div>
                <div className="detail-grid">
                  <div>
                    <span>Category</span>
                    <strong>{label(item.category)}</strong>
                  </div>
                  <div>
                    <span>Created by</span>
                    <strong>{item.creator.name}</strong>
                  </div>
                  <div>
                    <span>Created</span>
                    <strong>{date(item.createdAt)}</strong>
                  </div>
                  <div>
                    <span>Last updated</span>
                    <strong>{date(item.updatedAt)}</strong>
                  </div>
                  {item.reviewer && (
                    <div>
                      <span>Reviewed by</span>
                      <strong>{item.reviewer.name}</strong>
                    </div>
                  )}
                  {item.reviewedAt && (
                    <div>
                      <span>Reviewed</span>
                      <strong>{date(item.reviewedAt)}</strong>
                    </div>
                  )}
                </div>
                <div className="description">
                  <span>Description</span>
                  <p>{item.description}</p>
                </div>
                <div className="form-actions">
                  <Link className="button secondary" href="/requests">
                    ← Back to requests
                  </Link>
                  {isCreator && item.status === "DRAFT" && (
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() => void transition("SUBMITTED")}
                    >
                      Submit for review
                    </button>
                  )}
                  {isCreator &&
                    ["DRAFT", "SUBMITTED"].includes(item.status) && (
                      <button
                        className="button secondary"
                        disabled={busy}
                        onClick={() => void transition("CANCELLED")}
                      >
                        Cancel request
                      </button>
                    )}
                  {!isCreator && item.status === "SUBMITTED" && (
                    <>
                      <button
                        className="button secondary danger"
                        disabled={busy}
                        onClick={() => void transition("REJECTED")}
                      >
                        Reject
                      </button>
                      <button
                        className="button primary"
                        disabled={busy}
                        onClick={() => void transition("APPROVED")}
                      >
                        Approve
                      </button>
                    </>
                  )}
                </div>
              </section>
            )
          ) : (
            <>
              {mode === "dashboard" && (
                <>
                  <div className="stats">
                    {(isCreator
                      ? [
                          ["All requests", total],
                          ["Drafts", totals.DRAFT ?? 0],
                          ["Pending review", totals.SUBMITTED ?? 0],
                          ["Approved", totals.APPROVED ?? 0],
                          ["Rejected", totals.REJECTED ?? 0],
                          ["Cancelled", totals.CANCELLED ?? 0],
                        ]
                      : [
                          ["Visible requests", total],
                          ["Pending review", totals.SUBMITTED ?? 0],
                          ["Approved", totals.APPROVED ?? 0],
                          ["Rejected", totals.REJECTED ?? 0],
                        ]
                    ).map(([name, value]) => (
                      <div className="stat" key={name}>
                        <span>{name}</span>
                        <strong>{value}</strong>
                        <small>
                          {name === "Pending review"
                            ? "Awaiting a decision"
                            : "Requests"}
                        </small>
                      </div>
                    ))}
                  </div>
                  <div className="section-heading">
                    <div>
                      <h2>Recent requests</h2>
                      <p className="muted">Your latest activity at a glance.</p>
                    </div>
                    <Link href="/requests" className="text-link">
                      View all →
                    </Link>
                  </div>
                </>
              )}
              {mode === "list" && (
                <div className="filters">
                  <label className="search">
                    <span className="sr-only">Search requests</span>
                    <input
                      placeholder="Search requests…"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </label>
                  <label>
                    <span className="sr-only">Filter by status</span>
                    <select
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value);
                        setPage(1);
                      }}
                    >
                      <option value="">All statuses</option>
                      {statuses.map((s) => (
                        <option value={s} key={s}>
                          {label(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="sr-only">Filter by category</span>
                    <select
                      value={category}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setPage(1);
                      }}
                    >
                      <option value="">All categories</option>
                      {categories.map((c) => (
                        <option value={c} key={c}>
                          {label(c)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              <section className="panel table-panel">
                {items.length === 0 ? (
                  <div className="empty">
                    <div className="empty-icon">▤</div>
                    <h3>No requests found</h3>
                    <p className="muted">
                      {isCreator
                        ? "Create a request to get started, or adjust your filters."
                        : "There are no requests matching your filters."}
                    </p>
                    {isCreator && (
                      <Link className="button secondary" href="/requests/new">
                        Create a request
                      </Link>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="table-head">
                      <span>REQUEST</span>
                      <span>{isCreator ? "CATEGORY" : "EMPLOYEE"}</span>
                      <span>STATUS</span>
                      <span>CREATED</span>
                      <span />
                    </div>
                    {items.map((row) => (
                      <Link
                        className="request-row"
                        key={row.id}
                        href={`/requests/${row.id}`}
                      >
                        <div>
                          <strong>{row.title}</strong>
                          <small>
                            {isCreator
                              ? `#${row.id.slice(-8)}`
                              : label(row.category)}
                          </small>
                        </div>
                        <span className="row-meta">
                          {isCreator ? label(row.category) : row.creator.name}
                        </span>
                        <Badge status={row.status} />
                        <span className="row-date">{date(row.createdAt)}</span>
                        <span className="row-arrow">↗</span>
                      </Link>
                    ))}
                  </>
                )}
                {mode === "list" && total > 0 && (
                  <div className="pagination">
                    <span>
                      {total} request{total === 1 ? "" : "s"} · Page {page} of{" "}
                      {pages}
                    </span>
                    <div>
                      <button
                        className="button secondary"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                      >
                        Previous
                      </button>
                      <button
                        className="button secondary"
                        disabled={page >= pages}
                        onClick={() => setPage(page + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
