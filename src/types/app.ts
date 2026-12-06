export type Role = "admin" | "member";

export type LocationType = "Office" | "Remote" | "On-site";

export type AttendanceStatus = "working" | "on_break" | "completed";

export type ShiftStatus = "scheduled" | "in_progress" | "completed";

export type LogStatus = "submitted" | "reviewed";

export type LogCategory =
  | "Operations"
  | "Development"
  | "Client Support"
  | "Field Work"
  | "Design"
  | "Management";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  department: string;
  avatar_color: string;
  created_at: string;
}

export interface AttendanceSession {
  id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  break_started_at: string | null;
  total_break_seconds: number;
  location: LocationType;
  note: string;
  status: AttendanceStatus;
  created_at: string;
}

export interface Shift {
  id: string;
  user_id: string;
  shift_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  role_label: string;
  location: LocationType;
  notes: string;
  status: ShiftStatus;
  created_by: string | null;
  created_at: string;
}

export interface WorkLog {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  title: string;
  summary: string;
  hours: number;
  category: LogCategory;
  blockers: string;
  status: LogStatus;
  admin_note: string;
  reviewed_by: string | null;
  created_at: string;
}

export interface WorkspaceSnapshot {
  profiles: Profile[];
  sessions: AttendanceSession[];
  shifts: Shift[];
  logs: WorkLog[];
}

export type SyncMode = "supabase" | "demo";

export type ActiveTab = "clock" | "shifts" | "logs" | "team";
