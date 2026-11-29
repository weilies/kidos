# Kidos – Darjah 4 Bahasa Malaysia coach

Cloudflare Worker + Neon Postgres. Kid and parent sign in with Google.

- `/` – kid app (adaptive daily practice, monthly assessment)
- `/parent` – parent report (progress, skills, weak spots, CSV)
- Difficulty is per skill (levels 1-3): ≥80% in a session moves up, ≤40% moves down.
- Each practice mixes: 3 retries of earlier misses + questions sampled toward his weakest skills.
- New questions: edit `src/questions.ts`, push, Cloudflare redeploys.

## One-time setup (order matters)

### 1. Deploy the Worker (no secrets yet)
1. Cloudflare dashboard → Workers & Pages → Create → **Import a repository** → pick `weilies/kidos`.
2. Project name `kidos`, branch `main`, build command empty, deploy command `npx wrangler deploy`.
3. Deploy. Note the URL, e.g. `https://kidos.<your-subdomain>.workers.dev`. (It shows an error until step 3; that's expected.)

### 2. Google sign-in (Client ID)
1. https://console.cloud.google.com → create project `kidos`.
2. **Google Auth Platform** (or APIs & Services → OAuth consent screen):
   - Branding: app name `Kidos`, your support email.
   - Audience: **External**, publishing status **Testing**.
   - **Test users**: add the kid's Gmail AND your own Gmail. (Only listed users can sign in while in Testing.)
3. **Clients** (or Credentials) → Create OAuth client ID → type **Web application**.
   - **Authorized JavaScript origins**: your Worker URL from step 1 (no trailing slash). Leave redirect URIs empty.
4. Copy the **Client ID** (ends in `.apps.googleusercontent.com`). You do not need the client secret.

### 3. Worker secrets
Cloudflare → Workers & Pages → `kidos` → Settings → Variables and Secrets → add (type **Secret**):

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string (Vercel → Storage → `kidos` → `.env.local`, the `DATABASE_URL`) |
| `GOOGLE_CLIENT_ID` | the Client ID from step 2 |
| `KID_EMAIL` | his Gmail |
| `PARENT_EMAIL` | your Gmail |
| `SESSION_SECRET` | any random 32+ chars (`openssl rand -base64 32`) |

Then Deployments → redeploy so the secrets apply.

### 4. Test
1. Open the Worker URL, sign in with **your** Gmail, do one practice, open **📊 Laporan ibu bapa**.
2. Sign in with his Gmail on his device; he should land on the kid home screen (no parent button).
3. Your test attempt is stored under your email and is excluded from his report.

## If his Gmail is a Family Link (under-13) account
Google can block supervised accounts from signing in to third-party sites. If sign-in fails only for his account, tell Claude and a parent-set PIN login will be added.

## Database
Schema is in `schema.sql` (already applied to Neon project `kidos`).
