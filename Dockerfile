# ---- 1. Build the React app ----
FROM node:24-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ---- 2. Build the .NET API ----
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY QuestingKnights.slnx ./
COPY src/QuestingKnights.Api/QuestingKnights.Api.csproj src/QuestingKnights.Api/
COPY tests/QuestingKnights.Tests/QuestingKnights.Tests.csproj tests/QuestingKnights.Tests/
RUN dotnet restore
COPY src/ src/
RUN dotnet publish src/QuestingKnights.Api -c Release -o /out --no-restore

# ---- 3. Small runtime image: API + built React files in wwwroot ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=api /out ./
COPY --from=web /web/dist ./wwwroot
ENV ASPNETCORE_ENVIRONMENT=Production
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "QuestingKnights.Api.dll"]
