# Coffee Ranker Backend

The backend is an async FastAPI application. It uses Tortoise ORM with
PostgreSQL and provides the API consumed by the Expo frontend.

## Requirements

- Python 3.13 or newer
- [uv](https://docs.astral.sh/uv/)
- A PostgreSQL database

## Setup

From this directory, install and sync the locked dependencies:

```bash
uv sync
```

Copy `.env.example` to `.env` and fill in the values for:

- `JWT_SECRET`: a private signing secret
- `ADMIN_PANEL_URL`: the admin panel origin allowed by CORS, such as
  `http://localhost:3000`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`: your PostgreSQL
  connection settings
- `NEON_OBJECT_STORAGE_ENDPOINT_URL`, `NEON_ACCESS_KEY_ID`,
  `NEON_SECRET_ACCESS_KEY`, `NEON_REGION`, and `NEON_BUCKET`: object storage
  settings used for image operations
- `ENVIRONMENT`: the system environment; should be *local* or *prod*

Make sure the database exists and is reachable before starting the API.

If you need to create the local database, connect to PostgreSQL with `psql`
using an account allowed to create databases:

```bash
psql -U postgres -h localhost -p 5432
```

At the `psql` prompt, create the database named by `DB_NAME` in `.env`
(`coffee_ranker_db` in `.env.example`):

```sql
CREATE DATABASE coffee_ranker_db;
```

If you use a different database name, create that name instead and set the same
value in `DB_NAME`.

Add the Trigram extension for fuzzy matching queries:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

## Database migrations

The app uses Tortoise ORM's migration commands. The migration configuration is
declared in `pyproject.toml` and `conf/database.py`; migration files are in
`migrations/`.

For a new or existing database, apply pending migrations from this directory
before starting the API:

```bash
uv run tortoise migrate
```

When a model change is requested, generate a migration and review the generated
file before applying it:

```bash
uv run tortoise makemigrations --name migration_name
uv run tortoise migrate
```

Commit new migration files with the related model change so other environments
can apply the same schema updates in order.

## Run

Start the development server with reload enabled:

```bash
uv run fastapi dev main.py
```

The API is available at `http://127.0.0.1:8000`. Check `http://127.0.0.1:8000/health` for a health response, or open `http://127.0.0.1:8000/docs` for interactive API documentation.

For the app to access the development server, use:

```bash
uv run fastapi dev main.py --host 0.0.0.0
```

## Admin and app-user APIs

The API separates administrator and app-user access. Admin endpoints use the
`/admin` prefix and require an administrator session. App-user authentication and app features use their own routes. The login endpoints are separate too: `POST /auth/admin-login` for administrators and `POST /auth/login` for app users. App users cannot create their own accounts in the app.

Create the administrators directly in PostgreSQL after applying the
migrations. From this directory, run the password hashing helper and enter the admin's chosen password when prompted:

```bash
uv run python admin_password_generator.py
```

Copy the printed hash, connect to the database with `psql`, and insert the
admin row. Replace the example name, username, and hash with your values:

```sql
INSERT INTO users (name, username, password, has_updated_password, is_admin, coffee_preferences, flavour_note_preferences, created_at, updated_at)
VALUES ('Admin Name', 'admin_username', '<paste-hash-here>', FALSE, TRUE, '{}', '{}', NOW(), NOW());
```

The helper hashes the password you enter; it does not generate a password. Keep the original password available for signing in at `POST /auth/admin-login`.

Administrators create app-user accounts through `POST /admin/users`. The
request includes the user's name, username, and password; the API hashes the
password when it creates the account.
