# Docker Integration Guide for PolyTrack with Local Supabase

This guide explains how to run PolyTrack with a local Supabase stack using Docker.

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+
- Local Supabase setup (from supabase/docker directory)

## Architecture

```
┌─────────────────┐
│  PolyTrack App  │ :3000
│   (Next.js)     │
└────────┬────────┘
         │
         │ http://kong:8000
         │
┌────────▼────────────────────────────────────┐
│         Supabase Local Stack                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │   Kong   │  │   Auth   │  │   REST   │ │
│  │  :8000   │  │  :9999   │  │  :3000   │ │
│  └──────────┘  └──────────┘  └──────────┘ │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │    DB    │  │ Storage  │  │Realtime  │ │
│  │  :5432   │  │  :5000   │  │  :4000   │ │
│  └──────────┘  └──────────┘  └──────────┘ │
└─────────────────────────────────────────────┘
```

## Network Configuration

Both PolyTrack and Supabase services must be on the **same Docker network** (`shared-network`).

## Setup Steps

### 1. Create Shared Network

```bash
docker network create shared-network
```

### 2. Start Supabase Stack

Navigate to your Supabase directory and start the stack:

```bash
cd /path/to/supabase
docker compose up -d
```

Verify it's on the shared network:
```bash
docker network inspect shared-network
```

### 3. Configure Environment Variables

Create a `.env` file in your PolyTrack directory with values from your Supabase `.env`:

```bash
# Copy from Supabase .env file
ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Optional: ThingsBoard
THINGSBOARD_DASHBOARD_ID=your-dashboard-id
```

**Important**: The `ANON_KEY` and `SERVICE_ROLE_KEY` must match your Supabase `.env` file.

### 4. Start PolyTrack

```bash
cd /path/to/polytrack
docker compose -f docker-compose.polytrack.yml up -d
```

### 5. Verify Connection

Check PolyTrack logs:
```bash
docker logs -f polytrack-app
```

You should see:
```
✅ Supabase client created successfully
✅ Supabase connection successful
```

Access the app:
```
http://localhost:3000
```

## Configuration Details

### Supabase URL Format

- ❌ **Wrong**: `http://kong:54321` or `http://localhost:54321`
- ✅ **Correct**: `http://kong:8000` (internal Docker network)

The Kong gateway in Supabase's docker-compose listens on port **8000** internally, not 54321.

### Port Mapping Explained

From Supabase's docker-compose.yml:
```yaml
kong:
  ports:
    - ${KONG_HTTP_PORT}:8000/tcp  # External:Internal
```

- **External Port** (from host): `${KONG_HTTP_PORT}` (default: 54321)
- **Internal Port** (Docker network): 8000
- PolyTrack runs **inside** Docker, so use the internal port: `8000`

### Environment Variables

| Variable | Source | Purpose |
|----------|--------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | `http://kong:8000` | Supabase API endpoint |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase `.env` → `ANON_KEY` | Public anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `.env` → `SERVICE_ROLE_KEY` | Server-side admin key |

## Troubleshooting

### Error: `ECONNREFUSED 172.x.x.x:54321`

**Problem**: Using wrong port (54321 instead of 8000)

**Solution**: Change `NEXT_PUBLIC_SUPABASE_URL` to `http://kong:8000`

### Error: `getaddrinfo ENOTFOUND kong`

**Problem**: PolyTrack not on shared network

**Solution**: 
```bash
# Stop PolyTrack
docker compose -f docker-compose.polytrack.yml down

# Verify network exists
docker network ls | grep shared-network

# Restart
docker compose -f docker-compose.polytrack.yml up -d
```

### Error: Invalid API key

**Problem**: Wrong `ANON_KEY` or `SERVICE_ROLE_KEY`

**Solution**: Copy the exact keys from your Supabase `.env` file:
```bash
# In Supabase directory
cat .env | grep -E "ANON_KEY|SERVICE_ROLE_KEY"

# Update your PolyTrack .env with these values
```

### Error: Server returned HTML instead of JSON

**Problem**: Supabase not fully started or wrong URL

**Solution**: 
```bash
# Check Supabase status
docker compose -f /path/to/supabase/docker-compose.yml ps

# All services should be "healthy"
# Wait 30-60 seconds after starting for all services to be ready

# Check Kong is accessible
docker exec polytrack-app curl http://kong:8000/health
```

### Logs Show "Using mock data"

**Problem**: Configuration validation failed

**Solution**: Check config status at `http://localhost:3000/test-connection`

## Complete Example

### Directory Structure
```
~/projects/
├── supabase/          # Supabase local stack
│   ├── docker-compose.yml
│   ├── .env
│   └── volumes/
└── polytrack/         # Your app
    ├── docker-compose.polytrack.yml
    ├── .env
    └── Dockerfile
```

### Start Everything
```bash
# 1. Create network
docker network create shared-network

# 2. Start Supabase
cd ~/projects/supabase
docker compose up -d

# 3. Wait for health checks
sleep 30

# 4. Start PolyTrack
cd ~/projects/polytrack
docker compose -f docker-compose.polytrack.yml up -d

# 5. View logs
docker logs -f polytrack-app
```

### Stop Everything
```bash
# Stop PolyTrack
cd ~/projects/polytrack
docker compose -f docker-compose.polytrack.yml down

# Stop Supabase
cd ~/projects/supabase
docker compose down
```

## Alternative: Using Host Network (Linux Only)

If you can't use shared networks, run PolyTrack with host networking:

```bash
docker run -d \
  --name polytrack-app \
  --network host \
  --env-file .env \
  -e NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 \
  polytrack:latest
```

Note: Change URL to `localhost:54321` when using host network.

## Production Deployment

For production, use the actual Supabase cloud URL:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-production-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-production-service-key
```

## Testing Connection

Visit these endpoints to verify:

- **App**: http://localhost:3000
- **Supabase Studio**: http://localhost:54321
- **Test Connection**: http://localhost:3000/test-connection
- **Admin Panel**: http://localhost:3000/admin

## MQTT Auto-Initialization

PolyTrack automatically initializes MQTT connections on server startup (not on first HTTP request).

### How It Works

1. **Server Starts**: When the Node.js process starts, Next.js runs `instrumentation.ts`
2. **Startup Script**: The instrumentation hook imports `lib/startup.ts`
3. **MQTT Initialization**: MQTT client connects and subscribes to all machines
4. **Independent Operation**: Runs 24/7 without needing browser requests

### Verify Auto-Initialization

Check container logs after startup:

```bash
docker logs polytrack-app
```

You should see:

```
[Startup] ========================================
[Startup] PolyTrack Application Starting...
[Startup] ========================================
[MQTT Auto-Init] Starting automatic MQTT client initialization...
[MQTT Auto-Init] Broker URL configured: mqtt://mqtt:1883
[MQTT Auto-Init] ✅ MQTT client initialized successfully!
[MQTT Auto-Init] ✅ Subscribed to 5 machine(s)
[Startup] Background services initialized successfully
```

### Troubleshooting Auto-Initialization

**MQTT not connecting on startup:**

1. Verify `MQTT_BROKER_URL` is set in your `.env` file
2. Check broker is accessible from container:
   ```bash
   docker exec polytrack-app ping mqtt
   ```
3. Ensure Supabase is running (MQTT init needs database access)
4. Check logs for specific error messages

**No machines subscribed:**

1. Verify machines exist in database
2. Check machine status is not "decommissioned"
3. Verify Supabase connection is working
