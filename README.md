# FollowUpDesk

A lead and follow-up tracker for freelancers, consultants and small sales teams — that you fill in by talking to Claude.

You tell Claude about a call, an email or a new prospect. Claude does the thinking and writing, then saves a structured lead and follow-up task into FollowUpDesk over MCP. You open the dashboard to review, edit and tick things off. The records stay there, and keep working, long after the chat is over.

**There is no AI inside this app.** No OpenAI, Anthropic or other model keys and no inference calls. All language work happens in the customer's own Claude plan; FollowUpDesk only stores, validates and serves data.

| | |
|---|---|
| Live app | `https://<your-service>.onrender.com` |
| MCP endpoint | `https://<your-service>.onrender.com/mcp` |
| Health check | `https://<your-service>.onrender.com/api/health` |
| Login | None — the demo workspace is open |

## Features

- **Leads**: name, company, email, source, notes, pipeline stage (new → contacted → qualified → won / lost) and next follow-up date. Search, filter by stage, create and edit.
- **Follow-up tasks** linked to a lead, with due dates, details, edit, complete and reopen. Grouped into overdue / today / upcoming.
- **Overview** of what's due today, overdue counts and recently updated leads.
- **Live updates**: the dashboard polls every 5 seconds, so a record Claude creates appears without a refresh. Records Claude created carry a "via Claude" badge.
- **Six MCP tools**: `create_lead`, `list_leads`, `update_lead`, `create_follow_up`, `list_follow_ups`, `complete_follow_up`. No delete tools, on purpose.
- **Safe retries**: creating a lead with an email that already exists returns the existing lead instead of duplicating it. An identical open follow-up (same lead, title and due time) is also not created twice.

## Tech stack

| Layer | Choice |
|---|---|
| Server | Node.js 20, Express 5, TypeScript |
| MCP | `@modelcontextprotocol/sdk`, Streamable HTTP transport (stateless, JSON responses) |
| Database | PostgreSQL via Prisma 6 (migrations in `server/prisma/migrations`) |
| Validation | Zod 4, shared by REST and MCP through the service layer |
| Web | React 19, Vite, Tailwind CSS 4, TanStack Query, React Router |
| Hosting | Render web service (app + API + MCP on one origin) and Neon Postgres |

```
followup_desk/
├── server/            Express API, MCP server, Prisma schema & migrations
│   ├── prisma/        schema.prisma, migrations/, seed.ts
│   └── src/
│       ├── routes/        REST handlers (thin)
│       ├── mcp/           MCP server, HTTP transport, one file per tool
│       ├── services/      business rules — used by both REST and MCP
│       ├── repositories/  Prisma queries
│       └── validation/    Zod schemas
├── web/               React dashboard (built into web/dist, served by the server)
├── render.yaml        Render blueprint
└── architecture.md
```

## Running locally

Requirements: Node.js 20.11+ and a PostgreSQL database (local, Docker, or a free Neon project).

```bash
# 1. Install dependencies for both workspaces
npm install

# 2. Configure the server
cp .env.example server/.env
# edit server/.env and set DATABASE_URL

# 3. Create the tables and load sample data
npm run db:deploy        # applies migrations
npm run db:seed          # 5 fictional sample leads (skips if data exists)

# 4. Start the API (port 4000) and the web app (port 5173) in two terminals
npm run dev:server
npm run dev:web
```

Open http://localhost:5173. The Vite dev server proxies `/api` and `/mcp` to the API.

To run the production build locally instead: `npm run build && npm start`, then open http://localhost:4000.

Need a throwaway Postgres? `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=followup_desk postgres:16`

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string. For Neon, use the direct (non-pooled) URL with `sslmode=require`; Prisma migrations don't run reliably through the pooler. |
| `PUBLIC_URL` | in production | Public base URL, e.g. `https://followup-desk.onrender.com`. Used for record links in MCP responses. |
| `PORT` | no | Defaults to 4000. Render sets it automatically. |
| `MCP_ACCESS_KEY` | no | If set, MCP requests must include it as `Authorization: Bearer <key>` or `?key=<key>`. Leave empty for an open demo. |
| `CORS_ORIGIN` | no | Only needed if the web app is hosted on a different origin than the API. |
| `NODE_ENV` | no | `production` in deployment. |

