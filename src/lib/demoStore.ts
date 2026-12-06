import type {
  AttendanceSession,
  LocationType,
  LogCategory,
  Profile,
  Role,
  Shift,
  ShiftStatus,
  WorkLog,
  WorkspaceSnapshot,
} from "@/types/app";
import { todayISO } from "@/lib/timeUtils";

const DATA_KEY = "teampulse_demo_workspace_v1";
const AUTH_KEY = "teampulse_demo_session_v1";
const PASSWORDS_KEY = "teampulse_demo_passwords_v1";
const CHANNEL_NAME = "teampulse_realtime_sync_v1";

const AVATAR_COLORS = [
  "#147A53",
  "#26598E",
  "#9B5A1F",
  "#7C3A58",
  "#2E6B62",
  "#4A5568",
];

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildSeedWorkspace(): WorkspaceSnapshot {
  const now = Date.now();
  const threeHoursAgo = new Date(now - 3 * 3600 * 1000 - 18 * 60 * 1000).toISOString();
  const twoHoursAgo = new Date(now - 2 * 3600 * 1000 - 42 * 60 * 1000).toISOString();
  const fifteenMinsAgo = new Date(now - 15 * 60 * 1000).toISOString();
  const yesterdayIn = new Date(now - 26 * 3600 * 1000).toISOString();
  const yesterdayOut = new Date(now - 18 * 3600 * 1000).toISOString();

  const profiles: Profile[] = [
    {
      id: "demo_admin_maya",
      email: "admin@teampulse.app",
      full_name: "Maya Lin",
      role: "admin",
      department: "Operations Lead",
      avatar_color: "#147A53",
      created_at: new Date(now - 30 * 86400 * 1000).toISOString(),
    },
    {
      id: "demo_member_alex",
      email: "alex@teampulse.app",
      full_name: "Alex Rivera",
      role: "member",
      department: "Field Operations",
      avatar_color: "#26598E",
      created_at: new Date(now - 25 * 86400 * 1000).toISOString(),
    },
    {
      id: "demo_member_priya",
      email: "priya@teampulse.app",
      full_name: "Priya Nair",
      role: "member",
      department: "Client Support",
      avatar_color: "#9B5A1F",
      created_at: new Date(now - 18 * 86400 * 1000).toISOString(),
    },
    {
      id: "demo_member_david",
      email: "david@teampulse.app",
      full_name: "David Okafor",
      role: "member",
      department: "Engineering",
      avatar_color: "#2E6B62",
      created_at: new Date(now - 12 * 86400 * 1000).toISOString(),
    },
  ];

  const sessions: AttendanceSession[] = [
    {
      id: "sess_seed_1",
      user_id: "demo_admin_maya",
      clock_in: threeHoursAgo,
      clock_out: null,
      break_started_at: null,
      total_break_seconds: 600,
      location: "Office",
      note: "Morning shift coordination & sprint review",
      status: "working",
      created_at: threeHoursAgo,
    },
    {
      id: "sess_seed_2",
      user_id: "demo_member_priya",
      clock_in: twoHoursAgo,
      clock_out: null,
      break_started_at: fifteenMinsAgo,
      total_break_seconds: 0,
      location: "Remote",
      note: "Handling priority customer tickets",
      status: "on_break",
      created_at: twoHoursAgo,
    },
    {
      id: "sess_seed_3",
      user_id: "demo_member_alex",
      clock_in: yesterdayIn,
      clock_out: yesterdayOut,
      break_started_at: null,
      total_break_seconds: 1800,
      location: "On-site",
      note: "West warehouse inventory check",
      status: "completed",
      created_at: yesterdayIn,
    },
  ];

  const shifts: Shift[] = [
    {
      id: "shift_seed_1",
      user_id: "demo_admin_maya",
      shift_date: todayISO(0),
      start_time: "08:30",
      end_time: "17:00",
      role_label: "Shift Lead",
      location: "Office",
      notes: "Oversee morning handoff and review daily work logs",
      status: "in_progress",
      created_by: "demo_admin_maya",
      created_at: yesterdayIn,
    },
    {
      id: "shift_seed_2",
      user_id: "demo_member_alex",
      shift_date: todayISO(0),
      start_time: "09:00",
      end_time: "17:30",
      role_label: "Field Technician",
      location: "On-site",
      notes: "Client installation checks — North sector",
      status: "scheduled",
      created_by: "demo_admin_maya",
      created_at: yesterdayIn,
    },
    {
      id: "shift_seed_3",
      user_id: "demo_member_priya",
      shift_date: todayISO(0),
      start_time: "10:00",
      end_time: "18:30",
      role_label: "Support Desk",
      location: "Remote",
      notes: "Live chat & email queue coverage",
      status: "in_progress",
      created_by: "demo_admin_maya",
      created_at: yesterdayIn,
    },
    {
      id: "shift_seed_4",
      user_id: "demo_member_david",
      shift_date: todayISO(1),
      start_time: "09:00",
      end_time: "17:00",
      role_label: "Backend On-Call",
      location: "Remote",
      notes: "Database sync monitoring & deployment verification",
      status: "scheduled",
      created_by: "demo_admin_maya",
      created_at: yesterdayIn,
    },
    {
      id: "shift_seed_5",
      user_id: "demo_member_alex",
      shift_date: todayISO(1),
      start_time: "08:00",
      end_time: "16:30",
      role_label: "Morning Dispatch",
      location: "Office",
      notes: "Equipment prep and delivery sign-offs",
      status: "scheduled",
      created_by: "demo_admin_maya",
      created_at: yesterdayIn,
    },
    {
      id: "shift_seed_6",
      user_id: "demo_member_priya",
      shift_date: todayISO(2),
      start_time: "11:00",
      end_time: "19:30",
      role_label: "Afternoon Support",
      location: "Remote",
      notes: "APAC & Europe afternoon support window",
      status: "scheduled",
      created_by: "demo_admin_maya",
      created_at: yesterdayIn,
    },
  ];

  const logs: WorkLog[] = [
    {
      id: "log_seed_1",
      user_id: "demo_member_alex",
      log_date: todayISO(-1),
      title: "North Sector Equipment Inspection & Calibration",
      summary:
        "Completed preventive checks on 14 active field terminals, replaced two worn battery packs, and updated serial records in the tracking sheet.",
      hours: 7.5,
      category: "Field Work",
      blockers: "Unit #12 requires a spare mounting bracket next week.",
      status: "reviewed",
      admin_note: "Great turnaround — bracket ordered for Monday delivery.",
      reviewed_by: "demo_admin_maya",
      created_at: yesterdayOut,
    },
    {
      id: "log_seed_2",
      user_id: "demo_member_priya",
      log_date: todayISO(0),
      title: "Resolved 22 Priority Tickets & Updated Onboarding FAQ",
      summary:
        "Cleared the morning support backlog with a 98% satisfaction score and documented two recurring mobile login fixes for the team.",
      hours: 4.5,
      category: "Client Support",
      blockers: "",
      status: "submitted",
      admin_note: "",
      reviewed_by: null,
      created_at: new Date(now - 30 * 60 * 1000).toISOString(),
    },
    {
      id: "log_seed_3",
      user_id: "demo_member_david",
      log_date: todayISO(-1),
      title: "API Latency Optimization & Mobile Cache Fix",
      summary:
        "Reduced payload size on the shift schedule endpoint by 42% and verified smooth syncing across Safari iOS and Chrome Android.",
      hours: 8,
      category: "Development",
      blockers: "",
      status: "reviewed",
      admin_note: "Confirmed noticeably snappier load times on mobile.",
      reviewed_by: "demo_admin_maya",
      created_at: yesterdayOut,
    },
  ];

  return { profiles, sessions, shifts, logs };
}

function getPasswordsMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(PASSWORDS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const initial: Record<string, string> = {
    "admin@teampulse.app": "admin123",
    "alex@teampulse.app": "member123",
    "priya@teampulse.app": "member123",
    "david@teampulse.app": "member123",
  };
  try {
    window.localStorage.setItem(PASSWORDS_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

function savePasswordsMap(map: Record<string, string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PASSWORDS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function readDemoWorkspace(): WorkspaceSnapshot {
  if (typeof window === "undefined") return buildSeedWorkspace();
  try {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceSnapshot;
      if (parsed && Array.isArray(parsed.profiles)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed
  }
  const seed = buildSeedWorkspace();
  writeDemoWorkspace(seed, false);
  return seed;
}

function broadcastChange(): void {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "sync", ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
}

export function writeDemoWorkspace(
  snapshot: WorkspaceSnapshot,
  notify = true
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore
  }
  if (notify) {
    broadcastChange();
  }
}

export function subscribeDemoWorkspace(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (event: StorageEvent) => {
    if (event.key === DATA_KEY || event.key === AUTH_KEY) {
      onChange();
    }
  };
  window.addEventListener("storage", onStorage);

  let ch: BroadcastChannel | null = null;
  if ("BroadcastChannel" in window) {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = () => onChange();
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    if (ch) ch.close();
  };
}

export function getDemoCurrentUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_KEY);
  } catch {
    return null;
  }
}

export function setDemoCurrentUserId(userId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.localStorage.setItem(AUTH_KEY, userId);
    } else {
      window.localStorage.removeItem(AUTH_KEY);
    }
  } catch {
    // ignore
  }
}

