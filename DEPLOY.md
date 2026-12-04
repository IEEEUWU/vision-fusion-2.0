# 🚀 Vision Fusion 2.0 – Production Deployment Guide

This guide provides the exact step-by-step order to deploy **Vision Fusion 2.0** to production for free using **Neon (PostgreSQL)**, **Render (FastAPI Backend)**, and **Vercel (React Frontend)**, plus connecting your **IEEE IAS Student Branch Subdomain**.

---

## 📋 Recommended Deployment Order
1. **Database (Neon.tech)** — Create a free PostgreSQL database and copy the connection URL.
2. **Backend (Render.com)** — Deploy the FastAPI backend connected to Neon PostgreSQL.
3. **Frontend (Vercel.com)** — Deploy the Vite + React frontend connected to your Render Backend URL.
4. **Custom Subdomain (IAS Domain DNS)** — Add your subdomain in Vercel and send the `CNAME` record to the IAS Student Branch domain admin.

*(Note: If you deploy Vercel Frontend first, you can add `VITE_API_URL` in Vercel Settings → Environment Variables after Render is ready, then click **Redeploy**).*

---

## 🗄️ Step 1: PostgreSQL Database Setup (Neon.tech — Free)

> Why Neon? Render's free PostgreSQL expires after 30 days, whereas Neon's free tier stays active permanently without losing student registrations.

1. Go to [neon.tech](https://neon.tech) and sign in with GitHub.
2. Click **Create a project**:
   - **Project Name:** `thundeR2001@
   `
   - **Postgres Version:** `16` (or latest)
   - **Region:** Closest region (e.g., Singapore `ap-southeast-1`)
3. Copy the **Connection String** (it looks like):
   ```text
   postgresql://neondb_owner:xxxxxxxx@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Save this URL — you will paste it as `DATABASE_URL` in Render.

---

## ⚙️ Step 2: Backend Deployment (Render.com — Free)

1. Go to [render.com](https://render.com) and sign in with GitHub.
2. Click **New +** → **Web Service**. Connect your GitHub repository: `Ravindu08/vision-fusion-2.0`.
3.
4. Configure the service settings:
   - **Name:** `vision-fusion-api`
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free`
5. Add **Environment Variables** (click *Add Environment Variable*):

| Key | Value |
| :--- | :--- |
| `DATABASE_URL` | *(Paste your Neon PostgreSQL connection string from Step 1)* |
| `SECRET_KEY` | *(Any strong random secret string, e.g. 32+ chars)* |
| `ADMIN_EMAIL` | `admin@visionfusion.ieee.lk` *(or your official admin email)* |
| `ADMIN_PASSWORD` | *(Your private admin password — never commit to Git)* |
| `ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` |
| `TOTAL_POSSIBLE_XP` | `400` |
| `CERTIFICATE_THRESHOLD_PERCENT` | `70.0` |
| `BACKEND_CORS_ORIGINS` | `["*"]` *(Update this to your exact Vercel/Subdomain URL after Step 4)* |

6. Click **Deploy Web Service**.
7. Once live, verify it by opening:
   - `https://<your-render-service>.onrender.com/health` → should return `{"status":"healthy","timestamp":"ok"}`
   - `https://<your-render-service>.onrender.com/api/v1/sessions` → should list the 4 auto-seeded sessions!

*(Note: On first startup, the backend automatically creates all database tables and seeds the Admin account, 4 official events, and 40 quiz MCQs).*

---

## ⚡ Step 3: Frontend Deployment (Vercel.com — Free)

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New...** → **Project**.
3. Import the `Ravindu08/vision-fusion-2.0` repository.
4. Configure the **Project Settings**:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend` *(Click Edit and select `frontend`)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Open **Environment Variables** and add:

| Name | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api/v1` |

   > ⚠️ **Important:** Make sure there is **no trailing slash** after `/api/v1` and use `https://`.

6. Click **Deploy**.
7. Wait ~1–2 minutes. Once finished, Vercel gives you a live URL like `https://vision-fusion-2-0.vercel.app`.
8. Test student registration (`/register`) and login (`/login`) on the live Vercel URL!

---

## 🌐 Step 4: Connect Your IEEE IAS Subdomain (DNS Details)

Once Vercel is deployed:
1. Open your project in **Vercel Dashboard** → **Settings** → **Domains**.
2. Type the subdomain provided by the IAS Student Branch (for example: `visionfusion.yourdomain.org`) and click **Add**.
3. Vercel will display a **DNS Record** to add:
   - **Type:** `CNAME`
   - **Name / Host:** `visionfusion` *(or the subdomain prefix)*
   - **Value / Target:** `cname.vercel-dns.com` *(copy the exact value shown in Vercel)*
4. **Send that CNAME record to the IAS Student Branch domain admin.**
5. Once they add the CNAME record in their DNS panel:
   - Vercel automatically verifies the domain and issues a **Free SSL (HTTPS) Certificate**.
   - Go back to **Render → Environment Variables** and update `BACKEND_CORS_ORIGINS` to include your live domains:
     ```json
     ["https://visionfusion.yourdomain.org", "https://your-project.vercel.app"]
     ```

---

## 🛡️ Step 5: Keep Free Backend Awake 24/7 (Recommended)

Render's free tier puts the backend to sleep after 15 minutes of inactivity (causing a ~30–40s delay on the first student request). To prevent this during registration & event week:
1. Create a free account at [uptimerobot.com](https://uptimerobot.com).
2. Click **Add New Monitor**:
   - **Monitor Type:** `HTTP(s)`
   - **URL:** `https://<your-render-service>.onrender.com/health`
   - **Monitoring Interval:** Every `5` minutes (or `10` minutes).
3. Your backend will now stay warm and fast 24/7!

---

## ✅ Final Live Verification Checklist
- [ ] `https://<backend-url>/health` returns `{"status":"healthy"}`
- [ ] Landing page loads and shows the **4 events** (`To Be Announced`) and **4 character stages**
- [ ] New student can register at `/register` and lands on Dashboard as **The Recruit**
- [ ] Admin can log in at `/login` using the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in Render Environment Variables
