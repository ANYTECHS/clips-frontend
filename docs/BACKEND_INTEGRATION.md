# Backend integration

How the frontend talks to the ClipCash backend: the endpoints it calls, the
response shapes it relies on, the real-time progress streams, error handling,
and known backend-side issues.

> **Backend base URL:** `https://clipcash-api.onrender.com`
> **Swagger docs:** `https://clipcash-api.onrender.com/api/docs`

Every browser request goes through the Next.js proxy at
`app/api/proxy/[...path]/route.ts` (`NEXT_PUBLIC_API_URL=/api/proxy`), so the
real backend URL (`API_URL`) stays server-side. See [README.md](../README.md)
for environment variables and [API.md](API.md) for the conventions of the
frontend's own `/api/*` routes.

---

## Authentication

The backend sets HTTP-only cookies on login/signup (`access_token`, short-lived
JWT, and `refresh_token`). JavaScript never reads them; the browser sends them
with every proxied request. `lib/apiClient.ts` calls `POST /auths/refresh` on a
`401` and retries, skipping the wallet-auth endpoints to avoid false 401s.

| Action | Endpoint | Notes |
|--------|----------|-------|
| Sign up | `POST /auths/signup` | `{ fullName, email, password }` → `201`, cookies set |
| Log in | `POST /auths/login` | `{ email, password }` |
| Log out | `POST /auths/logout` | |
| Refresh session | `POST /auths/refresh` | Called automatically on `401` |
| Google OAuth | `GET /auths/google` | Via `/api/proxy/auths/google`; backend redirects back with cookies set |
| Wallet challenge | `POST /auths/wallet/challenge` | Returns a challenge to sign |
| Wallet sign in / up | `POST /auths/wallet/signin`, `POST /auths/wallet/signup` | Signature accepted as hex or base64 |
| Current user | `GET /users/me` | Hydrates `AuthProvider` on load |
| Update profile | `PATCH /users/me` | Used by onboarding |
| Change password | `PATCH /users/me/password` | |
| Delete account | `DELETE /users/me` | |
| Link / unlink wallet | `PATCH /users/me/wallet`, `DELETE /users/me/wallet` | Backend must validate with `StrKey.isValidEd25519PublicKey` |

```
Signup → POST /auths/signup → GET /users/me → /onboarding → /dashboard
Login  → POST /auths/login  → GET /users/me → /dashboard
Google → /api/proxy/auths/google → backend OAuth → /dashboard → GET /users/me
```

---

## Videos and clip generation

| Action | Endpoint | Notes |
|--------|----------|-------|
| Submit a URL | `POST /videos/from-url` | `{ url, title?, description?, targetPlatforms, style }`; `style` is `viral` \| `comedy` \| `funny` \| `normal` |
| Upload a file | `POST /videos` | `multipart/form-data`. Do **not** send a JSON `Content-Type` — pass `headers: { "Content-Type": undefined }` so the browser sets the multipart boundary, otherwise the backend returns `400` |
| List videos | `GET /videos?page=1&limit=20` | Returns `{ data, total, page, limit }` (read `.data`, not `.items`) |
| Get one video | `GET /videos/:id` | Includes status and clips |
| Clips for a video | `GET /videos/:id/clips` | Returns an array |
| Delete a video | `DELETE /videos/:id` | |

`CreateClipsForm` validates URLs client-side and only accepts YouTube
(`youtube.com/watch`, `youtu.be/`), TikTok (`tiktok.com/`) and Vimeo
(`vimeo.com/`) links; the backend crashes with `500` on anything else.
Uploads are limited to MP4, MOV and WEBM up to 2 GB, with a 10-minute timeout.

### Real-time progress (SSE)

| Stream | Endpoint |
|--------|----------|
| Upload progress | `GET /events/upload-progress/:userId/:videoId` |
| AI processing progress | `GET /events/processing-progress/:videoId` |

Events are JSON, for example
`{ "progress": 45, "status": "uploading", "message": "Uploading to Cloudinary..." }`.
The final processing event has `status: "done"` (treat `"completed"` the same)
and a `clips` array.

- The stream is opened through the proxy with `withCredentials: true` so the
  auth cookie is sent; connecting to the backend directly fails with `401`.
