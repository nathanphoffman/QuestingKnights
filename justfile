set shell := ["bash", "-euc"]

# Dev mode: Postgres in Docker + API + React (hot reload). Restart the API yourself after C# changes. Open http://localhost:5180
dev:
    @if ss -ltn | grep -qE ':(5000|5180) '; then echo "Port 5000 or 5180 is already in use (an old 'just dev' still running?). Run: just stop"; exit 1; fi
    docker compose up -d --wait db
    [ -d web/node_modules ] || (cd web && npm install)
    cd web && npx concurrently --kill-others --names api,web --prefix-colors yellow,cyan \
      "ASPNETCORE_ENVIRONMENT=Development dotnet run --project ../src/QuestingKnights.Api --no-launch-profile --urls http://localhost:5000" \
      "npm run dev -- --port 5180 --strictPort"

# Kill any leftover dev servers from this project
stop:
    -pkill -9 -f "[Q]uestingKnights.Api --urls"
    -pkill -9 -f "[d]otnet.*run --project src/QuestingKnights.Api"
    -pkill -9 -f "[v]ite.*--port 5180"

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
