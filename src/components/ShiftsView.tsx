"use client";

import { useState, type FormEvent } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createShift,
  deleteShift,
  updateShiftStatus,
} from "@/lib/dataService";
import {
  formatShortDate,
  formatTime24To12,
  getInitials,
  getWeekDates,
  todayISO,
} from "@/lib/timeUtils";
import type {
  LocationType,
  Profile,
  Shift,
  ShiftStatus,
} from "@/types/app";

interface ShiftsViewProps {
  currentUser: Profile;
  profiles: Profile[];
  shifts: Shift[];
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

export default function ShiftsView({
  currentUser,
  profiles,
  shifts,
  onRefresh,
  onToast,
}: ShiftsViewProps) {
  const isAdmin = currentUser.role === "admin";
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string>(todayISO());
  const [filterMember, setFilterMember] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);

  // Create shift form state
  const [assigneeId, setAssigneeId] = useState(
    profiles[0]?.id ?? currentUser.id
  );
  const [shiftDate, setShiftDate] = useState(todayISO());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:30");
  const [roleLabel, setRoleLabel] = useState("Operations Shift");
  const [location, setLocation] = useState<LocationType>("Remote");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const weekDays = getWeekDates(weekOffset * 7);

  const filteredShifts = shifts
    .filter((s) => s.shift_date === selectedDate)
    .filter((s) => filterMember === "all" || s.user_id === filterMember)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  async function handleCreateShift(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createShift({
        user_id: assigneeId || currentUser.id,
        shift_date: shiftDate,
        start_time: startTime,
        end_time: endTime,
        role_label: roleLabel.trim() || "General Shift",
        location,
        notes: notes.trim(),
        created_by: currentUser.id,
      });
      setSelectedDate(shiftDate);
      setShowModal(false);
      setNotes("");
      await onRefresh();
      onToast("Shift scheduled & synced to team");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not create shift");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(shiftId: string, status: ShiftStatus) {
    try {
      await updateShiftStatus(shiftId, status);
      await onRefresh();
      onToast(`Shift marked as ${status.replace("_", " ")}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not update shift");
    }
  }

  async function handleDelete(shiftId: string) {
    try {
      await deleteShift(shiftId);
      await onRefresh();
      onToast("Shift removed");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not delete shift");
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Shift Schedule</h1>
          <p className="page-subtitle">
            {isAdmin
              ? "Assign and coordinate weekly team shifts in real time."
              : "View your assigned shifts and live team coverage."}
          </p>
        </div>

        <div className="header-actions">
          <div className="filter-row">
            <select
              id="shifts-member-filter"
              className="select"
              aria-label="Filter shifts by team member"
              value={filterMember}
              onChange={(e) => setFilterMember(e.target.value)}
              style={{ width: "auto", minWidth: 150 }}
            >
              <option value="all">All Team Members</option>
              <option value={currentUser.id}>My Shifts Only</option>
              {profiles
                .filter((p) => p.id !== currentUser.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
            </select>

            {isAdmin && (
              <button
                id="open-create-shift-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setShiftDate(selectedDate);
                  setAssigneeId(profiles[0]?.id ?? currentUser.id);
                  setShowModal(true);
                }}
              >
                <Plus size={16} />
                Assign Shift
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="panel" aria-label="Weekly calendar strip">
        <div className="panel-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={17} />
            <h2 className="panel-title">
              {weekDays[0]?.monthShort} {weekDays[0]?.dayNum} –{" "}
              {weekDays[6]?.monthShort} {weekDays[6]?.dayNum}
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              id="week-prev-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Previous week"
              onClick={() => setWeekOffset((w) => w - 1)}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              id="week-today-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setWeekOffset(0);
                setSelectedDate(todayISO());
              }}
            >
              Today
            </button>
            <button
              id="week-next-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Next week"
              onClick={() => setWeekOffset((w) => w + 1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div className="week-strip" role="tablist" aria-label="Days of week">
          {weekDays.map((day) => {
            const count = shifts.filter(
              (s) =>
                s.shift_date === day.iso &&
                (filterMember === "all" || s.user_id === filterMember)
            ).length;
            const isSelected = selectedDate === day.iso;
            return (
              <button
                key={day.iso}
                id={`day-pill-${day.iso}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`day-pill ${isSelected ? "active" : ""}`}
                onClick={() => setSelectedDate(day.iso)}
              >
                <span className="day-pill-name">{day.dayShort}</span>
                <span className="day-pill-num mono">{day.dayNum}</span>
                <span className="day-pill-count">
                  {count > 0 ? `${count} shift${count > 1 ? "s" : ""}` : "—"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Shifts for selected day">
        <div className="panel-header" style={{ marginBottom: 12 }}>
          <h2 className="panel-title">{formatShortDate(selectedDate)}</h2>
          <span className="panel-meta">
            {filteredShifts.length} scheduled
          </span>
        </div>

        {filteredShifts.length === 0 ? (
          <div className="empty-state">
            No shifts scheduled for {formatShortDate(selectedDate)}.
            {isAdmin && (
              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setShiftDate(selectedDate);
                    setShowModal(true);
                  }}
                >
                  <Plus size={14} />
                  Schedule a shift for this day
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="shift-list">
            {filteredShifts.map((shift) => {
              const member = profiles.find((p) => p.id === shift.user_id);
              const canUpdateStatus =
                isAdmin || shift.user_id === currentUser.id;
              return (
                <article key={shift.id} className="shift-card">
                  <div className="shift-left">
                    <div className="shift-time-block">
                      <div className="shift-time-primary mono">
                        {formatTime24To12(shift.start_time)}
                      </div>
                      <div className="shift-time-sub mono">
                        to {formatTime24To12(shift.end_time)}
                      </div>
                    </div>

                    <div className="shift-meta">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span
                          className="avatar sm"
                          style={{ background: member?.avatar_color ?? "#4A5568" }}
                        >
                          {getInitials(member?.full_name ?? "TM")}
                        </span>
                        <span className="shift-title">
                          {member?.full_name ?? "Team Member"}
                        </span>
                        <span style={{ color: "var(--text-muted)", fontSize: 13 }}>
                          · {shift.role_label}
                        </span>
                      </div>

                      <div className="shift-sub" style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
                        <MapPin size={13} />
                        <span>{shift.location}</span>
                        {shift.notes ? <span>— {shift.notes}</span> : null}
                      </div>
                    </div>
                  </div>

                  <div className="shift-actions">
                    {canUpdateStatus ? (
                      <select
                        aria-label={`Shift status for ${member?.full_name ?? "member"}`}
                        className="select"
                        style={{ width: "auto", padding: "6px 10px", fontSize: 13 }}
                        value={shift.status}
                        onChange={(e) =>
                          handleStatusChange(shift.id, e.target.value as ShiftStatus)
                        }
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    ) : (
                      <span className={`status-pill ${shift.status}`}>
                        {shift.status.replace("_", " ")}
                      </span>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label="Delete shift"
                        onClick={() => handleDelete(shift.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {showModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-shift-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="modal-card">
            <div className="panel-header">
              <h2 id="create-shift-title" className="panel-title">
                Assign Team Shift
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

            <form onSubmit={handleCreateShift} className="form-grid">
              <div className="field full">
                <label htmlFor="shift-assignee">Team Member</label>
                <select
                  id="shift-assignee"
                  className="select"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="shift-date">Date</label>
                <input
                  id="shift-date"
                  type="date"
                  className="input"
                  required
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="shift-location">Location</label>
                <select
                  id="shift-location"
                  className="select"
                  value={location}
                  onChange={(e) => setLocation(e.target.value as LocationType)}
                >
                  <option value="Remote">Remote</option>
                  <option value="Office">Office</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="shift-start">Start Time</label>
                <input
                  id="shift-start"
                  type="time"
                  className="input"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="shift-end">End Time</label>
                <input
                  id="shift-end"
                  type="time"
                  className="input"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>

              <div className="field full">
                <label htmlFor="shift-role-label">Shift Role / Label</label>
                <input
                  id="shift-role-label"
                  type="text"
                  className="input"
                  required
                  placeholder="e.g. Morning Dispatch, Support Desk"
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                />
              </div>

              <div className="field full">
                <label htmlFor="shift-notes">Instructions / Notes</label>
                <textarea
                  id="shift-notes"
                  className="textarea"
                  placeholder="Any handoff notes or responsibilities..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
                  id="submit-shift-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save Shift"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