### Database & migrations

- Schema: [server/prisma/schema.prisma](server/prisma/schema.prisma)
- Create a new migration after changing the schema: `npm run db:migrate -- --name <change>`
- Apply migrations (CI / production): `npm run db:deploy`
- Reset sample data: `npm run db:seed -w server -- --reset` (**deletes all leads and tasks**)

## Deploying (Render + Neon, both free)

1. **Database** — create a project at [neon.tech](https://neon.tech) and copy the *direct* connection string (turn "Connection pooling" off in the Connect dialog).
2. **Code** — push this repository to GitHub.
3. **App** — in Render choose **New → Blueprint**, pick the repo, and Render reads `render.yaml`. When prompted, set:
   - `DATABASE_URL` = the Neon connection string
   - `PUBLIC_URL` = `https://<service-name>.onrender.com` (you can fill it in after the first deploy, then redeploy)
   - `MCP_ACCESS_KEY` = leave blank for the open demo
4. The build installs dependencies, builds both workspaces, applies migrations and seeds an empty database. Check `https://<service>.onrender.com/api/health` → `{"status":"ok","database":"up"}`.

Render's free instances sleep after ~15 minutes idle and take up to a minute to wake. Open the dashboard once before a demo so Claude's first tool call doesn't wait on a cold start.

## Connecting Claude

The in-app **Connect Claude** page shows these steps with your URL filled in.

**Claude.ai / Claude Desktop**
1. Settings → Connectors → **Add custom connector**.
2. Name: `FollowUpDesk`. URL: `https://<your-service>.onrender.com/mcp`. Leave the OAuth fields empty.
3. In a chat, open the tools menu, enable FollowUpDesk, and ask away. Approve tool calls when Claude asks.

**Claude Code**
```bash
claude mcp add --transport http followup-desk https://<your-service>.onrender.com/mcp
```

If you set `MCP_ACCESS_KEY`, use `https://<your-service>.onrender.com/mcp?key=<key>` as the URL.

**Check the endpoint by hand**
```bash
curl -s -X POST https://<your-service>.onrender.com/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

### Example prompts

> Add a new lead named Aanya Sharma from BrightLabs. Her email is aanya@example.com. She came from LinkedIn and is currently qualified. I should follow up tomorrow about the product demo — add a follow-up task titled "Schedule product demo" with a short note.

> I just had a call with Rohan from Northwind. He approved the budget. Move him to won and add a task to send the contract on Monday.

> What follow-ups do I have due today or overdue? Draft a short email for each one.

> Mark the "Check in about audit scope" task for Emily as done and set her status to qualified.

## REST API

All responses are JSON. Errors look like `{"error": {"code": "validation_error", "message": "...", "fields": {"email": "..."}}}`.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | DB connectivity check (503 if the database is down) |
| GET | `/api/stats` | Lead counts by stage, open and overdue follow-ups |
| GET | `/api/leads?status=&search=&limit=&offset=` | Most recently updated first; `limit` ≤ 100 |
| POST | `/api/leads` | 201, or 409 if the email is already used |
| GET | `/api/leads/:id` | Includes the lead's follow-ups |
| PATCH | `/api/leads/:id` | Partial update |
| GET | `/api/follow-ups?leadId=&status=&dueBefore=&dueAfter=&limit=` | Open first, soonest due first |
| POST | `/api/follow-ups` | 201, or 200 with the existing task if it's a duplicate |
| PATCH | `/api/follow-ups/:id` | Edit; `{"status":"completed"}` completes, `"pending"` reopens |
| POST | `/mcp` | MCP Streamable HTTP endpoint |

Dates accept full ISO-8601 (`2026-12-01T15:00:00+05:30`) or a plain date (`2026-12-01`, stored as 12:00 UTC so it stays on the same calendar day in most timezones).

## Notes

- `npm audit` reports advisories in `deepmerge-ts` and `effect`. These are pulled in by the Prisma CLI's config loader, which only runs at build/migrate time, not in the request path. The suggested fix is a major Prisma upgrade, which is deliberately out of scope for this version.
- Rate limits: 240 requests/min per IP for `/api`, 120/min for `/mcp`.
