# Dashboard — Setup Guide (fork → deploy in ~5 min)

This is a static dashboard (plain HTML/JS) that deploys on **Vercel** and syncs across your
devices with **Supabase**. WHOOP is an optional add-on.

---

## 1. Fork & deploy

1. **Fork** this repo to your GitHub.
2. Go to **vercel.com → Add New → Project → Import** your fork.
3. Framework Preset: **Other**. Root Directory: **`./`**. Build/output: leave blank (static).
4. **Deploy.** You'll get a URL like `https://your-app.vercel.app`.

> ⚠️ **There is no password or login.** The old `lock.js` password screen was removed, and it
> was client-side only anyway. Anyone who opens your Vercel URL loads the pages, and sync then
> pulls **all your data** from Supabase into their browser. They can also change or delete it,
> and the change syncs back to your devices. The SQL policy below lets anyone holding the
> public anon key read and write every row, and `/api/config` hands that key to every visitor.
> The real fix is Supabase Auth plus a row-level-security policy that only allows your account.

---

## 2. Supabase (cross-device sync) — required for sync

Create a free project at **supabase.com**, then run **both** SQL blocks in
**SQL Editor → New query → Run**.

### SQL #1 — `app_state` (all dashboard sync)
```sql
create table if not exists public.app_state (
  key        text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- The browser uses the ANON key, so allow it to read/write:
alter table public.app_state enable row level security;
create policy "anon full access app_state"
  on public.app_state for all
  to anon using (true) with check (true);

-- Instant cross-device updates:
alter publication supabase_realtime add table public.app_state;
```

### SQL #2 — progress-photo sync (Storage bucket)
Progress photos upload to a Supabase **Storage** bucket called `progress-photos` (only the
image URLs sync through `app_state`). Skip this if you don't need photos to sync across devices.
```sql
insert into storage.buckets (id, name, public)
values ('progress-photos', 'progress-photos', true)
on conflict (id) do nothing;

create policy "anon manage progress-photos"
  on storage.objects for all
  to anon
  using (bucket_id = 'progress-photos')
  with check (bucket_id = 'progress-photos');
```

### Connect YOUR Supabase — pick ONE way
Supabase → **Project Settings → API**. Copy the **Project URL** and the **anon / publishable** key.

**Way A — Vercel env vars (easiest, no code edits):**
In Vercel → **Settings → Environment Variables**, add:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | your Project URL |
| `SUPABASE_ANON_KEY` | your anon / publishable key |

Redeploy. The app reads these automatically via `/api/config`.

**Way B — edit the files:**
Replace the old URL/key in these files:
- [`sync.js`](sync.js)
- [`gym.html`](gym.html)

**Keeping the project alive:** free Supabase projects pause after about a week with no
traffic, and a project left paused too long can't be restored. [`vercel.json`](vercel.json)
runs [`api/keepalive.js`](api/keepalive.js) once a day (a one-row read) so that doesn't
happen. It uses the same two env vars. If sync can't reach the database, every page shows a
"Cloud sync isn't connected" notice.

**Moving to a new Supabase project:** each device keeps its own copy until it connects. The
first device that opens a page uploads its copy, and every other device then **replaces** its
local copy with the cloud one. So open every page (Hub, War Room, Elements, Career, Guild,
Finance, Gym, Water, Caffeine) on the device with your most up-to-date data **first**, then on
the other devices.

> ⚠️ Only the **anon** key (public) is used here. **Never** put the `service_role` key in code
> or in these env vars.

---

## 3. WHOOP (optional)

> ⚠️ The old Health page that hosted **Connect WHOOP** (`health.html`) has been removed, so there is
> currently no button that starts the login. The `api/whoop-*` endpoints and the caffeine page's
> WHOOP reader are still in place if you add one back.

If you add a Connect button back, the endpoints need these in Vercel → **Settings →
Environment Variables**, and the app's **Redirect URI** set to
`https://<your-domain>/api/whoop-callback`:

| Variable | Value |
|---|---|
| `WHOOP_CLIENT_ID` | your WHOOP app's Client ID |
| `WHOOP_CLIENT_SECRET` | your WHOOP app's Client Secret (**secret**) |

> The callback auto-detects the domain, so you do **not** need a `WHOOP_REDIRECT_URI` env var.

---

## 4. Nova — nothing to set up

Nova is a local rule engine: it picks one pre-written message from your own data. There is no
AI model, no API key and no network call.

---

## TL;DR
1. Fork → import to Vercel → deploy.
2. New Supabase → run the **SQL** above → paste your **URL + anon key** into `sync.js`,
   `gym.html`.
3. Read the warning in section 1: there is no login, so the URL alone exposes your data.
