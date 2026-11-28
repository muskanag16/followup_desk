# FollowUpDesk — Architecture

## 1. Product overview

**FollowUpDesk** is a lightweight lead and client follow-up workspace for freelancers, consultants, and small sales teams.

The customer uses Claude to create or update business records. Claude performs all reasoning and writing; the application receives structured MCP tool calls, persists the data, and provides a web dashboard where the customer can review and edit it.

### Assignment fit
- Not a website builder or online shop.
- Claude can create real records in the deployed application through MCP.
- Users can review and edit those records in the web app.
- The app contains no AI model, AI API, or AI-provider key.
- The deployed app remains useful after the Claude conversation ends.

## 2. MVP scope

Build one polished, reliable workflow rather than many incomplete features.

### Core features
1. **Lead dashboard** — list leads, search/filter, and view status.
2. **Lead details** — name, company, email, source, notes, status, and next follow-up date.
3. **Follow-up tasks** — title, description, due date, status, and linked lead.
4. **Editable records** — users can edit and save leads/tasks in the UI.
5. **MCP integration** — Claude can create, list, and update leads and follow-up tasks.
6. **Demo data / test account** — provide a convenient way for reviewers to explore the app.

### Suggested statuses
- Lead: `new`, `contacted`, `qualified`, `won`, `lost`
- Follow-up: `pending`, `completed`

Avoid implementing email sending, AI-generated insights, complex CRM automation, or payment processing in the first version.

## 3. System architecture

```text
User
 ├── Claude Desktop / Claude.ai
 │    └── MCP connection (remote HTTP transport, as supported by deployment)
 │         └── MCP Server / API
 │              ├── Validate tool inputs
 │              ├── Enforce business rules
 │              └── Database
 │
 └── Browser
      └── Web Dashboard
           └── REST API
                └── Application Service
                     └── Database
```

### Main components

