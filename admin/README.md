# Coffee Ranker Admin

The admin app is a web dashboard for managing Coffee Ranker users, cafes,
coffees, and cafe menus. It is built with Next.js, React, and TypeScript.

## Requirements

- Node.js and npm
- The Coffee Ranker backend running at an address reachable by the browser
- An administrator account for signing in

See the [backend README](../backend/README.md) for API setup.

## Setup

From this directory, install the locked dependencies:

```bash
npm ci
```

Copy `.env.example` to `.env` and set `NEXT_PUBLIC_API_URL` to the backend API
base URL. The default is `http://127.0.0.1:8000`:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Use an address the browser can reach. For example, when opening the dashboard
from another device, use the development computer's LAN address instead of
`127.0.0.1`.

## Run locally

Start the Next.js development server:

```bash
npm run dev
```

Open `http://localhost:3000` and sign in with an administrator account.

## Dashboard features

- View and manage users, cafes, and coffees.
- Copy table IDs and review created and updated dates.
- Edit eligible user accounts and catalog entries.
- Manage cafe menus, including cafe-specific names, descriptions, and prices.
- Add one menu coffee or add several with separate details for each coffee.
- Switch between light, dark, and system themes.
- View the backend environment in the header and run a health check from
  Overview.

The environment label is loaded from `GET /admin/env`. The Overview health
check calls `GET /health`.

## Checks

Run the configured lint command and TypeScript check:

```bash
npm run lint
npx tsc --noEmit
```

There is no test runner configured in this project.

## Production build

Build and start the production server:

```bash
npm run build
npm run start
```

The production server uses port `3000` by default. Set `PORT` if it should use
a different port.
