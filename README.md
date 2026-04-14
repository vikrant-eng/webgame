# Webgame

Production-oriented browser open-world multiplayer prototype with a reusable client engine layer and a server-authoritative FastAPI backend.

## Stack

- Client: React, Vite, TypeScript, Three.js, `@react-three/fiber`, `@react-three/drei`, Zustand, Web Workers
- Server: FastAPI, WebSockets, SQLAlchemy async, PostgreSQL, Redis pub/sub
- Networking: server-authoritative simulation, client input streaming, delta snapshots, interpolation, prediction, reconnect, heartbeat

## Project Layout

```text
/game
  /client
    /src
      /engine
      /systems
      /components
      /network
      /store
      /ui
      /workers
  /server
    /app
      /core
      /network
      /services
      /models
      /schemas
```

## Quick Start

### 1. Infrastructure

```bash
cp .env.example .env
docker-compose up -d postgres redis
```

### 2. Server

```bash
cd "game/server"
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Client

```bash
cd "game/client"
npm install
cp .env.example .env
npm run dev -- --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173`.

## Database Backup

Create a backup:

```bash
./scripts/backup_db.sh
```

Create a backup with a custom file name:

```bash
./scripts/backup_db.sh ./backups/pre_migration.dump
```

Restore a backup:

```bash
./scripts/restore_db.sh ./backups/pre_migration.dump
```

These scripts read `game/server/.env`, use the configured `DATABASE_URL`, and fall back to the Dockerized PostgreSQL tools if local `pg_dump` / `pg_restore` are not installed.

## Features

- ECS-lite gameplay world model with reusable engine services
- Scene manager, asset loader with GLTF/DRACO support, physics wrapper, object pools
- Chunk streaming open world with instanced props, LOD, and render-budget conscious scene composition
- Third-person character controller, vehicles, weapons, interaction prompts, chat, minimap, health/ammo HUD
- Authoritative server simulation for movement, vehicles, NPCs, combat, interaction, and chat persistence
- Redis pub/sub adapter for horizontal scaling fan-out

## Environment

### Client `.env`

```env
VITE_SERVER_URL=http://127.0.0.1:8000
VITE_WS_URL=ws://127.0.0.1:8000/ws
VITE_PLAYER_NAME=Architect
```

### Server `.env`

```env
APP_ENV=development
APP_HOST=0.0.0.0
APP_PORT=8000
DATABASE_URL=postgresql+asyncpg://postgres:admin789@localhost:5433/webgame
REDIS_URL=redis://127.0.0.1:6379/0
CLIENT_ORIGIN=http://127.0.0.1:5173
SERVER_TICK_RATE=20
SNAPSHOT_RATE=12
HEARTBEAT_TIMEOUT_MS=10000
CHAT_RATE_LIMIT=4
MAX_MESSAGE_LENGTH=220
```

If you already run a local PostgreSQL server on `5432`, this project intentionally uses `5433` for the Dockerized database to avoid port conflicts.

## Controls

- `WASD`: move
- `Shift`: sprint
- `Space`: jump
- `Mouse`: aim camera
- `Left Mouse`: fire
- `E`: interact / enter vehicle / sit / exit
- `C`: vehicle camera toggle
- `Enter`: focus chat

## Notes

- The world uses procedural chunk streaming for environment props and server-owned interactables for gameplay-critical actors.
- The client engine already includes a lazy GLTF/DRACO loader, so swapping the placeholder primitives for authored character, vehicle, and world assets does not require reworking the runtime architecture.
- The code is intentionally modular so systems can be swapped for more advanced physics, navmesh, persistence, animation, and anti-cheat layers as the project scales.
