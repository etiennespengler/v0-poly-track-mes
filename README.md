# PolyTrack - Manufacturing Execution System

*Production tracking and machine monitoring for injection molding*

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/odin-tec-ug/v0-fork-of-poly-track-mes-view-v1)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/ckeoXBAUUC3)

## Overview

PolyTrack is a Manufacturing Execution System (MES) designed for injection molding operations. It provides real-time production tracking, machine monitoring, order management, and IoT integration via MQTT and ThingsBoard.

## Key Features

- **Real-time Production Tracking**: Monitor production quantities and order progress
- **MQTT Integration**: Subscribe to machine telemetry via MQTT protocol
- **ThingsBoard Support**: Seamless integration with ThingsBoard IoT platform
- **Machine Management**: Track machine status, maintenance, and performance
- **Order Management**: Plan, assign, and track production orders
- **Automatic Order Transitions**: When orders complete, machines automatically move to the next order
- **Tool Management**: Track tool usage, maintenance schedules
- **Gantt Charts**: Visual production planning and scheduling
- **Analytics Dashboard**: Production metrics, energy consumption, quality tracking

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd polytrack
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file:

```bash
# Supabase Database
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# MQTT Broker (Required for real-time data)
MQTT_BROKER_URL=mqtt://localhost:1883

# ThingsBoard (Optional)
NEXT_PUBLIC_THINGSBOARD_HOST=localhost
NEXT_PUBLIC_THINGSBOARD_PORT=8080
NEXT_PUBLIC_THINGSBOARD_ADMIN_EMAIL=tenant@thingsboard.org
NEXT_PUBLIC_THINGSBOARD_ADMIN_PASSWORD=tenant
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## MQTT Integration

PolyTrack uses MQTT for real-time communication with IoT devices and ThingsBoard.

### Automatic Startup

**MQTT initializes automatically when the server starts** - no browser requests needed. The system:

1. Connects to the MQTT broker on application startup
2. Automatically subscribes to all active machines
3. Runs continuously in the background 24/7
4. Processes messages independent of user activity

Check the logs to verify initialization:

```bash
# Development
npm run dev

# Docker
docker logs polytrack-app
```

You should see:
```
[MQTT Auto-Init] ✅ MQTT client initialized successfully!
[MQTT Auto-Init] ✅ Subscribed to 5 machine(s)
```

### Topic Structure

```
polytrack/{machineId}/{dataType}
```

**Example Topics:**
- `polytrack/machine-123/telemetry` - Production data, quantities, metrics
- `polytrack/machine-123/attributes` - Configuration updates
- `polytrack/machine-123/status` - Machine status changes

### Message Format

Publish JSON messages to telemetry topics:

```json
{
  "actual_quantity": 850,
  "temperature": 45.2,
  "pressure": 120.5,
  "status": "production"
}
```

See [MQTT_INTEGRATION.md](./MQTT_INTEGRATION.md) for complete documentation.

## ThingsBoard Configuration

1. **Create Rule Chain** to transform and publish data
2. **Configure Topic Pattern**: `polytrack/${deviceId}/telemetry`
3. **Set Device Attributes**: Store machine IDs as device attributes
4. **Test Connection**: Use MQTT CLI or API endpoints

See [THINGSBOARD_INTEGRATION.md](./THINGSBOARD_INTEGRATION.md) for detailed setup.

## Database Setup

PolyTrack uses Supabase (PostgreSQL) for data storage.

### Required Tables

- `machines` - Machine inventory and configuration
- `orders` - Production orders and tracking
- `tools` - Tool inventory and maintenance
- `machine_data` - Time-series telemetry data
- `maintenance_tasks` - Maintenance scheduling
- `alarms` - Machine alarms and warnings

### Run Migrations

SQL migration scripts are in `/scripts`:

```bash
# Run scripts in order (001, 002, 003...)
# In v0, these can be executed directly from the Scripts panel
```

## API Endpoints

### MQTT Management
- `GET /api/mqtt/init` - Initialize MQTT client
- `POST /api/mqtt/subscribe` - Subscribe to machine topics

### ThingsBoard
- `POST /api/thingsboard/telemetry` - Receive telemetry data
- `POST /api/thingsboard/attributes` - Receive attribute updates
- `POST /api/thingsboard/webhook` - Generic webhook endpoint

### Orders
- `GET /api/orders` - List all orders
- `PUT /api/orders/{id}/quantity` - Update order quantity

## Project Structure

```
polytrack/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   ├── machines/          # Machine management
│   ├── orders/            # Order tracking
│   └── ...
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   └── ...
├── lib/                   # Utilities and libraries
│   ├── mqtt-client.ts    # MQTT client implementation
│   ├── supabase.ts       # Supabase client
│   └── config.ts         # Configuration
├── scripts/              # SQL migration scripts
└── docs/                 # Documentation
```

## Development

### Run Tests

```bash
npm run test
```

### Build for Production

```bash
npm run build
npm run start
```

### Docker Deployment

#### Using Docker Compose (Recommended)

1. **Create `.env.local` file** with your environment variables:

```bash
# Supabase Database
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# MQTT Broker
MQTT_BROKER_URL=mqtt://localhost:1883

