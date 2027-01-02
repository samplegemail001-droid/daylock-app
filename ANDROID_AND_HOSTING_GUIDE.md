# DAYLOCK — Backend, Security & Android APK Setup Guide

This starter kit wraps your existing `daylock.html` (all features, 5 themes, 5 mini games, tap sounds unchanged) so you can add **real multi-user authentication**, a **secure cloud database**, and build an **installable Android APK** using only your browser on an Android phone (no laptop required).

## What Is Included in This Kit
- `www/index.html` — Your current working DAYLOCK app
- `capacitor.config.json` & `package.json` — Android wrapper config (Capacitor 6)
- `supabase/schema.sql` — PostgreSQL schema with strict Row Level Security (RLS)
- `supabase/auth-bridge-example.js` — Reference HTTPS authentication & data sync functions
- `.github/workflows/build-apk.yml` — Free cloud workflow to build an Android APK on GitHub

## Free vs Paid Services
- **Supabase (Auth + PostgreSQL Database):** Free tier (good for testing & small user base; paid plan needed later for high traffic / no auto-pausing).
- **GitHub (Code hosting + GitHub Actions APK builds + Releases download link):** Free for public repos (limited free minutes for private repos).
- **Google Play Store publishing (optional):** $25 one-time developer account fee (not needed if sharing the APK link directly).
- **Signing a Release APK:** Free using your own Android keystore stored safely in GitHub Secrets.

## Step 1: Set Up Secure Backend & Database (Supabase)
1. Open [supabase.com](https://supabase.com) on your phone and create a free account and project.
2. Open **SQL Editor -> New Query**, paste the contents of `supabase/schema.sql`, and tap **Run**.
3. Go to **Authentication -> Providers -> Email** and disable **"Confirm email"** only if using username-only login (or better, add real email verification for public launch).
4. Copy your **Project URL** and **anon public key** from **Settings -> API**.
   - NEVER copy or embed the `service_role` key into your app.
5. For **Delete Account** (removing the row from `auth.users`), create a Supabase Edge Function that checks the caller's JWT and calls `auth.admin.deleteUser(user.id)`.

## Step 2: Build Your Android APK in the Cloud (No PC Needed)
1. Create a free account at [github.com](https://github.com) and create a new repository.
2. Upload all files from this ZIP (keeping the folders `www/`, `supabase/`, and `.github/workflows/`).
3. Open the **Actions** tab, select **Build DAYLOCK Android APK**, and tap **Run workflow**.
4. Wait ~5 minutes. When it finishes, download the generated `DAYLOCK-debug-apk` zip and install `app-debug.apk` on your Android phone.

## Step 3: Release APK & Public Sharing
- For public sharing, generate a private Android release keystore (`keytool -genkey ...`), store it as GitHub Secrets, and change `./gradlew assembleDebug` to `./gradlew assembleRelease` (signed).
- Upload each new signed `.apk` under **GitHub -> Releases -> Create a new release** to get a free public HTTPS download link anyone can open on Android.
- To ship future updates: edit `www/index.html`, bump `version` in `package.json`, push/upload, and re-run the workflow.
