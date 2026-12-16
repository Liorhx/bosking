# Bosking Storefront — Free Production Setup Guide

This project runs in **Local Preview Mode** right out of the box (`npm run dev`), and switches automatically to **Live Production Mode** once you paste your free keys into `.env.local`.

---

## 1. Run Locally Right Now
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.
- Test **Track Order** with sample ID `BOSK-1001`
- Test **Batch Authenticity** with `BK-2026-RO01`
- Test **Login Preview** with Email OTP `123456` or Google Preview

---

## 2. Connect Free Supabase Database + Auth (50,000 Free Monthly Users)
1. Create a free project at **supabase.com**.
2. Go to **SQL Editor -> New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Project Settings -> API** and copy:
   - `Project URL` -> `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY` (keep secret, server-only)
4. Copy `.env.example` to `.env.local` and paste those keys + your `ADMIN_EMAILS`.

---

## 3. Enable Google Login + 6-Digit Email OTP (100% Free)
### A. Google Login
1. In **Google Cloud Console**, create an **OAuth 2.0 Client ID** (Web application).
2. Add your Supabase callback URL (`https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`) as an Authorized Redirect URI.
3. In **Supabase -> Authentication -> Providers -> Google**, enable it and paste your Google Client ID & Secret.
4. In **Supabase -> Authentication -> URL Configuration**, set:
   - **Site URL:** `https://your-bosking-domain.com` (or `http://localhost:3000` locally)
   - **Redirect URLs:** `https://your-bosking-domain.com/auth/callback` and `http://localhost:3000/auth/callback`

### B. 6-Digit Email OTP (Using Your Domain + Brevo Free SMTP — 300 Emails/Day)
Supabase's default mailer is limited to ~2 emails/hour. Since you own a domain:
1. Create a free account at **brevo.com** (300 free emails/day = ~9,000/month for \$0).
2. Verify your domain in Brevo (add the DNS TXT/DKIM records).
3. In **Supabase -> Project Settings -> Auth -> SMTP Settings**, turn on **Enable Custom SMTP** and enter your Brevo SMTP host (`smtp-relay.brevo.com`, port `587`, login & SMTP key).
4. In **Supabase -> Authentication -> Email Templates -> Magic Link**, change the template body to show the 6-digit code using `{{ .Token }}`:
   ```html
   <h2>Your Bosking Verification Code</h2>
   <p>Enter this 6-digit code to sign in:</p>
   <h1>{{ .Token }}</h1>
   ```

---

## 4. Connect Razorpay or Cashfree (Free Mobile OTP at Checkout)
- Add `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (or `CASHFREE_APP_ID` + `CASHFREE_SECRET_KEY`) in `.env.local` / Vercel.
- Phone number is collected only at `/checkout`, and Razorpay/Cashfree handles mobile OTP verification inside its modal for free.
- Cash on Delivery (COD) works with \$0 gateway fees.

---

## 5. Deploy Free with Your Custom Domain (Vercel)
1. Push `C:\Developer\bosking` to GitHub.
2. Import the repository on **vercel.com** (Hobby Free plan).
3. Add all environment variables from `.env.local` in Vercel Project Settings.
4. Go to **Vercel -> Settings -> Domains**, add your domain (e.g., `bosking.in` / `bosking.com`), and update your domain's DNS records as shown.
