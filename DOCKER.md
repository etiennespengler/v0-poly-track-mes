# Docker Deployment Guide

This guide explains how to build and deploy PolyTrack using Docker.

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+ (optional)
- `.env.local` file with environment variables

## Quick Start with Docker Compose

1. **Create environment file** (`.env.local`):

\`\`\`bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
MQTT_BROKER_URL=mqtt://localhost:1883
NEXT_PUBLIC_THINGSBOARD_API_URL=http://localhost:8080
THINGSBOARD_USERNAME=tenant@thingsboard.org
THINGSBOARD_PASSWORD=tenant
\`\`\`

2. **Build and run**:

\`\`\`bash
docker-compose up --build
\`\`\`

3. **Access the application**:

Open [http://localhost:3000](http://localhost:3000)

## Manual Docker Build

### Build Image

\`\`\`bash
docker build -t polytrack:latest .
\`\`\`

### Run Container

\`\`\`bash
docker run -d \
  --name polytrack \
  -p 3000:3000 \
  --env-file .env.local \
  polytrack:latest
\`\`\`

### With Individual Environment Variables

\`\`\`bash
docker run -d \
  --name polytrack \
  -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key \
  -e MQTT_BROKER_URL=mqtt://localhost:1883 \
  polytrack:latest
\`\`\`

## Docker Architecture

### Multi-Stage Build

The Dockerfile uses a 4-stage build process:

1. **base**: Node.js 18 Alpine base image
2. **deps**: Installs npm dependencies
3. **builder**: Builds the Next.js application
4. **runner**: Production runtime with minimal footprint

### Standalone Output

The application uses Next.js standalone output mode, which:
- Reduces image size by ~80%
- Includes only necessary dependencies
- Optimizes startup time
- Creates a self-contained server

### Image Size

- **Base image**: ~50 MB
- **Final image**: ~150 MB (vs ~800 MB without standalone)

## Docker Compose

### Basic Configuration

\`\`\`yaml
version: "3.8"
services:
  web:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env.local
    environment:
      - PORT=3000
\`\`\`

### With MQTT Broker

\`\`\`yaml
version: "3.8"
services:
  web:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env.local
    depends_on:
      - mqtt
    
  mqtt:
    image: eclipse-mosquitto:2
    ports:
      - "1883:1883"
      - "9001:9001"
    volumes:
      - ./mosquitto.conf:/mosquitto/config/mosquitto.conf
\`\`\`

### With Full Stack

\`\`\`yaml
version: "3.8"
services:
  web:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env.local
    depends_on:
      - mqtt
      - postgres
    
  mqtt:
    image: eclipse-mosquitto:2
    ports:
      - "1883:1883"
    
  postgres:
    image: supabase/postgres:15
    ports:
      - "5432:5432"
    environment:
      POSTGRES_PASSWORD: your-password
    volumes:
      - postgres-data:/var/lib/postgresql/data

volumes:
  postgres-data:
\`\`\`

## Environment Variables

### Required

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anonymous key

### Optional

- `MQTT_BROKER_URL`: MQTT broker connection (default: mqtt://localhost:1883)
- `NEXT_PUBLIC_THINGSBOARD_API_URL`: ThingsBoard API URL
- `THINGSBOARD_USERNAME`: ThingsBoard login username
- `THINGSBOARD_PASSWORD`: ThingsBoard login password

## Container Management

### View Logs

\`\`\`bash
docker logs polytrack
docker logs -f polytrack  # Follow logs
\`\`\`

### Stop Container

\`\`\`bash
docker stop polytrack
\`\`\`

### Start Container

\`\`\`bash
docker start polytrack
\`\`\`

### Remove Container

\`\`\`bash
docker rm polytrack
\`\`\`

### Remove Image

\`\`\`bash
docker rmi polytrack:latest
\`\`\`

## Troubleshooting

### Build Fails

**Issue**: Dependencies fail to install

\`\`\`bash
# Clear Docker cache
docker builder prune
docker build --no-cache -t polytrack .
\`\`\`

### Container Exits Immediately

**Issue**: Missing environment variables

\`\`\`bash
# Check logs
docker logs polytrack

# Verify environment variables
docker exec polytrack env
\`\`\`

### Cannot Connect to MQTT

**Issue**: MQTT broker unreachable

\`\`\`bash
# Use host network mode (Linux only)
docker run --network host polytrack

# Or connect to host machine
-e MQTT_BROKER_URL=mqtt://host.docker.internal:1883
\`\`\`

### Database Connection Failed

**Issue**: Cannot reach Supabase

- Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
- Check network connectivity from container
- Ensure Supabase credentials are valid

## Production Deployment

### Docker Registry

1. **Tag image**:

\`\`\`bash
docker tag polytrack:latest registry.example.com/polytrack:latest
\`\`\`

2. **Push to registry**:

\`\`\`bash
docker push registry.example.com/polytrack:latest
\`\`\`

### Health Checks

Add health check to Dockerfile:

\`\`\`dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"
\`\`\`

### Resource Limits

\`\`\`bash
docker run -d \
  --name polytrack \
  -p 3000:3000 \
  --memory="512m" \
  --cpus="0.5" \
  --env-file .env.local \
  polytrack:latest
\`\`\`

## Performance Optimization

### Build Cache

Use BuildKit for faster builds:

\`\`\`bash
DOCKER_BUILDKIT=1 docker build -t polytrack .
\`\`\`

### Layer Caching

Dependencies are cached in a separate layer. Rebuilds are fast if `package.json` hasn't changed.

### Startup Time

Average startup: 2-3 seconds with standalone output.

## Security

### Non-Root User

The container runs as user `nextjs` (UID 1001), not root.

### Secrets Management

Never commit `.env.local` to version control. Use:
- Docker secrets (Swarm)
- Kubernetes secrets
- Cloud provider secret managers

## Support

For Docker-related issues:
- Check container logs: `docker logs polytrack`
- Verify environment variables are set
- Test with `docker-compose up` first
- Ensure port 3000 is not in use

## Next Steps

- Set up continuous deployment with GitHub Actions
- Configure load balancing for multiple instances
- Set up monitoring and logging
- Implement backup strategies for persistent data
