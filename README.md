# Cipher AI Chatbot

Personal login and email verification use `/#login` and `/#otp`. Refreshing verification returns to login because the challenge stays in memory. Both pages use the existing authentication API. Only a successful verification starts a session.

Code requests, including resends, are limited to five per client IP per minute and three per destination per minute for personal email. The API returns HTTP 429 with `Retry-After` in seconds. Configure trusted reverse proxies so the application receives the correct client IP. Users behind a shared address share that limit.

**Demo-only access is on by default.** Choose **Demo account** to join. The server generates and consumes a one-use code internally. This authorizes public demo access without verifying a personal identity. The login limit is 20 requests per client IP per minute.

**All demo conversations are public to authenticated visitors.** Everyone can see attachments, continue chats, regenerate replies, rename, archive, share and permanently delete conversations. Never submit sensitive information. Only the originating session can edit its prompts. Choose Account settings > Account > Customize avatar to change your session avatar. Other visitors see the avatar saved with each prompt. Signing out ends only your session. Demo requests consume real inference and search quotas.

### Shared demo deployment

Serve the app and API over HTTPS, set `VITE_API_BASE_URL` at build time, allow the exact frontend origin in `CORS_ALLOWED_ORIGINS` and configure trusted proxies for client IP limits. All API instances must run the same version with `DEMO_ONLY=true` and use the same MongoDB database and writable primary. Allow index creation. Use a replica set for failover. Avoid running old API instances alongside this version.

The API checks an independent, majority-written session in `DemoChallenges` on every protected request. Refreshing the same tab restores its credential. The cross-origin client sends an opaque bearer credential explicitly from tab session storage. No authentication cookie is sent. Protect the frontend against script injection and keep authorization headers out of logs. Personal mode retains its existing JWT flow.

The defaults are `DEMO_HEARTBEAT_SECONDS=20`, `DEMO_LEASE_SECONDS=120` and `DEMO_SESSION_SECONDS=1800`. A connection can resume before lease expiry. After five idle minutes the browser signs out on its next heartbeat. The server independently caps total session time. A closed tab stops renewal.

Deploy the API and frontend together. Existing exclusive sessions must sign in again. No data backfill is needed. New shared chats use a reserved non-email owner in `History`. Never reassign previous private records to that owner. Existing temporary records retain their original expiry policy. Completed public chats persist until deleted.

The first login ensures indexes on History (owner and update time), draftExpiry (unfinished first turns only), DemoChallenges.expiresAt and WorkspaceLimits.start (one day). On rollback, stop new writers first, restore both application versions and let session records expire. Leave the additive indexes and shared records intact. The old version will not display the shared chats.

To resume registration and email login, set `DEMO_ONLY=false` in `backend/.env` and restart the backend. Refresh the browser. Tokens from the other mode cannot access chats while that mode is disabled.

Cipher AI is a browser-based assistant with email sign-in, saved conversations, image questions, PDF text extraction and optional web search. The browser runs a React 19 SPA built with Vite. A Python API manages authentication, chat history and calls to external services.

