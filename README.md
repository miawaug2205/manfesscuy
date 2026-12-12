# MANFESS — Anonymous message board

A responsive React + Vite + Supabase anonymous message board with public feed and an admin moderation dashboard.

## Features
- Anonymous submissions: no sender name, account, profile, or email is collected by the app.
- Public feed shows only approved messages.
- Every new submission starts as `pending`; an admin approves it before publication.
- Categories: Love, Confession, Friendship, Random.
- Admin login through Supabase Auth; admin role is enforced by PostgreSQL Row Level Security (RLS).
- Responsive minimal design, live feed refresh, basic honeypot field, and message length validation.

## 1. Create the Supabase project
1. Create a project at https://supabase.com/.
2. Open **SQL Editor** and run all contents of `supabase/schema.sql`.
3. Open **Project Settings → API** and copy the Project URL and `anon` / publishable key.
4. Copy `.env.example` to `.env` and fill in those values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

The anon/publishable key is designed to be used in a browser. **Never put the Supabase `service_role` key in this frontend project.**

## 2. Create your admin account
1. In Supabase Dashboard, open **Authentication → Users**.
2. Create/invite your admin user with an email and password.
3. Copy the user's UUID.
4. In SQL Editor, assign the admin role:

```sql
insert into public.manfess_admins (user_id)
values ('PASTE-ADMIN-USER-UUID-HERE');
```

Or assign by email:

```sql
insert into public.manfess_admins (user_id)
select id from auth.users where email = 'admin@example.com';
```

Only a user whose UUID exists in `manfess_admins` can approve, unpublish, or delete messages. Do not expose admin credentials.

## 3. Run locally
Install Node.js 20+ then:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

Build a production bundle:

```bash
npm run build
npm run preview
```

## 4. Deploy to Vercel (or Netlify)
1. Push this project to a private/public GitHub repository.
2. Import the repository in Vercel.
3. Set build command `npm run build` and output directory `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's Environment Variables.
5. Deploy.
6. In Supabase **Authentication → URL Configuration**, set your production website URL as the Site URL and add it to Redirect URLs if needed.

## Important privacy and safety notes
- The app does not ask for or display sender identity. The public feed contains only message text, category, and timestamp.
- Anonymous does not mean impossible to trace at infrastructure level: Supabase and your hosting provider may process technical request metadata under their own policies. Do not promise absolute anonymity.
- Public means approved messages can be read by anyone. Warn users not to submit phone numbers, addresses, passwords, student IDs, or other private details.
- This starter uses a honeypot and database validation, not enterprise-grade abuse prevention. Before a high-traffic public launch, add server-side rate limiting/CAPTCHA (for example, a Supabase Edge Function + Turnstile), reporting workflow, and a clear community guideline.
- Supabase RLS is the security boundary. Do not disable RLS or expose a service-role key in browser code.
- New submissions are moderated first even though the feed is public. This prevents unreviewed content from appearing immediately.

## Project structure
```text
manfess/
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   └── supabase.ts
├── supabase/
│   └── schema.sql
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```
