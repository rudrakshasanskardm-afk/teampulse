import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  demoAddTeamMember,
  demoClockIn,
  demoClockOut,
  demoCreateShift,
  demoCreateWorkLog,
  demoDeleteShift,
  demoDeleteWorkLog,
  demoReviewWorkLog,
  demoSignIn,
  demoSignUp,
  demoToggleBreak,
  demoUpdateMemberRole,
  demoUpdateShiftStatus,
  getDemoCurrentUserId,
  readDemoWorkspace,
  setDemoCurrentUserId,
  subscribeDemoWorkspace,
} from "@/lib/demoStore";
import type {
  AttendanceSession,
  LocationType,
  LogCategory,
  Profile,
  Role,
  Shift,
  ShiftStatus,
  SyncMode,
  WorkLog,
  WorkspaceSnapshot,
} from "@/types/app";

export function getSyncMode(): SyncMode {
  return isSupabaseConfigured() ? "supabase" : "demo";
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const uid = getDemoCurrentUserId();
    if (!uid) return null;
    const ws = readDemoWorkspace();
    return ws.profiles.find((p) => p.id === uid) ?? null;
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();

  if (error || !data) return null;
  return data as Profile;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<Profile> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return demoSignIn(email, password);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Unable to sign in.");

  const { data: profile, error: profError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single();
  if (profError || !profile) {
    throw new Error(
      "Signed in, but profile record was not found. Make sure supabase/schema.sql was executed."
    );
  }
  return profile as Profile;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  fullName: string;
  department: string;
  role: Role;
}): Promise<{ profile: Profile | null; needsEmailConfirmation: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const profile = demoSignUp(params);
    return { profile, needsEmailConfirmation: false };
  }

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        department: params.department.trim() || "Operations",
        role: params.role,
      },
    },
  });
  if (error) throw new Error(error.message);

  if (!data.session || !data.user) {
    return { profile: null, needsEmailConfirmation: true };
  }

  // Wait briefly for the DB trigger to insert the profile row
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();
    if (profile) {
      return { profile: profile as Profile, needsEmailConfirmation: false };
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  return { profile: null, needsEmailConfirmation: false };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    setDemoCurrentUserId(null);
    return;
  }
  await supabase.auth.signOut();
}

export async function fetchWorkspace(): Promise<WorkspaceSnapshot> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return readDemoWorkspace();
  }

  const [profilesRes, sessionsRes, shiftsRes, logsRes] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: true }),
    supabase
      .from("attendance_sessions")
      .select("*")
      .order("clock_in", { ascending: false })
      .limit(150),
    supabase
      .from("shifts")
      .select("*")
      .order("shift_date", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("work_logs")
      .select("*")
      .order("log_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(150),
  ]);

  if (profilesRes.error) throw new Error(profilesRes.error.message);
  if (sessionsRes.error) throw new Error(sessionsRes.error.message);
  if (shiftsRes.error) throw new Error(shiftsRes.error.message);
  if (logsRes.error) throw new Error(logsRes.error.message);

  return {
    profiles: (profilesRes.data ?? []) as Profile[],
    sessions: (sessionsRes.data ?? []) as AttendanceSession[],
    shifts: (shiftsRes.data ?? []) as Shift[],
    logs: ((logsRes.data ?? []) as WorkLog[]).map((l) => ({
      ...l,
      hours: Number(l.hours),
    })),
  };
}

export function subscribeWorkspaceChanges(onChange: () => void): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return subscribeDemoWorkspace(onChange);
  }

  const channel = supabase
    .channel("teampulse-live-workspace")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "profiles" },
      onChange
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "attendance_sessions" },
      onChange
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "shifts" },
      onChange
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "work_logs" },
      onChange
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function clockIn(
  userId: string,
  location: LocationType,
  note: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoClockIn(userId, location, note);
    return;
  }
  const { error } = await supabase.from("attendance_sessions").insert({
    user_id: userId,
    location,
    note: note.trim(),
    status: "working",
  });
  if (error) throw new Error(error.message);
}