# ThingsBoard (Optional)
NEXT_PUBLIC_THINGSBOARD_API_URL=http://localhost:8080
THINGSBOARD_USERNAME=tenant@thingsboard.org
THINGSBOARD_PASSWORD=tenant
```

2. **Build and run**:

```bash
docker-compose up --build
```

The application will be available at [http://localhost:3000](http://localhost:3000).

#### Manual Docker Build

```bash
# Build the image
docker build -t polytrack .

# Run the container
docker run -p 3000:3000 --env-file .env.local polytrack
```

#### Docker Architecture

The Dockerfile uses a multi-stage build process:
- **deps**: Installs dependencies
- **builder**: Builds the Next.js application
- **runner**: Production runtime with minimal footprint

Next.js standalone output is enabled for optimized Docker images.

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

Your project is live at: **[https://vercel.com/odin-tec-ug/v0-fork-of-poly-track-mes-view-v1](https://vercel.com/odin-tec-ug/v0-fork-of-poly-track-mes-view-v1)**

### Self-Hosted

Requires:
- Node.js 18+
- PostgreSQL (Supabase)
- MQTT Broker (Mosquitto recommended)
- Optional: ThingsBoard instance

## Technology Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS v4
- **Backend**: Next.js API Routes, Server Actions
- **Database**: Supabase (PostgreSQL)
- **Real-time**: MQTT.js
- **IoT Platform**: ThingsBoard (optional)
- **UI Components**: shadcn/ui, Radix UI
- **Charts**: Recharts
- **Scheduling**: react-big-calendar, dhtmlx-gantt

## Documentation

- [MQTT Integration Guide](./MQTT_INTEGRATION.md) - Complete MQTT setup and usage
- [ThingsBoard Integration](./THINGSBOARD_INTEGRATION.md) - ThingsBoard configuration
- [API Documentation](./API_DOCUMENTATION.md) - REST API reference

## Contributing

Continue building on [v0.app](https://v0.app/chat/ckeoXBAUUC3). Changes are automatically synced to this repository.

## License

MIT License - See LICENSE file for details

## Support

For issues or questions:
- Check the documentation in `/docs`
- Review application logs for `[MQTT]` messages
- Verify environment variables are set correctly
- Test MQTT connection with CLI tools

## Changelog

### v0.2.0 - MQTT Integration
- Added MQTT client for real-time communication
- Automatic subscription to machine topics
- Order auto-transition on completion
- Telemetry data storage

### v0.1.0 - Initial Release
- Basic MES functionality
- Machine and order management
- ThingsBoard webhook integration
- Production tracking
