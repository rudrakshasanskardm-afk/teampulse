"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createWorkLog,
  deleteWorkLog,
  reviewWorkLog,
} from "@/lib/dataService";
import {
  exportToCSV,
  formatShortDate,
  getInitials,
  todayISO,
} from "@/lib/timeUtils";
import type { LogCategory, Profile, WorkLog } from "@/types/app";

interface LogsViewProps {
  currentUser: Profile;
  profiles: Profile[];
  logs: WorkLog[];
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const CATEGORIES: LogCategory[] = [
  "Operations",
  "Development",
  "Client Support",
  "Field Work",
  "Design",
  "Management",
];

export default function LogsView({
  currentUser,
  profiles,
  logs,
  onRefresh,
  onToast,
}: LogsViewProps) {
  const isAdmin = currentUser.role === "admin";
  const [statusFilter, setStatusFilter] = useState<"all" | "submitted" | "reviewed">("all");
  const [memberFilter, setMemberFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);

  // Create log state
  const [logDate, setLogDate] = useState(todayISO());
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [hours, setHours] = useState("8");
  const [category, setCategory] = useState<LogCategory>("Operations");
  const [blockers, setBlockers] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Admin inline review note state
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const filteredLogs = logs
    .filter((l) => statusFilter === "all" || l.status === statusFilter)
    .filter((l) => memberFilter === "all" || l.user_id === memberFilter);

  const totalHoursFiltered = filteredLogs.reduce((acc, l) => acc + l.hours, 0);

  async function handleCreateLog(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createWorkLog({
        user_id: currentUser.id,
        log_date: logDate,
        title: title.trim(),
        summary: summary.trim(),
        hours: Math.max(0.25, Math.min(24, Number(hours) || 8)),
        category,
        blockers: blockers.trim(),
      });
      setShowModal(false);
      setTitle("");
      setSummary("");
      setBlockers("");
      await onRefresh();
      onToast("Daily work log submitted & synced");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not submit log");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApproveLog(logId: string) {
    try {
      await reviewWorkLog(logId, currentUser.id, reviewNote);
      setReviewingId(null);
      setReviewNote("");
      await onRefresh();
      onToast("Work log marked as reviewed");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not review log");
    }
  }

  async function handleDeleteLog(logId: string) {
    try {
      await deleteWorkLog(logId);
      await onRefresh();
      onToast("Work log deleted");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not delete log");
    }
  }

  function handleExportCSV() {
    const rows = filteredLogs.map((l) => {
      const member = profiles.find((p) => p.id === l.user_id);
      return [
        l.log_date,
        member?.full_name ?? "Team Member",
        member?.department ?? "",
        l.category,
        l.hours,
        l.title,
        l.summary,
        l.blockers,
        l.status,
        l.admin_note,
      ];
    });
    exportToCSV(
      `teampulse-work-logs-${todayISO()}.csv`,
      [
        "Date",
        "Member",
        "Department",
        "Category",
        "Hours",
        "Title",
        "Summary",
        "Blockers",
        "Status",
        "Admin Note",
      ],
      rows
    );
    onToast("Exported work logs to CSV");
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Daily Work Logs</h1>
          <p className="page-subtitle">
            Record daily outcomes, hours worked, and blockers synced for the whole team.
          </p>
        </div>

        <div className="header-actions">
          <button
            id="export-logs-csv-btn"
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCSV}
            disabled={filteredLogs.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
          <button
            id="open-create-log-btn"
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setLogDate(todayISO());
              setShowModal(true);
            }}
          >
            <Plus size={16} />
            New Work Log
          </button>
        </div>
      </header>

