"use client";

import { useEffect, useRef, useState } from "react";
import {
  Coffee,
  LogIn,
  LogOut,
  MapPin,
  Play,
  Users,
} from "lucide-react";
import { clockIn, clockOut, toggleBreak } from "@/lib/dataService";
import {
  BREAK_LIMIT_SECONDS,
  calculateSessionWorkSeconds,
  formatClockTime,
  formatCountdownMMSS,
  formatDurationCompact,
  formatDurationHMS,
  getInitials,
  todayISO,
} from "@/lib/timeUtils";
import type {
  AttendanceSession,
  LocationType,
  Profile,
} from "@/types/app";

interface ClockViewProps {
  currentUser: Profile;
  profiles: Profile[];
  sessions: AttendanceSession[];
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const LOCATIONS: LocationType[] = ["Office", "Remote", "On-site"];

export default function ClockView({
  currentUser,
  profiles,
  sessions,
  onRefresh,
  onToast,
}: ClockViewProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [location, setLocation] = useState<LocationType>("Remote");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const autoEndedBreakRef = useRef<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeSession =
    sessions.find(
      (s) => s.user_id === currentUser.id && s.status !== "completed"
    ) ?? null;

  const today = todayISO();
  const myTodaySessions = sessions.filter(
    (s) => s.user_id === currentUser.id && s.clock_in.slice(0, 10) === today
  );

  const totalTodayWorkSeconds = myTodaySessions.reduce(
    (sum, s) => sum + calculateSessionWorkSeconds(s, nowMs).workSeconds,
    0
  );

  const activeTimer = activeSession
    ? calculateSessionWorkSeconds(activeSession, nowMs)
    : { workSeconds: 0, breakSeconds: 0 };

  const breakRemainingSeconds = Math.max(
    0,
    BREAK_LIMIT_SECONDS - activeTimer.breakSeconds
  );
  const breakPercentUsed = Math.min(
    100,
    Math.round((activeTimer.breakSeconds / BREAK_LIMIT_SECONDS) * 100)
  );
  const breakLimitReached = breakRemainingSeconds <= 0;

  // Auto-resume work when the fixed 45-minute break completes
  useEffect(() => {
    if (
      activeSession &&
      activeSession.status === "on_break" &&
      breakRemainingSeconds <= 0 &&
      autoEndedBreakRef.current !== activeSession.id
    ) {
      autoEndedBreakRef.current = activeSession.id;
      void (async () => {
        try {
          await toggleBreak(activeSession);
          await onRefresh();
          onToast("45-minute break completed — work timer resumed automatically");
        } catch {
          autoEndedBreakRef.current = null;
        }
      })();
    }
  }, [activeSession, breakRemainingSeconds, onRefresh, onToast]);

  // Live team presence map
  const activeByUser = new Map<string, AttendanceSession>();
  for (const s of sessions) {
    if (s.status !== "completed" && !activeByUser.has(s.user_id)) {
      activeByUser.set(s.user_id, s);
    }
  }

  const workingCount = Array.from(activeByUser.values()).filter(
    (s) => s.status === "working"
  ).length;
  const breakCount = Array.from(activeByUser.values()).filter(
    (s) => s.status === "on_break"
  ).length;

  async function handleClockIn() {
    setBusy(true);
    try {
      await clockIn(currentUser.id, location, note);
      setNote("");
      autoEndedBreakRef.current = null;
      await onRefresh();
      onToast(`Clocked in (${location}) — 45m break allowance ready`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not clock in");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleBreak() {
    if (!activeSession) return;
    if (activeSession.status === "working" && breakLimitReached) {
      onToast("Your fixed 45-minute break allowance has already been used for this shift.");
      return;
    }
    setBusy(true);
    try {
      const goingOnBreak = activeSession.status === "working";
      await toggleBreak(activeSession);
      await onRefresh();
      onToast(
        goingOnBreak
          ? `Break started (${formatCountdownMMSS(breakRemainingSeconds)} left of 45m)`
          : "Back to work — timer resumed"
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not update break");
    } finally {
      setBusy(false);
    }
  }

  async function handleClockOut() {
    if (!activeSession) return;
    setBusy(true);
    try {
      await clockOut(activeSession);
      await onRefresh();
      onToast("Clocked out — shift saved to attendance log");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not clock out");
    } finally {
      setBusy(false);
    }
  }

  const todayFormatted = new Date(nowMs).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Live Attendance</h1>
          <p className="page-subtitle">
            {todayFormatted} — Welcome back, {currentUser.full_name}
          </p>
        </div>
      </header>

      <section className="summary-strip" aria-label="Live attendance overview">
        <div className="summary-stat">
          <div className="summary-stat-label">Your Hours Today</div>
          <div className="summary-stat-value mono">
            {formatDurationCompact(totalTodayWorkSeconds)}
          </div>
        </div>
        <div className="summary-stat">
          <div className="summary-stat-label">Team Working Now</div>
          <div className="summary-stat-value mono">{workingCount}</div>
        </div>
        <div className="summary-stat">
          <div className="summary-stat-label">On Break (45m fixed)</div>
          <div className="summary-stat-value mono">{breakCount}</div>
        </div>
      </section>

      <div className="clock-layout">
        <section className="panel clock-hero" aria-label="Personal time clock">
          <div className="clock-status-bar">
            <span className="clock-date-label">Your Shift Timer</span>
            <span
              className={`status-pill ${
                activeSession ? activeSession.status : "offline"
              }`}
            >
              <span className="status-dot" />
              {!activeSession
                ? "Not Clocked In"
                : activeSession.status === "working"
                ? `Working · ${activeSession.location}`
                : `On Break · ${formatCountdownMMSS(breakRemainingSeconds)} left`}
            </span>
          </div>

          <div className="timer-display-block">
            <span className="timer-caption">
              {!activeSession
                ? "Ready to Start Shift"
                : activeSession.status === "on_break"
                ? "45-Minute Break Countdown"
                : "Active Work Duration"}
            </span>
            <div className="timer-value mono" aria-live="off">
              {activeSession && activeSession.status === "on_break"
                ? formatCountdownMMSS(breakRemainingSeconds)
                : formatDurationHMS(activeTimer.workSeconds)}
            </div>
            <div className="timer-submetrics">
              <span>
                Clock-in:{" "}
                <strong className="mono">
                  {activeSession ? formatClockTime(activeSession.clock_in) : "—"}
                </strong>
              </span>
              <span>
                {activeSession && activeSession.status === "on_break" ? (
                  <>
                    Work so far:{" "}
                    <strong className="mono">
                      {formatDurationCompact(activeTimer.workSeconds)}
                    </strong>
                  </>
                ) : (
                  <>
                    Break used:{" "}
                    <strong className="mono">
                      {formatDurationCompact(activeTimer.breakSeconds)} / 45m
                    </strong>
                  </>
                )}
              </span>
            </div>
          </div>

          {!activeSession ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="field">
                <label>Work Location</label>
                <div className="segmented" role="radiogroup" aria-label="Work location">
                  {LOCATIONS.map((loc) => (
                    <button
                      key={loc}
                      id={`clock-loc-${loc.toLowerCase()}`}
                      type="button"
                      role="radio"
                      aria-checked={location === loc}
                      className={`segmented-btn ${location === loc ? "active" : ""}`}
                      onClick={() => setLocation(loc)}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="clock-note-input">Shift Focus (optional)</label>
                <input
                  id="clock-note-input"
                  className="input"
                  type="text"
                  placeholder="e.g. Client onboarding, site visit, support desk..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div className="clock-controls">
                <button
                  id="clock-in-btn"
                  type="button"
                  className="btn btn-primary btn-lg"
                  disabled={busy}
                  onClick={handleClockIn}
                >
                  <LogIn size={18} />
                  {busy ? "Clocking In..." : "Clock In Now"}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                className={`break-meter-box ${
                  activeSession.status === "on_break" ? "active" : ""
                }`}
              >
                <div className="break-meter-top">
                  <span>Fixed Break Allowance (45 min)</span>
                  <span className="mono">
                    {breakLimitReached
                      ? "00:00 left (Used)"
                      : `${formatCountdownMMSS(breakRemainingSeconds)} remaining`}
                  </span>
                </div>
                <div className="break-progress-track" aria-hidden="true">
                  <div
                    className={`break-progress-fill ${
                      breakLimitReached ? "done" : ""
                    }`}
                    style={{ width: `${breakPercentUsed}%` }}
                  />
                </div>
              </div>

              {activeSession.note && (
                <div
                  style={{
                    fontSize: 13.5,
                    color: "var(--text-secondary)",
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg-canvas)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <strong>Focus:</strong> {activeSession.note}
                </div>
              )}

              <div className="clock-controls">
                <button
                  id="clock-break-btn"
                  type="button"
                  className="btn btn-amber btn-lg"
                  disabled={
                    busy ||
                    (activeSession.status === "working" && breakLimitReached)
                  }
                  onClick={handleToggleBreak}
                >
                  {activeSession.status === "working" ? (
                    <>
                      <Coffee size={18} />
                      {breakLimitReached
                        ? "45m Break Used"
                        : `Start Break (${formatCountdownMMSS(breakRemainingSeconds)})`}
                    </>
                  ) : (
                    <>
                      <Play size={18} />
                      Resume Work
                    </>
                  )}
                </button>
                <button
                  id="clock-out-btn"
                  type="button"
                  className="btn btn-danger btn-lg"
                  disabled={busy}
                  onClick={handleClockOut}
                >
                  <LogOut size={18} />
                  Clock Out
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="panel" aria-label="Live team presence">
          <div className="panel-header">
            <h2 className="panel-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Users size={17} />
              Who&apos;s Online
            </h2>
            <span className="panel-meta">{profiles.length} team members</span>
          </div>

          <div className="presence-list">
            {profiles.map((member) => {
              const sess = activeByUser.get(member.id);
              const calc = sess
                ? calculateSessionWorkSeconds(sess, nowMs)
                : { workSeconds: 0, breakSeconds: 0 };
              const memberBreakLeft = Math.max(
                0,
                BREAK_LIMIT_SECONDS - calc.breakSeconds
              );
              return (
                <div key={member.id} className="presence-row">
                  <span
                    className="avatar"
                    style={{ background: member.avatar_color }}
                    aria-hidden="true"
                  >
                    {getInitials(member.full_name)}
                  </span>
                  <div className="presence-info">
                    <div className="presence-name">
                      {member.full_name}
                      {member.id === currentUser.id ? " (You)" : ""}
                    </div>
                    <div className="presence-detail">
                      {sess ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <MapPin size={12} />
                          {sess.status === "on_break" ? (
                            <>
                              Break left:{" "}
                              <span className="mono">
                                {formatCountdownMMSS(memberBreakLeft)}
                              </span>
                            </>
                          ) : (
                            <>
                              {sess.location} ·{" "}
                              <span className="mono">
                                {formatDurationCompact(calc.workSeconds)}
                              </span>
                            </>
                          )}
                        </span>
                      ) : (
                        member.department
                      )}
                    </div>
                  </div>
                  <span
                    className={`status-pill ${sess ? sess.status : "offline"}`}
                  >
                    <span className="status-dot" />
                    {!sess
                      ? "Off"
                      : sess.status === "working"
                      ? "Working"
                      : "Break"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="panel" aria-label="Recent attendance sessions">
        <div className="panel-header">
          <h2 className="panel-title">Recent Attendance Log</h2>
          <span className="panel-meta">Latest synced records</span>
        </div>

        {sessions.length === 0 ? (
          <div className="empty-state">
            No attendance records yet. Clock in above to log your first shift.
          </div>
        ) : (
          <div className="timeline-list">
            {sessions.slice(0, 8).map((s) => {
              const member = profiles.find((p) => p.id === s.user_id);
              const { workSeconds, breakSeconds } = calculateSessionWorkSeconds(
                s,
                nowMs
              );
              return (
                <div key={s.id} className="timeline-item">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      className="avatar sm"
                      style={{ background: member?.avatar_color ?? "#4A5568" }}
                    >
                      {getInitials(member?.full_name ?? "TM")}
                    </span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>
                        {member?.full_name ?? "Team Member"}{" "}
                        <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>
                          · {s.location}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        <span className="mono">{formatClockTime(s.clock_in)}</span> →{" "}
                        <span className="mono">
                          {s.clock_out ? formatClockTime(s.clock_out) : "Active"}
                        </span>
                        {s.note ? ` · ${s.note}` : ""}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ textAlign: "right" }}>
                      <div className="mono" style={{ fontSize: 13.5, fontWeight: 700 }}>
                        {formatDurationCompact(workSeconds)}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        Break {formatDurationCompact(breakSeconds)} / 45m
                      </div>
                    </div>
                    <span className={`status-pill ${s.status}`}>
                      {s.status === "working"
                        ? "Working"
                        : s.status === "on_break"
                        ? "Break"
                        : "Done"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
