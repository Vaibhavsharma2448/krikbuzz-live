# Krikbuzz Live

A mobile-first, always-live cricket match centre. Local demo stack: React + Vite, Express, SQLite, JWT and native WebSockets (`ws`). The API and websocket contract are implemented in `server/src/index.js`.

## Requirements
- Node.js 20+
- npm

## Run locally
Open two terminals:

```bash
cd server
cp ../.env.example .env
npm install
npm run dev
```

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open the Vite URL printed by the client (normally http://localhost:5173). The API runs on http://localhost:4000 and the live socket on `ws://localhost:4000/ws?matchId=demo&since=0`.

## Demo admin
- Email: `admin@krikbuzz.local`
- Password: `ChangeMe123!`

Change these values and `JWT_SECRET` before exposing the app to the internet. The demo admin is created on first database initialization. Admin-only manual delivery endpoint: `POST /api/matches/demo/simulate` with a Bearer token.

## Tests
Run `npm test` from `server/` after installing dependencies. The contract smoke tests cover health, signup, ball replay endpoint and WebSocket delivery.

## API contract
- `GET /api/health`
- `POST /api/auth/signup` `{email,password,name}`
- `POST /api/auth/login` `{email,password}`
- `GET /api/matches`
- `GET /api/matches/:id/balls?since=<seq>`
- `WS /ws?matchId=demo&since=<seq>` — sends replay in ascending sequence before registering for live events.
- `POST /api/matches/:id/predictions` `{innings,over,bucket}` (Bearer token)
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat` `{text}` (Bearer token)
- `POST /api/matches/:id/ask` `{question}` (Bearer token)
- `POST /api/matches/:id/simulate` (admin Bearer token)

## Engineering notes and limitations
- The simulator creates one delivery every three seconds. It intentionally uses synthetic delivery data and no real player identities.
- Sequence numbers are assigned and persisted before broadcasting. On reconnect, the server reads all rows after `since`, sends them synchronously in order, then adds the socket to the live subscriber set. Node's single event loop means a simulator tick cannot interleave between those synchronous steps.
- Ball messages are broadcast immediately. AI commentary runs asynchronously and arrives as a separate `commentary` event, so a slow model cannot hold up the score. Set `GROQ_API_KEY` to enable Groq; otherwise local factual templates are used.
- Ask-the-match answers are computed from stored delivery rows. The demo data has no batter identity, so top-scorer questions explicitly say that the data cannot establish a name. It does not ask an LLM to invent missing statistics.
- With `GROQ_API_KEY`, chat moderation uses a model classifier and fails closed if the provider errors; without a key, a small local blocklist is used so the demo remains runnable. Ask-the-match uses deterministic answers for common score questions and a context-limited LLM for other questions when configured.
- Prediction lock checks current legal-ball count; uniqueness is enforced by a database constraint. Over results are scored when the sixth legal delivery is recorded.
- SQLite WAL is suitable for a single-process demo. For 50+ concurrent clients and multi-instance deployment, use Postgres for durable writes, Redis Pub/Sub (or Redis Streams) for cross-instance fan-out, sticky-free WebSocket gateways, and a durable event/outbox pipeline. Load-test and tune before 100k fans.
- This is a runnable prototype, not a production-ready 100,000-fan deployment. Add TLS, secure secret management, request validation, CSRF strategy if using cookies, account verification, audit logs, observability, automated tests and production moderation before launch.
