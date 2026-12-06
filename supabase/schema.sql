-- TeamPulse Production Schema for Supabase (PostgreSQL + Realtime + RLS)
-- Run this entire script inside your Supabase project: SQL Editor -> New Query -> Run

-- 1. PROFILES TABLE (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  department text not null default 'Operations',
  avatar_color text not null default '#147A53',
  created_at timestamptz not null default now()
);

-- 2. ATTENDANCE SESSIONS TABLE (clock in, breaks, clock out)
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  break_started_at timestamptz,
  total_break_seconds integer not null default 0,
  location text not null default 'Remote' check (location in ('Office', 'Remote', 'On-site')),
  note text not null default '',
  status text not null default 'working' check (status in ('working', 'on_break', 'completed')),
  created_at timestamptz not null default now()
);

-- 3. SHIFTS TABLE (weekly team shift schedules)
create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  shift_date date not null,
  start_time text not null,
  end_time text not null,
  role_label text not null default 'General Shift',
  location text not null default 'Remote' check (location in ('Office', 'Remote', 'On-site')),
  notes text not null default '',
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. DAILY WORK LOGS TABLE
create table if not exists public.work_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  title text not null,
  summary text not null,
  hours numeric(4,2) not null default 8.0,
  category text not null default 'Operations',
  blockers text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'reviewed')),
  admin_note text not null default '',
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- HELPER FUNCTION: check if current user is an admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- AUTOMATIC PROFILE CREATION ON SIGN-UP
-- The very first user who registers automatically becomes an admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_count integer;
  assigned_role text;
begin
  select count(*) into user_count from public.profiles;
  if user_count = 0 then
    assigned_role := 'admin';
  else
    assigned_role := coalesce(new.raw_user_meta_data->>'role', 'member');
    if assigned_role not in ('admin', 'member') then
      assigned_role := 'member';
    end if;
  end if;

  insert into public.profiles (id, email, full_name, role, department)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
    assigned_role,
    coalesce(nullif(new.raw_user_meta_data->>'department', ''), 'General')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.shifts enable row level security;
alter table public.work_logs enable row level security;

-- Profiles policies
create policy "Team members can view all profiles"
  on public.profiles for select to authenticated using (true);

create policy "Users can update own profile name/department"
  on public.profiles for update to authenticated
  using (auth.uid() = id or public.is_admin());

-- Attendance policies
create policy "Team members can view attendance"
  on public.attendance_sessions for select to authenticated using (true);

create policy "Users can clock in for themselves"
  on public.attendance_sessions for insert to authenticated
  with check (auth.uid() = user_id or public.is_admin());

create policy "Users can update own attendance or admins can update any"
  on public.attendance_sessions for update to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins can delete attendance entries"
  on public.attendance_sessions for delete to authenticated
  using (public.is_admin());

-- Shifts policies
create policy "Team members can view all shifts"
  on public.shifts for select to authenticated using (true);

create policy "Admins can create shifts"
  on public.shifts for insert to authenticated
  with check (public.is_admin());

create policy "Admins can update shifts or assigned user can update status"
  on public.shifts for update to authenticated
  using (public.is_admin() or auth.uid() = user_id);

create policy "Admins can delete shifts"
  on public.shifts for delete to authenticated
  using (public.is_admin());

-- Work logs policies
create policy "Team members can view work logs"
  on public.work_logs for select to authenticated using (true);

create policy "Users can create own work logs"
  on public.work_logs for insert to authenticated
  with check (auth.uid() = user_id or public.is_admin());

create policy "Users can edit own logs and admins can review any log"
  on public.work_logs for update to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "Users can delete own logs or admins can delete any"
  on public.work_logs for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- ENABLE WORLDWIDE REALTIME SYNC ON ALL TABLES
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.attendance_sessions;
alter publication supabase_realtime add table public.shifts;
alter publication supabase_realtime add table public.work_logs;
