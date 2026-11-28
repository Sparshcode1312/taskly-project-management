# Planstack — Collaborative Project Management Application

A production-quality, Trello/Linear-inspired collaborative project management platform built with React, TypeScript, Tailwind CSS, Node.js, Express, Prisma ORM, and PostgreSQL.

---

## 1. Project Overview

Planstack enables teams to organize work into workspaces, project boards, lists, and cards with persistent ordering, real-time-feeling drag-and-drop, comments, labels, activity history, email-based workspace invitations, and strict role-based access control (`OWNER`, `MEMBER`, `VIEWER`).

---

## 2. Features

- **Secure Authentication**: User registration, login, logout, and session persistence via bcrypt-hashed passwords and HTTP-only JWT cookies.
- **Dashboard**: Personalized greeting, workspace/board/starred counters, debounced board search, recently viewed boards, starred boards, and cross-workspace activity feed.
- **Workspace Management**: Create, edit, and delete workspaces; switch workspaces from header/sidebar; view members; manage invitations; and transfer workspace ownership.
- **Board Management**: Create boards with theme accents (`slate`, `sky`, `emerald`, `amber`, `rose`, `indigo`) and visibility (`WORKSPACE`, `PRIVATE`); star/unstar; edit details; delete boards; and filter cards by title, priority, label, due date, and archive state.
- **Lists & Cards**: Create, rename, reorder, and delete lists; create, edit, duplicate, archive/restore, move, and delete cards with priorities (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), statuses (`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), and due dates.
- **Drag and Drop**: Smooth card reordering within lists, cross-list movement (including empty lists), and horizontal list reordering using `@dnd-kit` with optimistic updates, rollback on failure, touch support, and keyboard accessibility.
- **Collaboration**: Card comments (create, edit own, delete own / owner moderation), board-scoped labels with safe color presets, and transactional activity logs.
- **Role-Based Access Control (RBAC)**: Centralized backend and frontend enforcement for `OWNER`, `MEMBER`, and `VIEWER`, including email invitations and atomic ownership transfer.

---

## 3. Technology Stack

### Frontend
- React 19 + TypeScript (strict mode)
- Vite 7 + Tailwind CSS v4
- Radix UI primitives (shadcn/ui-style components) + Lucide React icons
- React Router DOM v7 (lazy-loaded route chunks)
- TanStack Query v5 + Axios
- React Hook Form + Zod + Sonner
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`

### Backend
- Node.js + Express.js + TypeScript (strict mode)
- Prisma ORM v6 + PostgreSQL
- `bcryptjs`, `jsonwebtoken`, `cookie-parser`
- `helmet`, `cors`, `express-rate-limit`, `zod`, custom CSRF protection middleware

### Testing
- Vitest + Supertest (backend)
- Vitest + React Testing Library + jsdom (frontend)

---

## 4. Architecture Overview

The repository uses an npm-workspaces monorepo separating frontend (`client/`) and backend (`server/`):
- **Backend layered architecture**: `Routes -> Middleware (Auth, CSRF, Validation, Rate-limit, RBAC) -> Controllers -> Services -> Repositories -> Prisma/PostgreSQL`. Business logic and multi-record database transactions live exclusively in services/repositories.
- **Frontend architecture**: Route-split pages consuming TanStack Query hooks (`hooks/`) backed by typed Axios service modules (`services/`), centralized permission context (`permissions/`), and reusable UI primitives (`components/ui/`).

---

## 5. Folder Structure

```text
.
├── client/
│   ├── public/
│   │   └── _redirects          # SPA fallback for static hosts
│   ├── src/
│   │   ├── components/
│   │   │   ├── boards/         # BoardCard, ListColumn, TaskCard, CardDetailsModal, FilterBar, Labels, Activity
│   │   │   ├── common/         # BrandLogo, EmptyState, ErrorBoundary, GuestRoute, ProtectedRoute, PageHeader
│   │   │   ├── layout/         # AppHeader, AppSidebar, UserMenu
│   │   │   ├── ui/             # Reusable UI primitives
│   │   │   └── workspaces/     # Workspace dialogs, Members & Invitations panel, Ownership transfer
│   │   ├── contexts/           # AuthContext
│   │   ├── hooks/              # TanStack Query hooks (useAuth, useDashboard, useWorkspaces, useBoards, useLists, useCards, useComments, useLabels, useMembers)
│   │   ├── layouts/            # AppLayout, AuthLayout
│   │   ├── lib/                # Utilities, board themes, date helpers
│   │   ├── pages/              # Login, Register, Dashboard, Workspace, Board, AcceptInvitation, NotFound
│   │   ├── permissions/        # Frontend PermissionProvider & usePermissions
│   │   ├── routes/             # Lazy-loaded AppRouter
│   │   ├── schemas/            # Zod form schemas
│   │   ├── services/           # Axios client & domain API modules
│   │   ├── test/               # Vitest + React Testing Library suites
│   │   └── types/              # TypeScript interfaces
│   ├── .env.example
│   ├── package.json
│   └── vercel.json             # SPA fallback for Vercel
├── server/
│   ├── prisma/
│   │   └── schema.prisma       # Relational PostgreSQL schema
│   ├── src/
│   │   ├── config/             # Zod-validated env & Prisma singleton
│   │   ├── middleware/         # auth, csrf, error, rate-limit, validate
│   │   ├── modules/            # auth, health, dashboard, workspaces, boards, lists, cards, comments, labels, activity, members, invitations, permissions, shared
│   │   ├── routes/             # Versioned /api/v1 router
│   │   ├── types/              # Express Request augmentation
│   │   ├── utils/              # api-response, app-error, async-handler, cookie, jwt, password, slug
│   │   ├── validators/         # Zod request schemas
│   │   ├── __tests__/          # Vitest + Supertest integration suites
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
├── docker-compose.yml          # Local PostgreSQL 16 service
├── .env.example
├── .gitignore
└── package.json
```

---

## 6. Prerequisites

- Node.js 20+ (verified on Node 24)
- npm 10+
- PostgreSQL 15+ (local installation or Docker Desktop)

---

## 7. Installation Instructions

```bash
npm install
```

---

## 8. Environment Setup

Create local `.env` files from the provided placeholder templates (never commit `.env` files):

1. Copy `server/.env.example` to `server/.env` and configure:
   - `NODE_ENV=development`
   - `PORT=4000`
   - `DATABASE_URL="postgresql://postgres:your_postgres_password@localhost:5432/project_management?schema=public"`
   - `JWT_SECRET` (at least 32 cryptographically random characters)
   - `JWT_EXPIRES_IN="7d"`
   - `COOKIE_NAME="pmt_auth_token"`
   - `COOKIE_SECURE=false` (`true` in production HTTPS)
   - `COOKIE_SAME_SITE=lax` (`none` if cross-origin HTTPS in production, with `COOKIE_SECURE=true`)
   - `CLIENT_URL="http://localhost:5173"` (comma-separated allowed origins in production)
   - `GEMINI_API_KEY` (required on the backend for **AI Board Summary**; keep secret and never expose to frontend code)
   - `GEMINI_MODEL="gemini-3.8-flash"` (optional Gemini model override)
   - `AI_REQUEST_TIMEOUT_MS=25000` (optional AI request timeout in milliseconds)

2. Copy `client/.env.example` to `client/.env`:
   - `VITE_API_URL="http://localhost:4000/api/v1"`

---

## 9. PostgreSQL Setup

Start PostgreSQL via Docker (optional):

```bash
docker compose up -d
```

Or point `DATABASE_URL` in `server/.env` to your local/managed PostgreSQL instance.

---

## 10. Prisma Migration Commands

Generate Prisma Client and apply migrations in development:

```bash
npm run db:generate
npm run db:migrate
```

For production deployments (non-interactive):

```bash
npm --workspace=server run db:migrate:deploy
```

---

## 11. Frontend Start Command

```bash
npm run dev:client
```

Runs Vite dev server at `http://localhost:5173`.

---

## 12. Backend Start Command

```bash
npm run dev:server
```

Runs Express API at `http://localhost:4000` (`tsx watch src/server.ts`).

---

## 13. Testing Commands

Run TypeScript checks across both workspaces:

```bash
npm run typecheck
```

Run backend tests (`vitest` + `supertest`):

```bash
npm --workspace=server run test
```

Run frontend tests (`vitest` + React Testing Library):

```bash
npm --workspace=client run test
```

Run all workspace tests:

```bash
npm run test
```

---

## 14. Production Build Commands

```bash
npm run build
```

Builds both `@pmt/server` (`server/dist/`) and `@pmt/client` (`client/dist/`).

---

## 15. Deployment Instructions

### Backend (Render / Railway / Fly.io / Node Host)
1. Set production environment variables (`NODE_ENV=production`, `PORT`, `DATABASE_URL`, strong `JWT_SECRET`, `CLIENT_URL=https://your-frontend-domain.com`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none` if frontend and API are on different domains, or `lax` behind a same-domain reverse proxy).
2. Build command: `npm install && npm run db:generate && npm --workspace=server run build`
3. Release / pre-start migration: `npm --workspace=server run db:migrate:deploy`
4. Start command: `npm --workspace=server run start`
5. Health check path: `GET /api/v1/health`

### Frontend (Vercel / Netlify / Static CDN)
1. Set `VITE_API_URL=https://your-api-domain.com/api/v1` (or omit to use same-origin `/api/v1` behind a reverse proxy).
2. Build command: `npm --workspace=client run build`
3. Output directory: `client/dist`
4. SPA rewrites are included via [client/vercel.json](file:///c:/Users/agraw/Atomic%20Computing%20task/client/vercel.json) and [client/public/_redirects](file:///c:/Users/agraw/Atomic%20Computing%20task/client/public/_redirects).

---

## 16. API Overview (`/api/v1`)

- **Health**: `GET /health`
- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Dashboard**: `GET /dashboard`
- **Workspaces**: `POST /workspaces`, `GET /workspaces`, `GET /workspaces/:workspaceId`, `PATCH /workspaces/:workspaceId`, `DELETE /workspaces/:workspaceId`
- **Members & Ownership**: `GET /workspaces/:workspaceId/members`, `PATCH /workspaces/:workspaceId/members/:memberId/role`, `DELETE /workspaces/:workspaceId/members/:memberId`, `POST /workspaces/:workspaceId/transfer-ownership`
- **Invitations**: `POST /workspaces/:workspaceId/invitations`, `GET /workspaces/:workspaceId/invitations`, `POST /workspaces/:workspaceId/invitations/:invitationId/resend`, `DELETE /workspaces/:workspaceId/invitations/:invitationId`, `GET /invitations/preview`, `POST /invitations/accept`
- **Boards**: `POST /workspaces/:workspaceId/boards`, `GET /workspaces/:workspaceId/boards`, `GET /boards/:boardId`, `PATCH /boards/:boardId`, `PATCH /boards/:boardId/star`, `DELETE /boards/:boardId`, `GET /boards/:boardId/activity`, `GET /boards/:boardId/cards/archived`
- **Lists**: `POST /boards/:boardId/lists`, `PATCH /lists/:listId`, `PATCH /lists/:listId/reorder`, `DELETE /lists/:listId`
- **Cards**: `POST /lists/:listId/cards`, `GET /lists/:listId/cards`, `GET /cards/:cardId`, `PATCH /cards/:cardId`, `POST /cards/:cardId/duplicate`, `PATCH /cards/:cardId/archive`, `PATCH /cards/:cardId/restore`, `PATCH /cards/:cardId/move`, `PATCH /cards/:cardId/reorder`, `DELETE /cards/:cardId`
- **Comments**: `POST /cards/:cardId/comments`, `GET /cards/:cardId/comments`, `PATCH /comments/:commentId`, `DELETE /comments/:commentId`
- **Labels**: `POST /boards/:boardId/labels`, `GET /boards/:boardId/labels`, `PATCH /labels/:labelId`, `DELETE /labels/:labelId`, `POST /cards/:cardId/labels/:labelId`, `DELETE /cards/:cardId/labels/:labelId`

---

## 17. Authentication Explanation

1. Passwords are hashed with `bcryptjs` (12 salt rounds) and never returned in API queries or responses.
2. On registration or login, the backend signs a JWT (`sub`, `email`) and stores it in an `httpOnly` cookie (`SameSite=lax` by default; `secure` enforced in production).
3. Frontend never reads or writes tokens in `localStorage`; Axios sends `withCredentials: true` and `X-Requested-With: XMLHttpRequest`.
4. All mutating requests pass through CSRF origin/fetch-metadata validation, Helmet headers, explicit CORS origin checks, Zod validation, and auth rate limiting.

---

## 18. RBAC Permission Matrix

| Capability | OWNER | MEMBER | VIEWER |
|---|:---:|:---:|:---:|
| View workspace, boards, cards, comments, activity | Yes | Yes | Yes |
| Edit/delete workspace, invite/remove members, change roles, transfer ownership | Yes | No | No |
| Create or edit board settings | Yes | Yes | No |
| Delete board | Yes | No | No |
| Create, rename, reorder, delete lists | Yes | Yes | No |
| Create, edit, move, duplicate, archive/restore cards | Yes | Yes | No |
| Permanently delete cards | Yes | No | No |
| Create, edit, delete board labels | Yes | No | No |
| Assign or remove labels on cards | Yes | Yes | No |
| Add comments, edit/delete own comments | Yes | Yes | No |
| Delete any comment (moderation) | Yes | No | No |

Workspace `VIEWER` restrictions always cap board-level permissions (`VIEWER` cannot be elevated via `BoardMember`). `OWNER` retains full workspace authority across all boards.

---

## 19. Database Model Overview

- `User` — Registered accounts (`email` unique, `passwordHash`).
- `Workspace` — Team workspace owned by a `User` (`slug` unique).
- `WorkspaceMember` — Membership + role (`OWNER`, `MEMBER`, `VIEWER`) unique per `(workspaceId, userId)`.
- `WorkspaceInvitation` — Pending/accepted/revoked/expired invites storing SHA-256 `tokenHash` and `expiresAt`.
- `Board` — Project board scoped to a `Workspace` with `background`, `visibility`, `position`, and `isArchived`.
- `BoardMember`, `BoardStar`, `BoardVisit` — Per-board memberships, user favorites, and recently viewed timestamps.
- `List` — Ordered vertical columns within a `Board`.
- `Card` — Ordered task items within a `List` with `priority`, `status`, `dueDate`, and `isArchived`.
- `Label` & `CardLabel` — Board-scoped labels with composite join keys.
- `Comment` — Card discussions linked to author and card.
- `ActivityLog` — Backend-generated audit trail across workspaces, boards, and cards.

---

## Internship Evaluation Demo Checklist

1. Register a primary account and confirm session persists across refresh.
2. Create a new workspace from the dashboard.
3. Create a project board inside the workspace with a selected background theme.
4. Add four lists: `To Do`, `In Progress`, `Review`, and `Completed`.
5. Create several cards across `To Do`.
6. Open a card modal to edit its description, priority, and due date.
7. Drag cards within and between lists and reorder lists horizontally.
8. Refresh the browser and confirm list and card orderings persist from PostgreSQL.
9. Create board labels, assign them to cards, add/edit comments, and filter the board.
10. Open the board Activity panel and verify logged events with actor and timestamps.
11. Open Workspace -> Members & Invitations and invite a second registered email as `MEMBER`.
12. Invite a third registered email as `VIEWER` (in local dev, copy the generated invitation link).
13. Accept the `MEMBER` invite in another browser/incognito session and verify card creation, editing, drag-and-drop, and commenting succeed while workspace deletion/member management remain blocked.
14. Accept the `VIEWER` invite and verify read-only UI (no drag handles, no create/edit/delete controls).
15. Test direct unauthorized API calls (e.g., `VIEWER` sending `POST /cards` or `PATCH /cards/:id/move`) and confirm the backend returns `403 Forbidden`.
