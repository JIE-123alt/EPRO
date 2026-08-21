# ClearTalk — deployment guide

This is a standalone version of ClearTalk: an English-learning app for Malaysian admin staff, with an AI Topic Builder and AI-assisted notice drafting.

It's a web app that installs to a phone or tablet home screen like an app (a PWA) — not an App Store / Play Store app. No coding is required to deploy it, just clicking through a few free signups.

**What you're setting up:**
- **Supabase** — a free database that stores each user's progress, so it syncs across their devices and stays private to them.
- **Vercel** — free hosting that gives the app a real URL, plus runs the small server-side function that talks to the AI (so your API key never sits in browser code).
- **An Anthropic API key** — this is what powers the two AI features. It's billed separately from any Claude.ai subscription, pay-as-you-go, typically fractions of a cent per generation.

Total time: roughly 30–45 minutes, all free-tier.

---

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → sign up (free) → **New project**.
2. Once it's ready, open the **SQL Editor** → **New query**.
3. Paste in the contents of `supabase-schema.sql` (included in this project) and click **Run**. This creates one table (`progress`) with security rules so each user can only ever see their own data.
4. Go to **Settings → API**. Copy the **Project URL** and the **anon public** key — you'll need both shortly.
5. Optional, for smoother personal/team use: go to **Authentication → Providers → Email** and turn **off** "Confirm email" so new users can sign in immediately without checking their inbox. (Leave it on if you'd rather have that extra verification step.)

## 2. Get an Anthropic API key

1. Go to [console.anthropic.com](https://console.anthropic.com) → sign up → **API Keys** → **Create Key**.
2. Copy the key (starts with `sk-ant-...`) — you won't be able to see it again, so save it somewhere safe.
3. Since you mentioned others will use this too: go to **Settings → Limits** and set a monthly spending cap so usage across everyone can't run away unexpectedly. A few dollars a month comfortably covers a small group generating vocab/notices regularly.

## 3. Push this project to GitHub

1. Create a new (private is fine) repository on [github.com](https://github.com).
2. From this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

## 4. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → sign up (you can use your GitHub account) → **Add New → Project** → import the repository you just pushed.
2. Vercel will auto-detect it as a Vite project — leave the build settings as default.
3. Before deploying, open **Environment Variables** and add:
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | your Supabase Project URL |
   | `VITE_SUPABASE_ANON_KEY` | your Supabase anon public key |
   | `ANTHROPIC_API_KEY` | your Anthropic API key (from step 2) |
4. Click **Deploy**. After a minute or two you'll get a live URL like `cleartalk-yourname.vercel.app`.

That URL is the app. Anyone can open it in a browser and use it — nothing further to install on your end.

## 5. Install it on a phone or tablet

- **iPhone/iPad:** open the URL in **Safari** → tap the Share icon → **Add to Home Screen**.
- **Android:** open the URL in **Chrome** → tap the ⋮ menu → **Add to Home screen** / **Install app**.

It'll then open full-screen with its own icon, like a normal app.

## 6. Sharing this with others

Because sign-in uses Supabase Auth, this already supports multiple people — just share the URL. Each person taps **Create account**, sets their own email + password, and everything they do (progress, streaks, notes, saved notices) is private to their account only; nobody can see anyone else's data.

Two things worth knowing as you share it more widely:
- **Cost scales with use.** All AI generations run through your Anthropic key, so more users generating more content means a bit more spend — the cap from step 2 keeps this bounded.
- **Sign-ups are open by default.** Anyone with the link can create an account. If you'd rather it stay invite-only, in Supabase go to **Authentication → Providers → Email** and disable public sign-ups — you'd then create accounts for people manually from the Supabase dashboard (**Authentication → Users → Add user**).

---

## Local development (optional)

If you want to run it on your own computer first:

```bash
npm install
cp .env.example .env.local
# edit .env.local with your real Supabase URL + anon key
npm run dev
```

The AI features won't work locally unless you also run `vercel dev` (which loads the `/api` function with your `ANTHROPIC_API_KEY`) instead of `npm run dev`. For a quick look at the UI, `npm run dev` alone is enough — everything else needs the deployed version.

## What's included

- `src/App.jsx` — the entire app (lessons, quizzes, spaced-repetition review, AI Topic Builder, Notes & Notice Drafts)
- `src/Auth.jsx` — sign-in / sign-up screen
- `src/supabaseClient.js` — Supabase connection
- `api/claude.js` — serverless function that keeps your AI key server-side only
- `supabase-schema.sql` — the one table + security rules to run in Supabase

## Known limitations

- This is a PWA, not a native App Store / Play Store app — installing it is a browser action ("Add to Home Screen"), not an app-store download.
- No offline support — it needs a network connection (for Supabase and the AI features).
- I built and syntax/build-checked this project, but haven't run it against a live Supabase project or a live AI key myself — please do a full click-through after your first deploy (sign up, complete a lesson, try both AI features, close and reopen to confirm progress persisted) and let me know if anything needs fixing.