**Frontend**
- React + TypeScript
- Vite
- Tailwind CSS (or the project's existing styling system)
- Responsive dashboard and forms
- Calls the backend REST API; no database credentials in the browser

**Backend**
- Node.js + TypeScript
- Express (or another small, familiar HTTP framework)
- REST endpoints for dashboard CRUD
- MCP server exposing a small set of tools
- Shared service layer used by both REST and MCP handlers

**Database**
- PostgreSQL for production (managed provider such as Supabase/Neon is acceptable)
- Prisma ORM or equivalent
- SQLite may be used locally only if production deployment supports persistence; do not rely on ephemeral filesystem storage in production

**Deployment**
- Frontend and backend deployed to a public HTTPS URL
- Persistent managed database
- MCP endpoint reachable by the evaluator
- Configure environment variables through deployment settings

## 4. MCP tools

Expose concise, predictable tools. Use JSON schemas with required fields, descriptions, and enums. MCP handlers should call the same application services as the REST API.

### `create_lead`
Input:
- `name` (required)
- `company` (optional)
- `email` (optional)
- `source` (optional)
- `notes` (optional)
- `status` (optional enum; default `new`)
- `next_follow_up_at` (optional ISO-8601 date/time)

Returns:
- Created lead ID
- Saved lead fields
- Confirmation that the record was persisted

### `list_leads`
Input:
- `status` (optional)
- `search` (optional)
- `limit` (optional, capped server-side)

Returns:
- Matching lead records, ordered by most recently updated

### `update_lead`
Input:
- `lead_id` (required)
- Optional editable fields such as `name`, `company`, `email`, `notes`, `status`, and `next_follow_up_at`

Returns:
- Updated lead record

### `create_follow_up`
Input:
- `lead_id` (required)
- `title` (required)
- `description` (optional)
- `due_at` (required ISO-8601 date/time)

Returns:
- Created follow-up task

### `list_follow_ups`
Input:
- `lead_id` (optional)
- `status` (optional)
- `due_before` (optional ISO-8601 date/time)

Returns:
- Matching follow-up tasks

### `complete_follow_up`
Input:
- `follow_up_id` (required)

Returns:
- Updated task status and completion timestamp

MCP tool descriptions should clearly explain when each tool is appropriate. Do not expose destructive delete tools in the MVP.

## 5. REST API

Suggested endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/leads` | List/search/filter leads |
| POST | `/api/leads` | Create lead from UI |
| GET | `/api/leads/:id` | Lead details |
| PATCH | `/api/leads/:id` | Edit lead |
| GET | `/api/follow-ups` | List follow-up tasks |
| POST | `/api/follow-ups` | Create task |
| PATCH | `/api/follow-ups/:id` | Edit/complete task |

Validate all inputs on the server. Return consistent JSON errors and appropriate HTTP status codes.

## 6. Data model

### Lead
- `id`: UUID
- `name`: string, required
- `company`: string, nullable
- `email`: string, nullable
- `source`: string, nullable
- `notes`: text, nullable
- `status`: enum
- `nextFollowUpAt`: timestamp, nullable
- `createdAt`: timestamp
- `updatedAt`: timestamp

### FollowUp
- `id`: UUID
- `leadId`: UUID, foreign key to Lead
- `title`: string, required
- `description`: text, nullable
- `dueAt`: timestamp
- `status`: enum
- `completedAt`: timestamp, nullable
- `createdAt`: timestamp
- `updatedAt`: timestamp

Use database constraints and indexes for lead status, follow-up due date, and foreign keys.

### Implemented additions to the data model
- `origin` (`web` | `claude` | `seed`) on both tables, so the dashboard can mark records Claude created.
- All timestamps are `timestamptz`; string columns have length limits that match validation.
- Follow-ups cascade-delete with their lead (there is no delete path yet, but it keeps the schema consistent).

## 7. Shared application service layer

Keep business logic independent from transport.

```text
server/src/
  index.ts                 process start-up and graceful shutdown
  app.ts                   middleware, /api, /mcp, static web app
  config.ts                environment variables
  routes/
    index.ts               /api/health, /api/stats, mounts the routers below
    leads.routes.ts
    followups.routes.ts
  services/
    lead.service.ts
    followup.service.ts
    stats.service.ts
  repositories/
    lead.repository.ts
    followup.repository.ts
  mcp/
    http.ts                Streamable HTTP transport, optional access key, CORS
    server.ts              McpServer + server instructions
    present.ts             snake_case tool output with dashboard links
    respond.ts             result helpers; maps service errors to tool errors
    tools/
      create-lead.ts
      list-leads.ts
      update-lead.ts
      create-follow-up.ts
      list-follow-ups.ts
      complete-follow-up.ts
  middleware/              JSON error handler, rate limits
  validation/              Zod schemas (one source of truth for both transports)
  lib/errors.ts            AppError, NotFoundError, ConflictError, ValidationError
  db/prisma.ts
  types/domain.ts
```

Both REST routes and MCP tools call `lead.service` and `followup.service`. This avoids duplicated validation and business rules. Routes and tools only translate between their transport's shape (camelCase JSON vs. snake_case tool arguments) and the service input.

### Business rules (in the services)
- **Duplicate leads**: a lead's email is unique (case-insensitive). REST returns `409` with a field error; `create_lead` returns the existing lead with `already_existed: true`, so a retried tool call is harmless.
- **Duplicate tasks**: creating a pending follow-up with the same lead, title (case-insensitive) and due time returns the existing one.
- **Next follow-up sync**: after any task is created, edited, completed or reopened, `lead.nextFollowUpAt` is reset to that lead's earliest pending task (or null). It runs in the same transaction as the task write. Users can still set the date by hand; the next task change recalculates it.
- **Completion**: completing sets `completedAt`; reopening clears it. Completing an already-completed task is a no-op.
- **Dates**: plain dates (`YYYY-MM-DD`) are stored as 12:00 UTC so they land on the same calendar day for users between UTC−11 and UTC+11.

## 7a. MCP transport decisions

- **Streamable HTTP, stateless** (`sessionIdGenerator: undefined`, `enableJsonResponse: true`). Each `POST /mcp` builds a fresh `McpServer` and transport. No session state is held in memory, so restarts and cold starts on a free host don't break connected clients. `GET`/`DELETE /mcp` return 405, as the spec allows for servers without a standalone SSE stream.
- **Auth**: the demo workspace is open. Setting `MCP_ACCESS_KEY` enables a shared-key check (`Authorization: Bearer` or `?key=`). The query-string form exists because Claude's custom-connector dialog only accepts a URL (or full OAuth). Per-user OAuth is the next step for multi-tenant use.
- **Tool results** are a one-line human summary plus JSON with a `dashboard_url`, so Claude can link the user straight to the record. Validation errors come back as `isError` results with snake_case field names that match the tool arguments, so Claude can correct and retry.
- `/.well-known/*` returns a JSON 404 (not the SPA shell), so clients probing for OAuth metadata correctly conclude that no auth is configured.

## 7b. Frontend

React 19 + Vite + Tailwind 4, served as static files by the same Express server (one origin, no CORS). TanStack Query polls lists every 5 s while the tab is visible, which is how records Claude creates appear without a refresh. Pages: Overview, Leads (search, stage tabs, create), Lead detail (inline edit, tasks), Follow-ups (overdue / today / upcoming, completed), and Connect Claude (copyable MCP URL, setup steps, sample prompts).

## 8. Security and reliability

- Never put AI-provider keys in the project; none are required.
- Store database credentials and app secrets only in server-side environment variables.
- Validate and sanitize all incoming data.
- Add basic rate limiting to public endpoints.
- Use HTTPS in production.
- If authentication is implemented, protect both REST and MCP access; provide the evaluator with clear test credentials or a safe demo setup.
- Do not expose database credentials or internal stack traces.
- Set sensible maximum lengths and pagination limits.
- Handle duplicate or retried MCP requests safely where practical.

## 9. Deployment and evaluator flow

1. Deploy the frontend and backend.
2. Provision a persistent database and run migrations.
3. Configure the public MCP endpoint and transport supported by Claude.
4. Add a simple `/api/health` endpoint.
5. Create a demo account or seed a few clearly labelled sample records.
6. Test MCP connection from Claude using the published setup instructions.
7. Verify that a record created from Claude appears in the dashboard.
8. Edit that record in the dashboard and confirm the change persists.
9. Include the live app URL, MCP URL, and connection steps in the submission.

## 10. Demo script

In Claude, ask:

> Add a new lead named Aanya Sharma from BrightLabs. Her email is aanya@example.com. She came from LinkedIn, is currently qualified, and I should follow up tomorrow about the product demo. Add a follow-up task titled “Schedule product demo” with a short note.

Then:
1. Show Claude invoking the MCP tools.
2. Open FollowUpDesk and show the newly created lead and task.
3. Edit the lead's status or notes in the app.
4. Refresh and show that the change is persisted.

Use fictional demo data only.

## 11. Definition of done

Verified locally against PostgreSQL with real MCP JSON-RPC calls and a real browser:

- [ ] Public app URL loads. *(pending deployment)*
- [ ] MCP connection instructions work for the evaluator. *(pending deployment)*
- [x] Claude can create a lead through MCP.
- [x] Claude can create a follow-up task through MCP.
- [x] Records appear in the dashboard without manual refresh issues.
- [x] A user can edit and save a record.
- [x] Changes persist after refresh.
- [x] No AI SDK, AI API key, or AI inference is used by the app.
- [x] README contains setup, environment variables, deployment, and MCP connection instructions.
- [ ] Demo video is no longer than 5 minutes.

## 12. Hosting

| Piece | Service | Why |
|---|---|---|
| App + API + MCP | Render web service (free), `render.yaml` blueprint | One origin over HTTPS; health check on `/api/health` |
| Database | Neon Postgres (free) | Persistent managed Postgres; Render's own disk is ephemeral |

The build runs `prisma migrate deploy` and an idempotent seed. Free instances sleep when idle, so open the dashboard before a demo.
