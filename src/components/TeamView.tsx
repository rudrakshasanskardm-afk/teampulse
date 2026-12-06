"use client";

import { useState, type FormEvent } from "react";
import {
  Cloud,
  Download,
  Shield,
  UserPlus,
  X,
} from "lucide-react";
import { addDemoMember, updateMemberRole } from "@/lib/dataService";
import {
  calculateSessionWorkSeconds,
  exportToCSV,
  formatClockTime,
  formatDurationCompact,
  getInitials,
  todayISO,
} from "@/lib/timeUtils";
import type {
  AttendanceSession,
  Profile,
  Role,
  SyncMode,
  WorkLog,
} from "@/types/app";

interface TeamViewProps {
  currentUser: Profile;
  profiles: Profile[];
  sessions: AttendanceSession[];
  logs: WorkLog[];
  syncMode: SyncMode;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

export default function TeamView({
  currentUser,
  profiles,
  sessions,
  logs,
  syncMode,
  onRefresh,
  onToast,
}: TeamViewProps) {
  const isAdmin = currentUser.role === "admin";
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [role, setRole] = useState<Role>("member");
  const [saving, setSaving] = useState(false);

  async function handleRoleChange(userId: string, newRole: Role) {
    try {
      await updateMemberRole(userId, newRole);
      await onRefresh();
      onToast(`Updated role to ${newRole}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not update role");
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await addDemoMember({ email, fullName, department, role });
      setShowAddModal(false);
      setFullName("");
      setEmail("");
      await onRefresh();
      onToast("Team member added (demo password: member123)");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not add member");
    } finally {
      setSaving(false);
    }
  }

  function handleExportAttendance() {
    const rows = sessions.map((s) => {
      const member = profiles.find((p) => p.id === s.user_id);
      const { workSeconds, breakSeconds } = calculateSessionWorkSeconds(s);
      return [
        s.clock_in.slice(0, 10),
        member?.full_name ?? "Team Member",
        member?.email ?? "",
        s.location,
        formatClockTime(s.clock_in),
        s.clock_out ? formatClockTime(s.clock_out) : "Active",
        formatDurationCompact(workSeconds),
        formatDurationCompact(breakSeconds),
        s.status,
        s.note,
      ];
    });
    exportToCSV(
      `teampulse-attendance-${todayISO()}.csv`,
      [
        "Date",
        "Member",
        "Email",
        "Location",
        "Clock In",
        "Clock Out",
        "Work Duration",
        "Break Duration",
        "Status",
        "Note",
      ],
      rows
    );
    onToast("Exported attendance report to CSV");
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Team & Cloud Sync</h1>
          <p className="page-subtitle">
            Manage team member roles, view live status, and configure worldwide cloud sync.
          </p>
        </div>

        <div className="header-actions">
          <button
            id="export-attendance-csv-btn"
            type="button"
            className="btn btn-secondary"
            onClick={handleExportAttendance}
            disabled={sessions.length === 0}
          >
            <Download size={16} />
            Export Attendance
          </button>

          {isAdmin && syncMode === "demo" && (
            <button
              id="open-add-member-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => setShowAddModal(true)}
            >
              <UserPlus size={16} />
              Add Member
            </button>
          )}
        </div>
      </header>

      <section className="panel" aria-label="Team directory">
        <div className="panel-header">
          <h2 className="panel-title">Team Directory</h2>
          <span className="panel-meta">
            {profiles.length} member{profiles.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="team-table-wrap">
          <table className="team-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Department</th>
                <th>Live Status</th>
                <th>Logged Hours</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((member) => {
                const active = sessions.find(
                  (s) => s.user_id === member.id && s.status !== "completed"
                );
                const memberHours = logs
                  .filter((l) => l.user_id === member.id)
                  .reduce((sum, l) => sum + l.hours, 0);

                return (
                  <tr key={member.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span
                          className="avatar sm"
                          style={{ background: member.avatar_color }}
                        >
                          {getInitials(member.full_name)}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {member.full_name}
                            {member.id === currentUser.id ? " (You)" : ""}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                            {member.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{member.department}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          active ? active.status : "offline"
                        }`}
                      >
                        <span className="status-dot" />
                        {!active
                          ? "Off Duty"
                          : active.status === "working"
                          ? `Working · ${active.location}`
                          : "On Break"}
                      </span>
                    </td>
                    <td className="mono">{memberHours.toFixed(1)}h</td>
                    <td>
                      {isAdmin && member.id !== currentUser.id ? (
                        <select
                          aria-label={`Change role for ${member.full_name}`}
                          className="select"
                          style={{ width: "auto", padding: "5px 10px", fontSize: 13 }}
                          value={member.role}
                          onChange={(e) =>
                            handleRoleChange(member.id, e.target.value as Role)
                          }
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className={`status-pill ${member.role}`}>
                          <Shield size={12} />
                          {member.role === "admin" ? "Admin" : "Member"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-label="Worldwide cloud sync setup">
        <div className="panel-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Cloud size={18} />
            <h2 className="panel-title">Worldwide Multi-Device Sync (Supabase + Vercel)</h2>
          </div>
          <span
            className={`status-pill ${
              syncMode === "supabase" ? "working" : "on_break"
            }`}
          >
            <span className="status-dot" />
            {syncMode === "supabase"
              ? "Live Cloud Active"
              : "Demo Mode (Ready for Cloud)"}
          </span>
        </div>

        <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
          {syncMode === "supabase"
            ? "Your workspace is connected to Supabase PostgreSQL + Realtime. Every attendance update, shift assignment, and work log syncs across all team devices worldwide."
            : "You are currently testing in Local Demo Mode (which syncs live across open tabs on this browser). Follow these 3 steps whenever you are ready to go live worldwide for your whole team:"}
        </p>

        <div className="deploy-steps">
          <div className="deploy-step">
            <div className="deploy-step-num">STEP 1 · DATABASE</div>
            <h3>Create a free Supabase project</h3>
            <p>
              Open Supabase SQL Editor, paste <code>supabase/schema.sql</code>,
              and click Run. This sets up tables, Admin/Member security policies,
              and live Realtime sync.
            </p>
          </div>
          <div className="deploy-step">
            <div className="deploy-step-num">STEP 2 · CONNECT KEYS</div>
            <h3>Add your project keys</h3>
            <p>
              Copy <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> into{" "}
              <code>.env.local</code> (or Vercel Environment Variables).
            </p>
          </div>
          <div className="deploy-step">
            <div className="deploy-step-num">STEP 3 · LAUNCH WORLDWIDE</div>
            <h3>Deploy to Vercel</h3>
            <p>
              Push this folder to GitHub and import it on Vercel. Your team can
              open the HTTPS link on any phone or laptop browser—and install it
              to their home screen.
            </p>
          </div>
        </div>
      </section>

      {showAddModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-member-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="modal-card">
            <div className="panel-header">
              <h2 id="add-member-title" className="panel-title">
                Add Team Member (Demo Mode)
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close modal"
                onClick={() => setShowAddModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="form-grid">
              <div className="field full">
                <label htmlFor="member-name">Full Name</label>
                <input
                  id="member-name"
                  className="input"
                  type="text"
                  required
                  placeholder="e.g. Samira Hassan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div className="field full">
                <label htmlFor="member-email">Work Email</label>
                <input
                  id="member-email"
                  className="input"
                  type="email"
                  required
                  placeholder="samira@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="member-dept">Department</label>
                <input
                  id="member-dept"
                  className="input"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="member-role">Role</label>
                <select
                  id="member-role"
                  className="select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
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
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button
                  id="submit-member-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? "Adding..." : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