export function demoSignIn(email: string, password: string): Profile {
  const normalized = email.trim().toLowerCase();
  const ws = readDemoWorkspace();
  const profile = ws.profiles.find((p) => p.email.toLowerCase() === normalized);
  if (!profile) {
    throw new Error("No account found with that email. Try signing up or use a quick demo account.");
  }
  const passwords = getPasswordsMap();
  const stored = passwords[normalized];
  if (stored && stored !== password) {
    throw new Error("Incorrect password. (Demo passwords: admin123 or member123)");
  }
  setDemoCurrentUserId(profile.id);
  return profile;
}

export function demoSignUp(params: {
  email: string;
  password: string;
  fullName: string;
  department: string;
  role: Role;
}): Profile {
  const normalized = params.email.trim().toLowerCase();
  if (!normalized || !params.password || !params.fullName.trim()) {
    throw new Error("Please complete all required fields.");
  }
  if (params.password.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  const ws = readDemoWorkspace();
  if (ws.profiles.some((p) => p.email.toLowerCase() === normalized)) {
    throw new Error("An account with this email already exists. Please sign in.");
  }

  const newProfile: Profile = {
    id: createId("user"),
    email: normalized,
    full_name: params.fullName.trim(),
    role: params.role,
    department: params.department.trim() || "Operations",
    avatar_color: AVATAR_COLORS[ws.profiles.length % AVATAR_COLORS.length],
    created_at: new Date().toISOString(),
  };

  ws.profiles = [...ws.profiles, newProfile];
  writeDemoWorkspace(ws);

  const passwords = getPasswordsMap();
  passwords[normalized] = params.password;
  savePasswordsMap(passwords);

  setDemoCurrentUserId(newProfile.id);
  return newProfile;
}

export function demoAddTeamMember(params: {
  email: string;
  fullName: string;
  department: string;
  role: Role;
}): Profile {
  const normalized = params.email.trim().toLowerCase();
  const ws = readDemoWorkspace();
  if (ws.profiles.some((p) => p.email.toLowerCase() === normalized)) {
    throw new Error("A team member with that email already exists.");
  }
  const member: Profile = {
    id: createId("user"),
    email: normalized,
    full_name: params.fullName.trim(),
    role: params.role,
    department: params.department.trim() || "Operations",
    avatar_color: AVATAR_COLORS[ws.profiles.length % AVATAR_COLORS.length],
    created_at: new Date().toISOString(),
  };
  ws.profiles = [...ws.profiles, member];
  writeDemoWorkspace(ws);
  const passwords = getPasswordsMap();
  passwords[normalized] = "member123";
  savePasswordsMap(passwords);
  return member;
}

export function demoClockIn(
  userId: string,
  location: LocationType,
  note: string
): AttendanceSession {
  const ws = readDemoWorkspace();
  const active = ws.sessions.find((s) => s.user_id === userId && s.status !== "completed");
  if (active) return active;

  const nowIso = new Date().toISOString();
  const session: AttendanceSession = {
    id: createId("sess"),
    user_id: userId,
    clock_in: nowIso,
    clock_out: null,
    break_started_at: null,
    total_break_seconds: 0,
    location,
    note: note.trim(),
    status: "working",
    created_at: nowIso,
  };
  ws.sessions = [session, ...ws.sessions];
  writeDemoWorkspace(ws);
  return session;
}

export function demoToggleBreak(sessionId: string): void {
  const ws = readDemoWorkspace();
  ws.sessions = ws.sessions.map((s) => {
    if (s.id !== sessionId) return s;
    const nowIso = new Date().toISOString();
    if (s.status === "working") {
      return { ...s, status: "on_break", break_started_at: nowIso };
    }
    if (s.status === "on_break" && s.break_started_at) {
      const added = Math.max(
        0,
        Math.floor((Date.now() - new Date(s.break_started_at).getTime()) / 1000)
      );
      return {
        ...s,
        status: "working",
        break_started_at: null,
        total_break_seconds: s.total_break_seconds + added,
      };
    }
    return s;
  });
  writeDemoWorkspace(ws);
}

export function demoClockOut(sessionId: string): void {
  const ws = readDemoWorkspace();
  ws.sessions = ws.sessions.map((s) => {
    if (s.id !== sessionId) return s;
    let totalBreak = s.total_break_seconds;
    if (s.status === "on_break" && s.break_started_at) {
      totalBreak += Math.max(
        0,
        Math.floor((Date.now() - new Date(s.break_started_at).getTime()) / 1000)
      );
    }
    return {
      ...s,
      status: "completed",
      clock_out: new Date().toISOString(),
      break_started_at: null,
      total_break_seconds: totalBreak,
    };
  });
  writeDemoWorkspace(ws);
}

export function demoCreateShift(input: {
  user_id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  role_label: string;
  location: LocationType;
  notes: string;
  created_by: string;
}): Shift {
  const ws = readDemoWorkspace();
  const shift: Shift = {
    id: createId("shift"),
    ...input,
    status: "scheduled",
    created_at: new Date().toISOString(),
  };
  ws.shifts = [shift, ...ws.shifts];
  writeDemoWorkspace(ws);
  return shift;
}

export function demoUpdateShiftStatus(shiftId: string, status: ShiftStatus): void {
  const ws = readDemoWorkspace();
  ws.shifts = ws.shifts.map((s) => (s.id === shiftId ? { ...s, status } : s));
  writeDemoWorkspace(ws);
}

export function demoDeleteShift(shiftId: string): void {
  const ws = readDemoWorkspace();
  ws.shifts = ws.shifts.filter((s) => s.id !== shiftId);
  writeDemoWorkspace(ws);
}

export function demoCreateWorkLog(input: {
  user_id: string;
  log_date: string;
  title: string;
  summary: string;
  hours: number;
  category: LogCategory;
  blockers: string;
}): WorkLog {
  const ws = readDemoWorkspace();
  const log: WorkLog = {
    id: createId("log"),
    ...input,
    status: "submitted",
    admin_note: "",
    reviewed_by: null,
    created_at: new Date().toISOString(),
  };
  ws.logs = [log, ...ws.logs];
  writeDemoWorkspace(ws);
  return log;
}

export function demoReviewWorkLog(
  logId: string,
  adminId: string,
  adminNote: string
): void {
  const ws = readDemoWorkspace();
  ws.logs = ws.logs.map((l) =>
    l.id === logId
      ? {
          ...l,
          status: "reviewed",
          admin_note: adminNote.trim(),
          reviewed_by: adminId,
        }
      : l
  );
  writeDemoWorkspace(ws);
}

export function demoDeleteWorkLog(logId: string): void {
  const ws = readDemoWorkspace();
  ws.logs = ws.logs.filter((l) => l.id !== logId);
  writeDemoWorkspace(ws);
}

export function demoUpdateMemberRole(userId: string, role: Role): void {
  const ws = readDemoWorkspace();
  ws.profiles = ws.profiles.map((p) => (p.id === userId ? { ...p, role } : p));
  writeDemoWorkspace(ws);
}
