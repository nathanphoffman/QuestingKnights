# Questing Knights

ASP.NET Core (.NET 10) + EF Core + PostgreSQL backend, React + TypeScript (Vite) frontend, one Docker image.

## Run locally
- Everything in Docker: `docker compose up --build` then open http://localhost:8080
- Dev mode (hot reload): `docker compose up -d db`, then
  `dotnet run --project src/QuestingKnights.Api --urls http://localhost:5000` (set `ConnectionStrings__Default` to port 5433), and `cd web && npm run dev` (http://localhost:5173)
- Tests: `dotnet test` and `cd web && npm test`
- API docs: http://localhost:8080/swagger

## Deploy to Railway
1. New project -> Deploy from GitHub repo (it picks up `Dockerfile` / `railway.json`).
2. Add a PostgreSQL database to the project.
3. On the app service add variable `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`.
4. Generate a public domain. Tables are created automatically on startup.

## Adding a new card art
Add the illustration as a component in `web/src/components/MonsterCard/art/`, register it in `art/index.tsx`, and add the card to `DbSeeder.cs` with a matching `ArtKey`.
