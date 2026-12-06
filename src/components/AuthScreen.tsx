"use client";

import { useState, type FormEvent } from "react";
import {
  Clock,
  Globe,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
} from "lucide-react";
import { signInWithEmail, signUpWithEmail } from "@/lib/dataService";
import type { Profile, Role, SyncMode } from "@/types/app";

interface AuthScreenProps {
  syncMode: SyncMode;
  onAuthenticated: (profile: Profile) => void;
}

export default function AuthScreen({
  syncMode,
  onAuthenticated,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [role, setRole] = useState<Role>("member");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === "signin") {
        const profile = await signInWithEmail(email, password);
        onAuthenticated(profile);
      } else {
        const res = await signUpWithEmail({
          email,
          password,
          fullName,
          department,
          role,
        });
        if (res.needsEmailConfirmation) {
          setNotice(
            "Account created! Check your inbox to confirm your email, then sign in."
          );
          setMode("signin");
        } else if (res.profile) {
          onAuthenticated(res.profile);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoQuickLogin(demoEmail: string, demoPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const profile = await signInWithEmail(demoEmail, demoPassword);
      onAuthenticated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-container">
        <section className="auth-aside" aria-label="About TeamPulse">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
              <span className="brand-mark" aria-hidden="true">
                <Clock size={18} strokeWidth={2.4} />
              </span>
              <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>
                TeamPulse
              </span>
            </div>

            <h1>One live workspace for attendance, shifts, and daily work logs.</h1>
            <p>
              Built for teams working across offices, job sites, and remote locations.
              Every clock-in, schedule change, and work log syncs across mobile and
              laptop browsers automatically.
            </p>
          </div>

          <ul className="auth-feature-list">
            <li className="auth-feature-item">
              <Globe size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Real-time cloud sync powered by Supabase & PostgreSQL</span>
            </li>
            <li className="auth-feature-item">
              <Smartphone size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Mobile & laptop browser ready — installable as a home-screen PWA</span>
            </li>
            <li className="auth-feature-item">
              <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Role-based access for Admins and Team Members</span>
            </li>
          </ul>
        </section>

        <section className="auth-form-pane" aria-label="Sign in or create account">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div className="segmented" role="tablist" aria-label="Authentication mode">
              <button
                id="auth-tab-signin"
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                className={`segmented-btn ${mode === "signin" ? "active" : ""}`}
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setNotice(null);
                }}
              >
                Sign In
              </button>
              <button
                id="auth-tab-signup"
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={`segmented-btn ${mode === "signup" ? "active" : ""}`}
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setNotice(null);
                }}
              >
                Create Account
              </button>
            </div>

            <span className={`status-pill ${syncMode === "supabase" ? "working" : "on_break"}`}>
              <span className="status-dot" />
              {syncMode === "supabase" ? "Cloud Connected" : "Local Demo Mode"}
            </span>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "signup" && (
              <>
                <div className="field">
                  <label htmlFor="auth-fullname">Full Name</label>
                  <input
                    id="auth-fullname"
                    className="input"
                    type="text"
                    required
                    placeholder="e.g. Jordan Patel"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="auth-department">Team / Department</label>
                    <input
                      id="auth-department"
                      className="input"
                      type="text"
                      placeholder="Operations"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="auth-role">Role</label>
                    <select
                      id="auth-role"
                      className="select"
                      value={role}
                      onChange={(e) => setRole(e.target.value as Role)}
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="auth-email">Work Email</label>
              <input
                id="auth-email"
                className="input"
                type="email"
                required
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                className="input"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            {notice && (
              <div className="auth-success" role="status">
                {notice}
              </div>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{ width: "100%", marginTop: 4 }}
            >
              {loading
                ? "Please wait..."
                : mode === "signin"
                ? "Sign In to Workspace"
                : "Create Team Account"}
            </button>
          </form>

          {syncMode === "demo" && (
            <div className="demo-quick-box">
              <div className="demo-quick-label">
                Instant Demo Access (syncs across browser tabs right now)
              </div>
              <div className="demo-quick-buttons">
                <button
                  id="demo-login-admin"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={loading}
                  onClick={() => handleDemoQuickLogin("admin@teampulse.app", "admin123")}
                >
                  <UserCheck size={15} />
                  Admin (Maya)
                </button>
                <button
                  id="demo-login-member"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={loading}
                  onClick={() => handleDemoQuickLogin("alex@teampulse.app", "member123")}
                >
                  <Users size={15} />
                  Member (Alex)
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