[Deploy on Vercel](#deploy-on-vercel) · [API routes](#api-routes) · [Configuration](#configuration) · [Release checks](#release-checks)

## Deploy on Vercel

Import this repository twice. Keep Vercel system environment variables enabled on both projects.
Use separate databases and API credentials for production and previews.

1. Set the API project root to `backend` and choose FastAPI. Leave build and output overrides empty. Vercel loads `index.py` and installs the dependencies declared in `pyproject.toml`. No Uvicorn start command is needed.
2. In the API project's Environment Variables, set `MONGODB_URI`, `MONGODB_DATABASE` if needed, a unique `JWT_SECRET` of at least 32 bytes, `DEMO_ONLY=true`, `GROQ_API_KEY_1` and the supported `GROQ_API_MODEL` and `GROQ_VISION_MODEL` identifiers for your account. Add `TAVILY_API_KEY` for search. See `backend/.env.example` for optional fields. Never upload your local environment file.
3. Allow the deployment to connect to MongoDB. Deploy and check `GET /api/auth/mode` on the API domain. This tests the app entry point. Demo login also tests database access and index creation.
4. Set the web project root to `frontend` and choose Vite. Use `npm ci`, `npm run build` and output directory `dist`. Set `VITE_API_BASE_URL` to the deployed API HTTPS origin without `/api`, then deploy.
5. Set `CORS_ALLOWED_ORIGINS` on the API to a JSON array of exact allowed web origins, for example `["https://your-web-project.vercel.app"]`. Redeploy the API. For a public demo, the production API must be reachable from the visitor's browser. Keep application authentication enabled.
6. Verify login, streaming, attachments, history and logout on the deployment. After changing domains, update both origin settings and redeploy the affected projects.

Hosted deployments read project variables when `VERCEL=1` outside development. Local runs continue to use `backend/.env`. The web build only needs the public API origin. Never prefix secrets with `VITE_`.

The default Vercel request limit is 4.5 MB including JSON and base64 overhead. The browser sends extracted PDF text and limits images to 3 MiB each. Large chat responses use chunked JSON, while AI replies keep their existing NDJSON stream. Verify both on the deployed runtime.

## Run locally

Use Python 3.11 or newer. The backend connects to MongoDB and needs a private signing key. Configure Groq for chat and SMTP only for personal login. Use Node.js 22.12+ with npm for the frontend.

From the repository root in PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -e ".[dev]"
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

On macOS or Linux:

```sh
cd backend
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -e '.[dev]'
test -f .env || cp .env.example .env
```

Fill in [the settings below](#configuration) in `backend/.env`. Keep that file private. On Windows, use `.\.venv\Scripts\python` in place of `python` in subsequent backend commands, or activate the environment with `.\.venv\Scripts\Activate.ps1`.

After setup, start the API from `backend/`. The shortcut uses `backend/.venv` automatically and requires no backend npm install.

```sh
npm run dev
```

You can also run `python -m app.main` in the activated Python environment.

In another terminal, from the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open [the Vite development server](http://localhost:5173). For a new local setup, copy `frontend/.env.example` to `frontend/.env` if absent. The default local API is http://127.0.0.1:8000. Never serve the repository root.

For a connectivity check without sending email or starting a chat, run `curl -i http://127.0.0.1:8000/api/chat/history` (use `curl.exe` in Windows PowerShell). A 403 response means the API is reachable and requires a token. This check does not test MongoDB.

### Chat progress and branding

[ReplyPlan](frontend/src/components/chat/ReplyPlan.jsx) supplies the Kokonut UI plan with live request stages. [AIPlan](frontend/src/components/kokonutui/ai-plan.jsx) renders the steps using scoped Tailwind classes. The plan disappears after the saved reply arrives.

After editing the master leaf in `frontend/public/cipher.svg`, run `npm run brand` from the frontend with Google Chrome installed to regenerate the horizontal wordmark, favicons and app icons. Review these outputs before committing.

## Configuration

[backend/.env.example](backend/.env.example) lists the defaults. Local runs read credentials from a private backend/.env file and accept process overrides for operational settings. Hosted Vercel deployments read only project environment variables. For a new deployment, generate a signing secret locally with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Keep the result in a private secret store. Sessions signed with a previous key will require a fresh login after rotation.

| Variable in backend/.env | Required | Source or purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB Atlas Connect → Drivers or your own MongoDB URI. Encode reserved characters in credentials. |
| `MONGODB_DATABASE` | If omitted from the URI | Database name. An explicit value takes precedence over the URI path. |
| `JWT_SECRET` | Yes | Private HS256 signing key of at least 32 bytes. |
| `JWT_EXPIRATION_MS` | Optional | Session lifetime in milliseconds, default one day. |
| `SMTP_HOST` | For login | Outgoing mail host issued by your provider. |
| `SMTP_PORT` | For login | 587 for STARTTLS, 465 for implicit TLS, or your server's port. |
| `SMTP_USERNAME` | For authenticated servers | Full email address or relay login. |
| `SMTP_PASSWORD` | For authenticated servers | Private SMTP credential or provider app password. |
| `SMTP_FROM_EMAIL` | For login | Authorized sender address. |
| `SMTP_FROM_NAME` | Optional | Display name, default Cipher AI. |
| `SMTP_USE_TLS` | Default true | Upgrade using STARTTLS before sending credentials. |
| `SMTP_USE_SSL` | Default false | Establish TLS immediately upon connecting. |
| `GROQ_API_KEY_1` | For inference | Groq developer console API key. |
| `GROQ_API_KEY_2`, `GROQ_API_KEY_3`, `GROQ_API_KEY_4`, `GROQ_API_KEY_5` | Optional | Additional Groq keys tried in order after unsuccessful HTTP responses. |
| `GROQ_API_MODEL`, `GROQ_VISION_MODEL` | Optional | Text and vision identifiers available to your Groq account. Check model availability before deployment. |
| `GROQ_API_URL` | Optional | Trusted Groq chat completions endpoint. |
| `TAVILY_API_KEY` | For search | Tavily dashboard API key. Without it, chat proceeds without search results. |
| `HOST`, `PORT` | Optional | Bind address and port, default 127.0.0.1 and 8000. |
| `LOG_LEVEL` | Optional | Uppercase logging level, default INFO. |
| `CORS_ALLOWED_ORIGINS` | Optional | JSON array of permitted frontend origins, including scheme and port. |

Enable exactly one encryption mode. For example, use `smtp.gmail.com` on 587 with TLS true and SSL false, or your Zoho account's SMTP host on 465 with TLS false and SSL true. See [Google app passwords](https://support.google.com/accounts/answer/185833) and [Zoho SMTP settings](https://www.zoho.com/mail/help/zoho-smtp.html). Supply username and password together. Leave both blank only for a relay that explicitly allows anonymous encrypted submission. OAuth-only SMTP servers require a compatible relay. Delivery failures log a stage and exception class without credentials. A successful OTP request acknowledges the request even if delivery fails.

Set `VITE_API_BASE_URL=http://127.0.0.1:8000` in [frontend/.env.example](frontend/.env.example) or the local frontend environment. Supply the origin without the /api suffix. All VITE_ settings are public. On Vercel use `frontend` as the project root, `npm run build` as the build command, and `dist` as output. Set VITE_API_BASE_URL to the public HTTPS backend origin before building. Hosted Vercel builds require an HTTPS API origin. Other production builds without this value use the same origin. Allow the exact frontend URL in CORS_ALLOWED_ORIGINS. The PDF worker is emitted as a versioned asset by Vite.

## Find the code

| Path | Start here to understand |
|---|---|
| [backend/pyproject.toml](backend/pyproject.toml) | Python dependencies, development tools and check settings |
| [backend/app/main.py](backend/app/main.py) | FastAPI factory, shared client lifetime, error handlers and server entry point |
| [backend/app/core/](backend/app/core/) | Typed settings, MongoDB selection, JWT, logging, CORS and error responses |
| [backend/app/api/](backend/app/api/) | Request checks, dependencies and route handlers |
| [backend/app/schemas/](backend/app/schemas/) | HTTP request and authentication response fields |
| [backend/app/services/](backend/app/services/) | OTP flow, chat orchestration, email, search and inference |
| [backend/app/repositories/](backend/app/repositories/) | Ownership filters, queries and atomic updates |
| [backend/app/models/](backend/app/models/) | User, OTP, conversation and embedded message fields |
| [frontend/src/main.jsx](frontend/src/main.jsx), [pages](frontend/src/pages/) | React bootstrap, landing and chat screens |
| [Components](frontend/src/components/), [styles](frontend/src/styles/), [assets](frontend/assets/) | Sign-in, chat, history, Markdown, settings, responsive UI and profile photo |
| [API client](frontend/src/api/), [hooks](frontend/src/hooks/), [context](frontend/src/context/) | Requests, session persistence, conversation state and attachment lifecycle |
| [Utilities](frontend/src/utils/) | Prompt assembly, storage, image reading and lazy PDF extraction |

### Follow one message

1. The browser extracts PDF text or builds an image data URL. It sends JSON with a Bearer token.
2. The API checks the demo lease or the personal JWT. Demo and streaming requests commit a complete pair after inference. Personal nonstreaming requests save the user turn first.
3. In real-time mode, Tavily receives the message and local time. Groq receives conversation history, system context and any current image.
4. The service returns a full JSON conversation or newline-delimited JSON events. Streamed turns can store PDF text, persona instructions and attached images.

MongoDB uses `Users` and `OtpRecords` for personal accounts, `History` for conversations, `DemoChallenges` for demo challenges and independent sessions, and `WorkspaceLimits` for rate counters. The server returns an authorship flag instead of a session digest. Message timestamps use epoch milliseconds. Expiration deadlines use BSON dates.

## API routes

All requests with a body use JSON. Chat routes require `Authorization: Bearer <token>`.

| Method and path | Input | Result |
|---|---|---|
| GET /api/auth/mode | None | Public demo details or null under the demo key |
| POST /api/auth/demo/login | None | Server verifies demo access and returns visitor credential, display identity, avatar and heartbeatSeconds |
| GET /api/chat/changes | Demo bearer | Map of public conversation IDs to current versions |
| POST /api/chat/heartbeat | Bearer | Renew the current visitor lease and return avatar and heartbeatSeconds |
| PUT /api/chat/avatar/{name} | Bearer and gallery ID | Save and return the current visitor avatar |
| POST /api/auth/request-otp | email, optional name | Personal mode only. Plain text acknowledgement or 400. OTP expires after five minutes. |
| POST /api/auth/verify-otp | email, otp | token, email and name, or empty 401 |
| POST /api/auth/lookup | query | Array of name, maskedEmail and realEmail |
| POST /api/auth/logout | Demo bearer in demo mode | Release only the matching visitor lease and clear the browser session |
| GET /api/chat/models | Optional details=true | Callsigns, availability and capabilities. Only personal mode returns provider and model identifiers with details enabled. |
| GET /api/chat/history | None | Searchable conversations sorted by descending updatedAt, excluding image bytes |
| PUT /api/chat/organization/{id} | pinned and/or archived | Change sidebar organization for an owned chat |
| PUT /api/chat/feedback/{id} | index, value | Rate an assistant message with up, down or null |
| POST /api/chat/share/{id} | None | Issue a seven-day read-only text link, replacing the previous grant |
| DELETE /api/chat/share/{id} | None | Revoke the current link |
| POST /api/shared/{id} | token | Read the shared text snapshot without an account |
| GET /api/chat/history/{id} | Path ID | Owned conversation or empty 404 |
| POST /api/chat/send | See example | Updated conversation. Omit the ID to start a new thread. Demo requests require a unique requestId. |
| PUT /api/chat/rename/{id} | newTitle | Updated conversation or empty 404 |
| DELETE /api/chat/history/{id} | Path ID | Empty 200, including when no owned document matched |

The workspace sets `stream: true` on the existing send route. Each NDJSON line contains a `delta`, a terminal `error`, or the saved thread's `id`, `title`, reply `timestamp` and search metadata. Streaming requires ownership of any supplied conversation ID. The browser aborts the stream when stopped. The sender receives the live stream. Visible demo tabs poll conversation versions about every two seconds, refresh changed history and reconcile the open thread. Pending prompts appear as previews. Only completed pairs enter model context. The API serializes generation per conversation, waits up to 35 seconds for a busy turn and fences abandoned workers after 120 seconds. Duplicate request IDs within a session return 409.

For edits and regeneration, send the zero-based user message index as `branchAt` and the observed `revision` in demo mode. Stale revisions are rejected. Revising the latest public turn replaces the pair and revokes its old share link. Earlier turns branch into a new shared conversation so subsequent messages survive. Personal chats retain branching for every revision.

### Workspace controls and data

Use Ctrl/Cmd+K to search, Alt+N for a new chat and Alt+M to focus the composer. Edit in place with Ctrl/Cmd+Enter to send a revision or Escape to cancel. The workspace is dark-only. Choose a model in the composer or header. Account settings include default response detail, preferred reply language, persona, session instructions and JSON export. Browser dictation is available under + in supported secure contexts. It can use a browser vendor's speech service. Read aloud requires speech synthesis.

New streamed turns save model, persona, response detail and web preferences on the conversation. The History collection accepts optional fields on existing documents without backfill. Each message supports one image (3 MB) or extracted PDF text (15 MB input, 180,000 characters). Reopening loads stored images. Historical image bytes that were never saved cannot be recovered. Original PDF binaries are not stored. Start another conversation when the embedded history approaches the document size limit.

Sharing stores a token digest, expiry, title and message count in the owned document. The URL fragment carries the token. Anyone with the link can read the included text until expiry, replacement, revocation or deletion. Later messages, account identifiers, raw attachments and feedback are excluded. Answers can still quote private material. Review before sharing. Limits per minute are 30 sends per personal account, 12 per demo session, 60 across the demo and 10 share requests per session or personal account. Apply deployment-level abuse controls to public routes and demo-session creation.

The optional `modelId` is `auto` (Veronica routes images to the vision model), `text` (Friday uses GROQ_API_MODEL), or `vision` (Edith uses GROQ_VISION_MODEL). The model preference persists on this device. Personas change the prompt independently. Configured availability does not guarantee quota or provider uptime. Use a vision-capable model for images. Streaming accepts PNG, JPEG or WebP up to 3 MB and extracted PDF text.

The prompt bar sends an optional `effort` of `low`, `medium` (initial selection) or `high`. This guides response depth through system instructions. High activates the electric border. Provider limits and model routing stay unchanged. Use `@` for file and web tools and `/` for prompt shortcuts.

Example send body:

```json
{
  "requestId": "caa9a221-e39f-468e-b11e-c84e5e89f435",
  "conversationId": null,
  "message": "Explain why the sky is blue",
  "mode": "general",
  "localTime": "10:00",
  "timeZone": "Asia/Kolkata",
  "attachedImageBase64": null
}
```

## Release checks

From the backend directory with the development environment active, run:

```sh
python -m pip check
python -m ruff check app
python -m ruff format --check app
python -m mypy app
```

From the frontend directory, run `npm ci`, `npm run lint`, `npm audit` and `npm run build`. Use `npm run preview` to inspect the production build. Verify the API origin before sending requests.

The repository no longer includes automated regression suites. Before deploying, check both public pages, sign-in, simultaneous demo entry in separate browsers, streaming, attachments, edit and history, avatar persistence and cross-browser updates and independent logout. Use an isolated database and account for provider usage.

## Hosted API

Set the service root to `backend/`, install with `python -m pip install .` and start with `python -m app.main`. Set `HOST` to `0.0.0.0` when the platform requires an externally reachable listener. Use the assigned `PORT` and configure secrets through the hosting platform. Confirm the frontend origin is allowed and its API URL matches the deployed service.

## Operational notes

- Login acknowledgement does not guarantee delivery. Check the verified sender and delivery logs. An inference failure can appear as a stored assistant reply.
- Personal mode account lookup returns the full address for compatibility. Personal logout clears the browser session without revoking an issued JWT.
- Demo sends share a 12 per minute budget and a single in-flight generation. Supply a fresh UUID as `requestId` per submission. Replays and overlapping requests receive 409. Demo replies are capped at 4,096 output tokens.
- Rotate credentials previously stored in source. Removing the files does not erase repository history. Do not log environment values or commit populated environment files.

Developed by Cherish Kumar Satpathy.
