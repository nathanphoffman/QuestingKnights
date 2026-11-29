set shell := ["bash", "-euc"]

# Dev mode: Postgres in Docker + API (hot reload) + React (hot reload). Open http://localhost:5180
dev:
    docker compose up -d --wait db
    [ -d web/node_modules ] || (cd web && npm install)
    trap 'kill 0' EXIT; \
    DOTNET_USE_POLLING_FILE_WATCHER=1 ASPNETCORE_ENVIRONMENT=Development dotnet watch run --project src/QuestingKnights.Api --no-launch-profile --urls http://localhost:5000 & \
    (cd web && npm run dev -- --port 5180 --strictPort) & \
    wait

# Everything in Docker, like production: http://localhost:8080
up:
    docker compose up --build

# Run all tests
test:
    dotnet test
    cd web && npm test

# Stop the database and containers
down:
    docker compose down
