# TeamPulse — Attendance, Shifts & Daily Work Logs

A responsive **Next.js + Supabase** web application built for teams on both **mobile and laptop browsers** (PWA-ready) with real-time multi-device sync and role-based access (**Admin** & **Member**).

## Features
- **Live Attendance Clock:** Real-time ticking shift timer, Break / Resume tracking, location tagging (`Office`, `Remote`, `On-site`), and live team presence.
- **Weekly Shift Schedule:** Day-by-day schedule view, team member filters, Admin shift assignment & deletion, and live status updates.
- **Daily Work Logs:** Team members submit daily summaries, hours, categories, and blockers; Admins can review/approve logs with feedback notes and export CSV reports.
- **Role-Based Access:** Email & password authentication with **Admin** and **Member** roles enforced via Supabase Row Level Security (RLS).
- **Instant Local Demo Mode:** Works out of the box before connecting Supabase (with cross-tab live sync via `BroadcastChannel`).

---

## Launch Worldwide (Free Tier: Supabase + Vercel)

### 1. Set Up Supabase (Database + Auth + Worldwide Realtime Sync)
1. Go to [supabase.com](https://supabase.com) and create a new free project.
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and click **Run**.
   - This creates `profiles`, `attendance_sessions`, `shifts`, and `work_logs`, sets up Admin/Member RLS security policies, and turns on Realtime sync.
   - The first user who signs up automatically becomes an **Admin**.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public key` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 2. Test Locally (Optional)
```bash
cp .env.example .env.local
# Add your Supabase URL and Anon Key into .env.local
npm install
npm run dev
```

### 3. Deploy Worldwide on Vercel
1. Push this project folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com), click **Add New Project**, and import your repository.
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Click **Deploy**.

Your team now has a live HTTPS link that works on every phone and laptop browser worldwide, syncs in real time, and can be added to iPhone/Android home screens.
