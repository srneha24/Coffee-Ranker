# Coffee Ranker repository instructions

## Mandatory Scope Boundaries

Treat these restrictions as hard stops unless the user explicitly requests otherwise in the current task:

- **No database migrations:** Never create, modify, or delete migration files, or run migration, rollback, or schema-push commands.
- **No database model edits:** Never modify database model definitions or ORM entity mappings. This includes database schema changes.
- **No backend changes without explicit request:** Do not edit backend code (including API routes, server controllers/handlers, services, server actions, database queries, or backend configuration) unless the user explicitly asks for backend changes.
- **No README edits without explicit request:** Do not modify `README` or documentation files unless the user explicitly instructs you to.
- **Handling blocked dependencies:** If a task requires a restricted file or command above, do not make the change. State what is missing or needed by listing the exact files or commands and ask how to proceed.

## Repository layout

- `backend/` is a FastAPI async application using Tortoise ORM and PostgreSQL/asyncpg.
- `frontend/` is an Expo 58 / React Native 0.88 / React 19 application using Expo Router.
- `admin/` is a Next.js 16 / React 19 / TypeScript web dashboard for administrators.
- These are separate projects; run commands from the relevant subdirectory.

## Setup and commands

### Backend

Run these from `backend/`:

- Install/sync dependencies: `uv sync`
- Start the development API with reload: `uv run fastapi dev main.py`
- API health check: `http://127.0.0.1:8000/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

Copy `backend/.env.example` to `backend/.env` and provide `JWT_SECRET`, `FRONTEND_URL`, and the PostgreSQL `DB_*` values before starting or testing database-backed code.

No backend test suite or configured lint/typecheck command is currently present.

### Frontend

Run these from `frontend/`:

- Install from the lockfile: `npm ci`
- Start Expo: `npm start` (or `npm run start`)
- Start for a platform: `npm run android`, `npm run ios`, or `npm run web`
- Lint: `npm run lint`
- Typecheck: `npx tsc --noEmit`
- Expo dependency install: `npx expo install <package>`; do not use npm/yarn/pnpm/bun add for Expo packages
- Expo dependency repair: `npx expo install --fix`
- Expo diagnostics: `npx expo-doctor`

No frontend test runner or test script is currently configured. Run lint and typecheck for focused frontend changes until test infrastructure is added.

This repository does not use native `ios/` or `android/` directories. Configure native behavior through `frontend/app.json` and Expo config plugins; do not edit generated native projects by hand.

### Admin dashboard

Run these from `admin/`:

- Install from the lockfile: `npm ci`
- Start the development server: `npm run dev`
- Lint: `npm run lint`
- Typecheck: `npx tsc --noEmit`
- Build and start production: `npm run build` and `npm run start`

Set `NEXT_PUBLIC_API_URL` in `admin/.env` to the backend API base URL. The
dashboard is a browser client and needs a backend URL reachable from the browser.
It manages users, cafes, coffees, and cafe menus. No admin test runner is
configured.

Admin code lives under `admin/src/`; use the `@/*` alias for imports from
`admin/src/*`. Before changing Next.js APIs, read the matching installed Next.js
guide in `admin/node_modules/next/dist/docs/` and follow `admin/AGENTS.md`.

## Backend architecture

- `backend/main.py` is the application composition root. It creates the FastAPI app, registers CORS and authentication middleware, registers `auth`, `admin`, `cafe`, and `user` routers, and opens/closes the Tortoise connection through the lifespan.
- `backend/models.py` contains all shared Tortoise models. The main domain relationships are users, cafes, coffees, cafe/coffee offerings, ratings, ranks, and saved items.
- `backend/conf/database.py` is the PostgreSQL/Tortoise configuration. `models.py` is registered under the `models` app and migration state is stored in `backend/migrations/`.
- Feature code is grouped by app under `backend/apps/<feature>/`:
  - `routers.py`: HTTP routes, prefixes, and permission dependencies
  - `schemas.py`: Pydantic request/response models and field validation
  - `views.py` or `views/`: database and response logic called by routers
- `backend/apps/user/rankers.py` owns rank compaction/reranking transactions. Keep ranking history and 1..N rank invariants synchronized with rank updates.
- `backend/utils/attach_data.py` assembles user-specific derived fields such as saved and average-rating data onto ORM objects before Pydantic validation.
- `backend/conf/responses.py` defines the API response envelope (`success`, `message`, `data`). `backend/conf/excpetion_handlers.py` registers custom validation, HTTP, ORM, and general exception responses.

## Authentication and authorization

- JWT access and refresh handling lives in `backend/utils/tokens.py`; expected token configuration is in `backend/conf/settings.py`.
- `AuthenticationMiddleware` sets `request.state.user`, `request.state.is_authenticated`, and `request.state.is_admin`.
- Permission classes in `backend/conf/permissions.py` distinguish `IsAuthenticated`, `IsAppUser`, and `IsAdmin`. Apply these in router dependencies rather than duplicating auth checks in views.
- Public paths are controlled by `PUBLIC_PATHS` in `backend/conf/settings.py`.

## Backend conventions

- Routers should stay thin: parse request payload/path values and delegate mutations/queries to `*_view` functions.
- Views return `CustomJSONResponse` for normal JSON responses. Use `HTTPException` for domain/API failures and `Response(status_code=204)` for delete operations that return no body.
- Pydantic response types are often generated with `pydantic_model_creator(...)`; exclude ORM relations and secrets explicitly and add derived fields in subclasses.
- Use Tortoise async queries, `select_related`, `prefetch_related`, and `in_transaction()`/`select_for_update()` where relationship loading or transactional consistency is required.
- Use `payload.model_dump(exclude_none=True, exclude_unset=True)` for partial updates and `update_from_dict(...)` followed by `save()` for existing ORM records.
- Preserve capitalization and normalization conventions in Pydantic `field_validator`s for names, branches, tags, and preferences.
- PostgreSQL arrays and JSON fields are used in models. Preserve this model type information when writing migrations and payload schemas.
- The migrations directory is numbered and sequential; model changes require a generated migration rather than relying on ad hoc runtime schema changes.

## Frontend architecture and conventions

- Expo Router owns navigation; route screens belong in `frontend/src/app/`, where `_layout.tsx` defines navigators and route files such as `index.tsx` and `explore.tsx` are screens.
- `_layout.tsx` wraps the app with the color theme and tab shell; `app-tabs.tsx` and `app-tabs.web.tsx` provide platform-specific tab rendering.
- Reusable UI, hooks, and constants belong outside `src/app/` under `src/components/`, `src/hooks/`, and `src/constants/`.
- Use the `@/*` alias for imports from `frontend/src/*` and `@/assets/*` for assets, as configured in `tsconfig.json`.
- Shared theme values and safe-area dimensions come from `src/constants/theme.ts`; themed primitives live in `src/components/themed-text.tsx` and `src/components/themed-view.tsx`.
- Use cross-platform React Native APIs and guarded `.web.tsx`/`.native?` implementations for platform differences. The repository currently uses platform-specific tab and animated-icon components for web/native behavior.
- Expo SDK APIs must match the installed SDK major. Before changing Expo, EAS, or React Native APIs, read the v58 Expo documentation referenced by `frontend/AGENTS.md`.

## JavaScript & TypeScript Formatting and Structure

Prioritize readability, scannability, and small modular units over clever one-liners or monolithic files.

### Line Length and Wrapping

- Keep lines at or under **100 characters** (prefer **80 characters**).
- Break long function calls, chains, object literals, union types, and conditional expressions across multiple lines with clear indentation.
- Put each item on its own line when a function signature, argument list, array, or object has more than **3 items** or exceeds the line limit.
- Avoid deeply nested conditionals or callbacks; use early returns and guard clauses to keep indentation shallow (ideally **no more than 3 levels**).

### Function and File Size

- Keep individual functions focused on a single responsibility and ideally **under 40–50 lines**. Extract cohesive sub-steps into well-named helper functions.
- Aim to keep source files **under 250–300 lines** (hard ceiling around **400 lines**, excluding tests or generated types).
- When a file grows large or mixes distinct concerns (such as UI rendering, data fetching, validation, state management, and types), split it into smaller, cohesive modules with clear exports and file names.

### Readability Practices

- Favor explicit intermediate variables with descriptive names over long chained expressions or nested ternaries.
- Separate distinct logical blocks inside a function with a single blank line.
- Keep comments focused on *why* non-obvious decisions or invariants exist rather than narrating obvious code.

## Naming and Readability (All Languages)

Use clear, descriptive, domain-accurate identifiers across all programming languages.

### Variable and Parameter Names

- Name variables and parameters after **what the value represents or does**, not its type, raw structure, or a vague guess (avoid `data`, `info`, `item`, `temp`, `val`, `result`, `obj`, `arr`, `handleStuff`, or single letters outside short loop indices).
- Use consistent terminology across the codebase for the same concept (do not mix `userId`, `account_id`, and `uid` for the same thing unless matching an external API contract).
- Name booleans as clear predicates or states (`isLoading`, `hasPermission`, `canRetry`, `is_valid`) rather than ambiguous nouns (`flag`, `status`, `check`).
- Match the language's idiomatic casing convention (`camelCase` in JS/TS/Java, `snake_case` in Python/Rust/Ruby, `PascalCase` for types/classes where idiomatic).

### Avoid Abbreviations and Unclear Shortcuts

- Spell out words in full unless an abbreviation is universally understood in the domain (for example, prefer `userRepository` over `usrRepo`, `configuration` over `cfg`, `previousIndex` over `prevIdx`).
- Avoid clever or compressed names that require mental decoding; prefer slightly longer, unmistakable names over terse ones.
- Keep scope proportional to name length: short local names can be concise in a tiny 5-line block, while module-level, exported, or shared state names should be explicit and self-documenting.

## Agent Instruction File Synchronization

Keep all coding agent instruction files in this repository identical in rules and intent:

- `AGENTS.md`
- `CLAUDE.md`
- `.github/copilot-instructions.md`

### Sync Rules

- **Update together:** Whenever you add, edit, or remove a rule in any of these files (when explicitly instructed to modify agent instructions), apply the exact same change to all of them in the same task.
- **Single source of truth:** Do not let rules diverge across files unless a section is explicitly labeled as tool-specific (for example, tool invocation syntax unique to one agent).
- **Verify consistency before finishing:** After editing any agent instruction file, read all three files to confirm their shared rules, constraints, and thresholds match.
- **Respect scope boundaries:** Do not edit any of these instruction files unless the user explicitly asks to update agent instructions.