- The proxy detects `text/event-stream` responses, sets
  `cache-control: no-cache` and `x-accel-buffering: no`, and streams instead of
  buffering. `maxDuration = 300` allows 5-minute connections.
- `app/dashboard/processing/page.tsx` falls back to polling every 4 s if SSE is
  silent for 8 s, and gives up after 10 minutes.

```
URL  → POST /videos/from-url ─┐
File → POST /videos ──────────┴→ { id } → /dashboard/processing?videoId=<id>
  → SSE /events/processing-progress/<id> → status "done"
  → /projects?videoId=<id> → GET /videos/<id>/clips → ClipGrid
```

---

## Clips

| Action | Endpoint | Notes |
|--------|----------|-------|
| List clips | `GET /clips?page=1&limit=20` | Returns `{ data, total, page, limit }` |
| Get / create | `GET /clips/:id`, `POST /clips` | |
| Update | `PATCH /clips/:id` | Retrim, audio overlay — no UI yet |
| Delete | `DELETE /clips/:id` | |
| Public feed | `GET /clips/feed` | Used by `/ai-projects` |
| Tip-gated download | `GET /clips/:id/download` | `402` with the creator's wallet when a tip is required |
| Proof of creation | `GET /clips/:id/proof` | Not yet displayed |

The clip score field is `viralScore`; read `clip.viralScore ?? clip.score ?? 0`.

---

## Social platforms

| Action | Endpoint | Notes |
|--------|----------|-------|
| Connected platforms | `GET /platforms` | `{ success, connected, platforms: ["TIKTOK", ...], accountCount }` |
| Start OAuth | `GET /platforms/connect/:platform` | Returns the OAuth URL. Platforms: `tiktok`, `instagram`, `youtube`, `facebook`, `linkedin`, `linkedin_pages`, `pinterest`, `x` |
| OAuth callback | `GET /platforms/callback/:platform` | Handled by `app/platforms/callback/page.tsx` |
| Disconnect | `DELETE /platforms/:platform` | |
| Post a clip | `POST /platforms/post-clip` | `{ clipId, platforms }` |

---

## Stellar tipping and earnings

Wallet connection is covered in [WALLET.md](WALLET.md). The tipping endpoints:

| Action | Endpoint |
|--------|----------|
| Create tip (unsigned XDR) | `POST /stellar/tips/create` |
| Submit signed tip | `POST /stellar/tips/submit` |
| Tip status | `GET /stellar/tips/:id` (`PENDING` → `CONFIRMED` / `FAILED`) |
| Earnings | `GET /dashboard/earnings` (counts `CONFIRMED` tips only) |

---

## Error handling

| Status | Meaning | What the UI shows |
|--------|---------|-------------------|
| `400` | Validation error | The response `message` |
| `401` | Not authenticated | Refresh, then redirect to `/login` |
| `402` | Tip required | Tip prompt |
| `403` | Forbidden | "Access denied" toast |
| `404` | Not found | Empty state |
| `409` | Conflict (e.g. email exists) | Inline form error |
| `429` | Rate limited | "Too many requests, please wait" |
| `5xx` | Server error | Generic error toast |

Rate limits: `POST /videos` allows 3 uploads per minute and
`POST /videos/from-url` 5 submissions per minute.

---

## Troubleshooting backend errors

- **Cold starts.** The Render free tier sleeps after 15 minutes idle. The first
  request fails with `ECONNRESET`; the proxy returns `503` with a friendly
  message. Retry after ~30 seconds.
- **`POST /videos/from-url` returns `500` for a valid URL.** The YouTube
  downloader (yt-dlp or similar) is missing or misconfigured on the Render
  instance. Check the Render logs and environment.
- **`POST /videos` returns `500` after upload.** Check the Cloudinary
  credentials, ffmpeg availability, and the AI model API keys on Render.
- **`GET /platforms/connect/:platform` returns `500`.** Check the WoopSocial
  credentials on Render.

Outstanding frontend work that depends on these endpoints (tipping modal,
earnings page, proof of creation, post scheduling, clip editing) is tracked in
[README.md](../README.md#what-the-backend-still-needs) and the issue tracker.