      <section className="panel" aria-label="Work log filters">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div className="filter-row">
            <div className="segmented" role="tablist" aria-label="Filter by review status">
              {(["all", "submitted", "reviewed"] as const).map((st) => (
                <button
                  key={st}
                  id={`logs-filter-${st}`}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === st}
                  className={`segmented-btn ${statusFilter === st ? "active" : ""}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "all"
                    ? "All"
                    : st === "submitted"
                    ? "Pending Review"
                    : "Reviewed"}
                </button>
              ))}
            </div>

            <select
              id="logs-member-filter"
              className="select"
              aria-label="Filter logs by member"
              style={{ width: "auto", minWidth: 150 }}
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
            >
              <option value="all">All Members</option>
              <option value={currentUser.id}>My Logs Only</option>
              {profiles
                .filter((p) => p.id !== currentUser.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Showing <strong>{filteredLogs.length}</strong> logs ·{" "}
            <strong className="mono">{totalHoursFiltered.toFixed(1)}h</strong> total
          </div>
        </div>
      </section>

      {filteredLogs.length === 0 ? (
        <div className="empty-state">
          <FileText size={24} style={{ marginBottom: 8, opacity: 0.6 }} />
          <div>No daily work logs match the current filter.</div>
        </div>
      ) : (
        <section className="log-list" aria-label="Submitted daily work logs">
          {filteredLogs.map((log) => {
            const author = profiles.find((p) => p.id === log.user_id);
            const reviewer = profiles.find((p) => p.id === log.reviewed_by);
            const canDelete = isAdmin || log.user_id === currentUser.id;
            return (
              <article key={log.id} className="log-card">
                <div className="log-card-top">
                  <div className="log-author">
                    <span
                      className="avatar"
                      style={{ background: author?.avatar_color ?? "#4A5568" }}
                    >
                      {getInitials(author?.full_name ?? "TM")}
                    </span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>
                        {author?.full_name ?? "Team Member"}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {formatShortDate(log.log_date)} · {log.category}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        padding: "4px 9px",
                        borderRadius: "var(--radius-sm)",
                        background: "var(--bg-subtle)",
                      }}
                    >
                      {log.hours}h
                    </span>
                    <span className={`status-pill ${log.status}`}>
                      <span className="status-dot" />
                      {log.status === "reviewed" ? "Reviewed" : "Submitted"}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="log-title">{log.title}</h2>
                  <p className="log-summary" style={{ marginTop: 6 }}>
                    {log.summary}
                  </p>
                </div>

                {log.blockers && (
                  <div className="log-blocker">
                    <strong>Blocker / Follow-up:</strong> {log.blockers}
                  </div>
                )}

                {log.status === "reviewed" && (
                  <div className="log-review-box">
                    <strong>
                      Reviewed{reviewer ? ` by ${reviewer.full_name}` : ""}
                    </strong>
                    {log.admin_note ? `: ${log.admin_note}` : " — Approved"}
                  </div>
                )}

                {reviewingId === log.id && isAdmin && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      paddingTop: 6,
                    }}
                  >
                    <input
                      type="text"
                      className="input"
                      placeholder="Optional feedback note for team member..."
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                    />
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setReviewingId(null);
                          setReviewNote("");
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleApproveLog(log.id)}
                      >
                        <CheckCircle2 size={15} />
                        Confirm Review
                      </button>
                    </div>
                  </div>
                )}

                <div className="log-footer">
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {author?.department ?? "Team"}
                  </span>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {isAdmin &&
                      log.status !== "reviewed" &&
                      reviewingId !== log.id && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setReviewingId(log.id);
                            setReviewNote("");
                          }}
                        >
                          <CheckCircle2 size={15} />
                          Review & Approve
                        </button>
                      )}

                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label="Delete work log"
                        onClick={() => handleDeleteLog(log.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {showModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-log-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="modal-card">
            <div className="panel-header">
              <h2 id="create-log-title" className="panel-title">
                Submit Daily Work Log
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close modal"
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateLog} className="form-grid">
              <div className="field">
                <label htmlFor="log-date">Date</label>
                <input
                  id="log-date"
                  type="date"
                  className="input"
                  required
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="log-hours">Hours Worked</label>
                <input
                  id="log-hours"
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="24"
                  className="input"
                  required
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                />
              </div>

              <div className="field full">
                <label htmlFor="log-category">Work Category</label>
                <select
                  id="log-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LogCategory)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field full">
                <label htmlFor="log-title">Headline / Main Deliverable</label>
                <input
                  id="log-title"
                  type="text"
                  className="input"
                  required
                  placeholder="e.g. Completed client installations & inventory audit"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="field full">
                <label htmlFor="log-summary">What was accomplished today?</label>
                <textarea
                  id="log-summary"
                  className="textarea"
                  required
                  placeholder="Summarize key tasks completed, milestones reached, or handoffs..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              <div className="field full">
                <label htmlFor="log-blockers">Blockers or Needs Attention (optional)</label>
                <input
                  id="log-blockers"
                  type="text"
                  className="input"
                  placeholder="Anything waiting on approval, supplies, or help..."
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                />
              </div>

              <div
                className="field full"
                style={{
                  flexDirection: "row",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 6,
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  id="submit-log-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
