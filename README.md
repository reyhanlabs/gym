# Gofitly — Your Personal Gym Coach (PWA)

A gym guide app from beginner to pro: automatic programs, weekly schedule, workout logger with rest timer,
weight suggestions (progressive overload), a smart coach, progress charts, an 80-exercise library and handy tools.
Installable on a phone (PWA), works offline, Google sign-in, and every user's data is separate.

Stack: React + TypeScript + Vite • Firebase Auth (Google) + Firestore • Vercel.

## 1. Run locally
```bash
npm install
npm run dev        # without .env.local the app runs in DEMO MODE (data stays on this device)
```

## 2. Set up Firebase (once)
1. Firebase Console → your project → **Build → Authentication → Get started → Sign-in method → Google → Enable**.
2. **Build → Firestore Database → Create database** (production mode).
3. **Project settings → Your apps → Web (</>)** → register the app → copy the config into `.env.local` (see `.env.example`).
4. **Authentication → Settings → Authorized domains** → add your Vercel domain (e.g. `gofitly.vercel.app`) and any custom domain.
5. Publish the security rules (REQUIRED before anyone else uses the app):
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use --add          # pick your project
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   (Or paste `firestore.rules` into Console → Firestore → Rules → Publish.)

## 3. Deploy to Vercel
1. Push this folder to a new GitHub repo.
2. vercel.com → **Add New Project** → import the repo (the Vite preset is detected automatically).
3. **Settings → Environment Variables**: add the same 6 `VITE_FIREBASE_*` variables as `.env.local` → Redeploy.
4. Done. Open it on your phone → browser menu → **Add to Home Screen**.

## Security — what is included
- **Data isolation**: all data lives under `users/{uid}/…`; the rules only allow the owner (`request.auth.uid == uid`). Every other path is denied.
- **Server-side validation**: the rules check allowed keys, types, numeric ranges and document sizes.
- **The Firebase web config is not a secret** (it is public in any web app). Never commit service accounts or private API keys.
- **HTTP headers** in `vercel.json`: strict CSP, HSTS, nosniff, frame-ancestors, Referrer-Policy, Permissions-Policy.
- React escapes all input (no `dangerouslySetInnerHTML`).
- Recommended extras: enable **Firebase App Check** (reCAPTCHA Enterprise) and restrict the API key in Google Cloud Console to your domain (HTTP referrers).
- If you add features that load scripts or connect to other domains, update the CSP in `vercel.json`.

## Sign-in on iPhone / custom domains
Google popups usually work; in an iOS PWA the app automatically uses redirect sign-in. If redirect sign-in fails on a custom domain,
set `VITE_FIREBASE_AUTH_DOMAIN` to your own domain and add a rewrite `/__/auth/*` → `https://<project-id>.firebaseapp.com/__/auth/*`
in `vercel.json`, then add that domain to Authorized domains and the OAuth redirect URIs.

## How the coach works
Rule-based and grounded in training science (not a generative AI model): 4-week periodization (adapt → build → push → deload),
double progression (add weight when every set reaches the top of the rep range at RPE ≤ 9), 1RM plateau detection, weekly sets per muscle,
push:pull balance, missed sessions, and body-weight trend vs. goal. Code: `src/lib/coach.ts`, `src/lib/programGen.ts`.
If you add generative AI later, do it through a server (Vercel Function) so API keys never reach the client.

## Honest limitations
- In-app reminders only fire while the app is open. For reliable reminders use Program → **Add to calendar (.ics)**. True push notifications need Cloud Functions + FCM.
- The library has 80 exercises with written instructions (no video or images). This app is educational, not medical advice.

## Structure
`src/lib` logic & data layer • `src/pages` screens • `src/components` UI • `src/data/exercises.ts` exercise library • `firestore.rules` security.