export async function toggleBreak(session: AttendanceSession): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoToggleBreak(session.id);
    return;
  }

  if (session.status === "working") {
    const { error } = await supabase
      .from("attendance_sessions")
      .update({
        status: "on_break",
        break_started_at: new Date().toISOString(),
      })
      .eq("id", session.id);
    if (error) throw new Error(error.message);
  } else if (session.status === "on_break" && session.break_started_at) {
    const added = Math.max(
      0,
      Math.floor((Date.now() - new Date(session.break_started_at).getTime()) / 1000)
    );
    const { error } = await supabase
      .from("attendance_sessions")
      .update({
        status: "working",
        break_started_at: null,
        total_break_seconds: session.total_break_seconds + added,
      })
      .eq("id", session.id);
    if (error) throw new Error(error.message);
  }
}

export async function clockOut(session: AttendanceSession): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoClockOut(session.id);
    return;
  }

  let totalBreak = session.total_break_seconds;
  if (session.status === "on_break" && session.break_started_at) {
    totalBreak += Math.max(
      0,
      Math.floor((Date.now() - new Date(session.break_started_at).getTime()) / 1000)
    );
  }

  const { error } = await supabase
    .from("attendance_sessions")
    .update({
      status: "completed",
      clock_out: new Date().toISOString(),
      break_started_at: null,
      total_break_seconds: totalBreak,
    })
    .eq("id", session.id);
  if (error) throw new Error(error.message);
}

export async function createShift(input: {
  user_id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  role_label: string;
  location: LocationType;
  notes: string;
  created_by: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoCreateShift(input);
    return;
  }
  const { error } = await supabase.from("shifts").insert({
    ...input,
    status: "scheduled",
  });
  if (error) throw new Error(error.message);
}

export async function updateShiftStatus(
  shiftId: string,
  status: ShiftStatus
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoUpdateShiftStatus(shiftId, status);
    return;
  }
  const { error } = await supabase
    .from("shifts")
    .update({ status })
    .eq("id", shiftId);
  if (error) throw new Error(error.message);
}

export async function deleteShift(shiftId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoDeleteShift(shiftId);
    return;
  }
  const { error } = await supabase.from("shifts").delete().eq("id", shiftId);
  if (error) throw new Error(error.message);
}

export async function createWorkLog(input: {
  user_id: string;
  log_date: string;
  title: string;
  summary: string;
  hours: number;
  category: LogCategory;
  blockers: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoCreateWorkLog(input);
    return;
  }
  const { error } = await supabase.from("work_logs").insert({
    ...input,
    status: "submitted",
  });
  if (error) throw new Error(error.message);
}

export async function reviewWorkLog(
  logId: string,
  adminId: string,
  adminNote: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoReviewWorkLog(logId, adminId, adminNote);
    return;
  }
  const { error } = await supabase
    .from("work_logs")
    .update({
      status: "reviewed",
      admin_note: adminNote.trim(),
      reviewed_by: adminId,
    })
    .eq("id", logId);
  if (error) throw new Error(error.message);
}

export async function deleteWorkLog(logId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoDeleteWorkLog(logId);
    return;
  }
  const { error } = await supabase.from("work_logs").delete().eq("id", logId);
  if (error) throw new Error(error.message);
}

export async function updateMemberRole(
  userId: string,
  role: Role
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    demoUpdateMemberRole(userId, role);
    return;
  }
  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId);
  if (error) throw new Error(error.message);
}

export async function addDemoMember(params: {
  email: string;
  fullName: string;
  department: string;
  role: Role;
}): Promise<void> {
  if (isSupabaseConfigured()) {
    throw new Error(
      "In Cloud mode, invite team members to create their own account on the Sign Up screen."
    );
  }
  demoAddTeamMember(params);
}
