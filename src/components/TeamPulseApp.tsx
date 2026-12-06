"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  LogOut,
  Users,
} from "lucide-react";
import AuthScreen from "@/components/AuthScreen";
import ClockView from "@/components/ClockView";
import LogsView from "@/components/LogsView";
import ShiftsView from "@/components/ShiftsView";
import TeamView from "@/components/TeamView";
import {
  fetchWorkspace,
  getCurrentProfile,
  getSyncMode,
  signOut,
  subscribeWorkspaceChanges,
} from "@/lib/dataService";
import { getInitials } from "@/lib/timeUtils";
import type { ActiveTab, Profile, WorkspaceSnapshot } from "@/types/app";

const EMPTY_WORKSPACE: WorkspaceSnapshot = {
  profiles: [],
  sessions: [],
  shifts: [],
  logs: [],
};

export default function TeamPulseApp() {
  const syncMode = getSyncMode();
  const [initializing, setInitializing] = useState(true);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(EMPTY_WORKSPACE);
  const [activeTab, setActiveTab] = useState<ActiveTab>("clock");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      const data = await fetchWorkspace();
      setWorkspace(data);
      setCurrentUser((prev) => {
        if (!prev) return prev;
        return data.profiles.find((p) => p.id === prev.id) ?? prev;
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Sync error");
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const profile = await getCurrentProfile();
        if (!active) return;
        setCurrentUser(profile);
        if (profile) {
          const data = await fetchWorkspace();
          if (active) setWorkspace(data);
        }
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const unsubscribe = subscribeWorkspaceChanges(() => {
      void refreshWorkspace();
    });
    return unsubscribe;
  }, [currentUser, refreshWorkspace]);

  async function handleAuthenticated(profile: Profile) {
    setCurrentUser(profile);
    const data = await fetchWorkspace();
    setWorkspace(data);
    showToast(`Signed in as ${profile.full_name}`);
  }

  async function handleSignOut() {
    await signOut();
    setCurrentUser(null);
    setWorkspace(EMPTY_WORKSPACE);
    setActiveTab("clock");
  }

  if (initializing) {
    return (
      <main
        className="auth-page"
        style={{ flexDirection: "column", gap: 12, color: "var(--text-secondary)" }}
      >
        <span className="brand-mark">
          <Clock size={18} />
        </span>
        <span style={{ fontSize: 14, fontWeight: 500 }}>Loading TeamPulse...</span>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen syncMode={syncMode} onAuthenticated={handleAuthenticated} />
    );
  }

  const activeTeamCount = workspace.sessions.filter(
    (s) => s.status !== "completed"
  ).length;
  const pendingLogsCount = workspace.logs.filter(
    (l) => l.status === "submitted"
  ).length;

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: typeof Clock;
    badge?: number;
  }[] = [
    { id: "clock", label: "Attendance", icon: Clock, badge: activeTeamCount },
    { id: "shifts", label: "Shifts", icon: Calendar },
    { id: "logs", label: "Work Logs", icon: FileText, badge: pendingLogsCount },
    { id: "team", label: "Team", icon: Users, badge: workspace.profiles.length },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand-row">
          <span className="brand-mark" aria-hidden="true">
            <Clock size={18} strokeWidth={2.4} />
          </span>
          <div>
            <div className="brand-name">TeamPulse</div>
            <div className="brand-sub">Team Operations</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-desktop-${item.id}`}
                type="button"
                className={`nav-item ${activeTab === item.id ? "active" : ""}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="nav-badge mono">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sync-indicator">
            <span
              className={`sync-dot ${syncMode === "supabase" ? "live" : "demo"}`}
            />
            <span>
              {syncMode === "supabase"
                ? "Cloud Realtime Sync"
                : "Local Demo Sync"}
            </span>
          </div>

          <div className="user-chip">
            <span
              className="avatar"
              style={{ background: currentUser.avatar_color }}
            >
              {getInitials(currentUser.full_name)}
            </span>
            <div className="user-chip-info">
              <div className="user-chip-name">{currentUser.full_name}</div>
              <div className="user-chip-role">{currentUser.role}</div>
            </div>
            <button
              id="signout-desktop-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Sign out"
              title="Sign out"
              onClick={handleSignOut}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="mobile-header">
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <span className="brand-mark" style={{ width: 30, height: 30 }}>
              <Clock size={16} strokeWidth={2.4} />
            </span>
            <div>
              <div className="brand-name" style={{ fontSize: 15 }}>
                TeamPulse
              </div>
              <div className="brand-sub">
                {syncMode === "supabase" ? "Live Cloud Sync" : "Demo Sync"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              className="avatar sm"
              style={{ background: currentUser.avatar_color }}
              title={`${currentUser.full_name} (${currentUser.role})`}
            >
              {getInitials(currentUser.full_name)}
            </span>
            <button
              id="signout-mobile-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Sign out"
              onClick={handleSignOut}
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="main-content">
          {syncMode === "demo" && (
            <div className="demo-banner" role="status">
              <div className="demo-banner-left">
                <Info size={16} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Local Demo Mode:</strong> Changes sync instantly across
                  open browser tabs. Add Supabase keys to sync worldwide across all
                  devices.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setActiveTab("team")}
              >
                Cloud Setup Guide
              </button>
            </div>
          )}

          {activeTab === "clock" && (
            <ClockView
              currentUser={currentUser}
              profiles={workspace.profiles}
              sessions={workspace.sessions}
              onRefresh={refreshWorkspace}
              onToast={showToast}
            />
          )}

          {activeTab === "shifts" && (
            <ShiftsView
              currentUser={currentUser}
              profiles={workspace.profiles}
              shifts={workspace.shifts}
              onRefresh={refreshWorkspace}
              onToast={showToast}
            />
          )}

          {activeTab === "logs" && (
            <LogsView
              currentUser={currentUser}
              profiles={workspace.profiles}
              logs={workspace.logs}
              onRefresh={refreshWorkspace}
              onToast={showToast}
            />
          )}

          {activeTab === "team" && (
            <TeamView
              currentUser={currentUser}
              profiles={workspace.profiles}
              sessions={workspace.sessions}
              logs={workspace.logs}
              syncMode={syncMode}
              onRefresh={refreshWorkspace}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              id={`nav-mobile-${item.id}`}
              type="button"
              className={`mobile-nav-btn ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
