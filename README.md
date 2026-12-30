# Coffee Ranker

Coffee Ranker is a cross-platform app for discovering cafes and coffees, rating and ranking coffees, and keeping track of saved items. The repository contains an Expo app, a Next.js admin dashboard, and a FastAPI backend.

## Project guides

- [Frontend setup and run instructions](frontend/README.md)
- [Admin dashboard setup and run instructions](admin/README.md)
- [Backend setup and run instructions](backend/README.md)

Start the backend before either client, and configure each client's API URL to point to the backend address reachable from the device or browser. App users cannot create accounts in the app; an administrator must create their accounts through the admin dashboard or admin API.

## Production deployment

- The admin dashboard is hosted on Vercel.
- The FastAPI backend is hosted on Render.
- Neon provides the PostgreSQL database and object storage.

## Project communication flow

Both client apps send HTTP requests to the FastAPI backend. The mobile app uses
the regular user and cafe API routes, while the admin dashboard uses the admin
routes to manage accounts and catalog data. The backend reads and writes
PostgreSQL; cafe image uploads also use the configured S3-compatible object
storage.

```mermaid
---
config:
  theme: redux-color
  look: neo
  layout: elk
---
flowchart TD
    User[App user] --> Mobile[Expo mobile app]
    AdminUser[Administrator] --> Dashboard[Next.js admin dashboard]
    API[FastAPI backend]

    subgraph Production hosting
        Vercel[Vercel]
        Render[Render]
    end

    Mobile -->|HTTP API requests| API
    Dashboard -->|HTTP API requests| API
    Dashboard -.->|Deployed to| Vercel
    API -.->|Deployed to| Render

    API --> Auth[Authentication and permissions]
    Auth --> UserRoutes[User and cafe routes]
    Auth --> AdminRoutes[Admin routes]
    UserRoutes --> Database[(Neon PostgreSQL database)]
    AdminRoutes --> Database
    UserRoutes -->|Cafe image uploads| Storage[(Neon object storage)]

    Mobile -.->|Health check| API
    Dashboard -.->|Health check| API
```

The API base URL is configured with `EXPO_PUBLIC_API_URL` for the mobile app
and `NEXT_PUBLIC_API_URL` for the admin dashboard. Configure CORS to allow the
admin dashboard origin and, when using Expo web, the web app origin.
