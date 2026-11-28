# ContentApp

**Turn a single prompt into a finished 1080×1920 vertical video—100% in your browser.**

ContentApp ([contentapp.cfd](https://contentapp.cfd)) is a browser-based 9:16 2D motion graphics studio built with Next.js 16, Remotion, Supabase, ElevenLabs, and Cloudflare R2. It combines AI script direction, word-synced studio voiceovers, procedural sound design, and client-side WebCodecs MP4 rendering so creators can ship editorial shorts without timelines, keyframes, or server rendering bills.

---

## Core Features

- **AI Director (Multi-Layout Engine):** Generates paced, multi-scene scripts mapped across 5 editorial 2D motion layouts:
  - `editorial-hero` — Kinetic headline + stat badge reveal
  - `stat-counter` — Eased animated number counter (resolution/year aware)
  - `comparison-bars` — Side-by-side animated metric bars
  - `bullet-stack` — Staggered numbered feature cards
  - `pull-quote` — Closing editorial quote & CTA stage
- **Word-Synced Voiceovers & Smart Caching:** Powered by ElevenLabs (`eleven_flash_v2_5`) with exact word-level alignment timestamps. Unchanged scenes are hash-cached so re-syncing consumes **0 credits**.
- **Server-Side Beta Quotas:** Per-user daily TTS character quotas (`3,500 chars/UTC day`) tracked and enforced in Postgres (`tts_usage`) with Row Level Security.
- **3 Caption Styles + Safe Zones:** Switch between `editorial-card`, `karaoke-bold`, and `minimal-subtitle` with a TikTok/Reels/Shorts safe-zone preview toggle.
- **Built-In Studio Audio:** Normalized local transition SFX (`whoosh`, `thud`, `tick`, `shutter`, `riser`, `chime`, `pop`, `glitch`) paired with ducked background tracks.
- **Per-Scene R2 Backgrounds:** Upload custom scene backgrounds directly to Cloudflare R2 (`media.contentapp.cfd`) with automatic Ken Burns slow zoom and an adjustable dark editorial scrim.
- **$0 Server-Cost 1080p MP4 Export:** Renders 1080×1920 30fps H.264/AAC MP4s directly in the user's browser using Remotion WebCodecs.
- **Studio Dashboard:** One-click project duplication (preserving cached voiceovers and assets), export history logging (`export_logs`), `rendered` status tracking, and an account/quota profile menu.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Server Actions, Turbopack), React, TypeScript |
| **Styling** | Tailwind CSS, Lucide Icons |
| **Video Engine** | Remotion (`@remotion/player`, `@remotion/media`, WebCodecs client renderer) |
| **Database & Auth** | Supabase (Auth SSR, PostgreSQL with RLS) |
| **Voice & Alignment** | ElevenLabs TTS (`eleven_flash_v2_5` with timestamps) |
| **Media Storage / CDN** | Cloudflare R2 (`@aws-sdk/client-s3`) via custom domain (`media.contentapp.cfd`) |
| **Hosting** | Vercel |

---

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/contentapp-web.git
cd contentapp-web
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# AI Director Provider(s)
OPENAI_API_KEY=your-openai-key
# GEMINI_API_KEY=your-gemini-key

# ElevenLabs TTS
ELEVENLABS_API_KEY=your-elevenlabs-key

# Cloudflare R2 Media Storage
R2_ACCOUNT_ID=your-cloudflare-account-id
R2_ACCESS_KEY_ID=your-r2-access-key-id
R2_SECRET_ACCESS_KEY=your-r2-secret-access-key
R2_BUCKET_NAME=your-r2-bucket-name
NEXT_PUBLIC_R2_PUBLIC_URL=https://media.contentapp.cfd
```

### 3. Database & Storage Setup

- **Supabase:** Ensure the `projects`, `tts_usage`, and `export_logs` tables are created with Row Level Security (RLS) policies scoped to `auth.uid() = user_id`.
- **Cloudflare R2 CORS:** Allow `GET` and `HEAD` requests from `http://localhost:3000` and `https://contentapp.cfd` so browser-side WebCodecs MP4 exports can read uploaded scene backgrounds without CORS errors.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a Chromium-based browser (Chrome / Edge / Arc) for full WebCodecs MP4 export support.

---

## Production Deployment (Vercel)

1. Push the repository to GitHub and import it into Vercel.
2. Add all environment variables from `.env.local` in **Vercel → Settings → Environment Variables**.
3. Attach your custom domain (`contentapp.cfd`) and point DNS records in Cloudflare.
4. Update **Supabase → Authentication → URL Configuration** with `https://contentapp.cfd` as the Site URL and `https://contentapp.cfd/**` in Redirect URLs.
5. Verify `https://contentapp.cfd` is included in your Cloudflare R2 bucket's CORS `AllowedOrigins`.

---

## Scripts

```bash
npm run dev      # Start local development server
npm run build    # Production build verification
npm run start    # Run production server locally
npm run lint     # Run ESLint
```

---

## License

Built by [Muhammadaziz](https://contentapp.cfd). All rights reserved.