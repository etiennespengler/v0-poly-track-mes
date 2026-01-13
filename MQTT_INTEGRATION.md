# MQTT Integration Guide for PolyTrack

## Overview

PolyTrack now uses MQTT (Message Queuing Telemetry Transport) for real-time communication with ThingsBoard and IoT devices. The application subscribes to machine-specific topics to receive production data, status updates, and telemetry.

## Architecture

### Communication Flow

\`\`\`
ThingsBoard Device → MQTT Broker → PolyTrack Application → Supabase Database
\`\`\`

1. **Devices/ThingsBoard** publish data to MQTT topics
2. **PolyTrack** subscribes to topics for each machine
3. **Incoming messages** are processed and stored in the database
4. **Order quantities** are automatically updated based on production data

## Topic Structure

### Topic Naming Convention

\`\`\`
polytrack/{machineId}/{dataType}
\`\`\`

**Components:**
- `polytrack`: Application namespace (fixed)
- `{machineId}`: Machine's database ID (e.g., "machine-123", "abc-def-ghi")
- `{dataType}`: Type of data being transmitted

### Supported Data Types

| Data Type | Purpose | Example Topic |
|-----------|---------|---------------|
| `telemetry` | Real-time production data (quantities, metrics) | `polytrack/machine-123/telemetry` |
| `attributes` | Configuration and static attributes | `polytrack/machine-123/attributes` |
| `status` | Machine status updates (online, offline, error) | `polytrack/machine-123/status` |

### Example Topics

For a machine with ID `550e8400-e29b-41d4-a716-446655440000`:

\`\`\`
polytrack/550e8400-e29b-41d4-a716-446655440000/telemetry
polytrack/550e8400-e29b-41d4-a716-446655440000/attributes
polytrack/550e8400-e29b-41d4-a716-446655440000/status
\`\`\`

## Message Formats

All messages must be valid JSON.

### Telemetry Message

**Topic:** `polytrack/{machineId}/telemetry`

**Payload:**
\`\`\`json
{
  "timestamp": 1734567890000,
  "JobGoodPartsCounter": 850,
  "LastCycleTime": 32.5,
  "MachineStatus": "running"
}
\`\`\`

**Required Fields:**
- `JobGoodPartsCounter`: Current production count (number) - mapped to `actual_quantity` in database

**Optional Fields:**
- `timestamp`: Unix timestamp in milliseconds
- `LastCycleTime`: Cycle time in seconds - stored in `machine_data.cycle_time`
- `MachineStatus`: Machine status (string: "running", "idle", "maintenance", "error", "offline")

**Field Mapping:**
- `JobGoodPartsCounter` → `orders.actual_quantity` (updates current order)
- `JobGoodPartsCounter` → `machine_data.production_count` (telemetry history)
- `LastCycleTime` → `machine_data.cycle_time` (telemetry history)
- `MachineStatus` → `machines.status` (machine state)

**Legacy Field Names (backwards compatible):**
- `actual_quantity` → same as `JobGoodPartsCounter`
- `cycle_time` → same as `LastCycleTime`
- `status` → same as `MachineStatus`

### Attributes Message

**Topic:** `polytrack/{machineId}/attributes`

**Payload:**
\`\`\`json
{
  "firmware_version": "1.2.3",
  "configuration": "high_performance",
  "maintenance_mode": false
}
\`\`\`

### Status Message

**Topic:** `polytrack/{machineId}/status`

**Payload:**
\`\`\`json
{
  "status": "running",
  "timestamp": 1734567890000
}
\`\`\`

**Valid Status Values:**
- `running`: Machine is operational
- `idle`: Machine is idle
- `maintenance`: Machine is in maintenance
- `error`: Machine has an error
- `offline`: Machine is offline

## ThingsBoard Configuration

### Step 1: Configure MQTT Integration in ThingsBoard

1. Go to **Integrations** in ThingsBoard
2. Click **"+"** to add new integration
3. Select **"MQTT"**
4. Configure the integration:
   - **Name:** `PolyTrack MQTT Integration`
   - **MQTT Host:** Your MQTT broker host
   - **MQTT Port:** 1883 (or 8883 for secure)
   - **Client ID:** `thingsboard-polytrack`

### Step 2: Create Rule Chain Nodes

Create a rule chain that publishes to PolyTrack topics:

1. **Transformation Node**: Transform device data to PolyTrack format
2. **MQTT Publisher Node**: Publish to appropriate topics

#### Example Transformation Script

\`\`\`javascript
// Transform ThingsBoard telemetry to PolyTrack format
var machineId = metadata.deviceId; // Or use device name/attribute
var newMsg = {
  timestamp: Date.now(),
  JobGoodPartsCounter: msg.goodPartsCounter || msg.productionCount || 0,
  LastCycleTime: msg.cycleTime || msg.lastCycleTime,
  MachineStatus: msg.machineStatus || msg.status || "running"
};

return {
  msg: newMsg,
  metadata: metadata,
  msgType: msgType
};
\`\`\`

#### MQTT Publisher Configuration

- **Topic Pattern:** `polytrack/${metadata.deviceId}/telemetry`
- **QoS:** 1
- **Retain:** false

### Step 3: Configure Device Attributes

For each device, set these attributes:

\`\`\`json
{
  "polytrackMachineId": "550e8400-e29b-41d4-a716-446655440000",
  "publishInterval": 5000
}
\`\`\`

## PolyTrack Setup

### Environment Variables

Add to your `.env.local`:

\`\`\`bash
# MQTT Broker URL
MQTT_BROKER_URL=mqtt://your-broker-host:1883

# Or for secure connection:
# MQTT_BROKER_URL=mqtts://your-broker-host:8883
\`\`\`

### Initialize MQTT Client

The MQTT client is automatically initialized when the application starts. You can also manually initialize it by calling:

\`\`\`bash
curl http://localhost:3000/api/mqtt/init
\`\`\`

### Subscribe to a New Machine

When a new machine is added to the database, subscribe to its topics:

\`\`\`bash
curl -X POST http://localhost:3000/api/mqtt/subscribe \
  -H "Content-Type: application/json" \
  -d '{"machineId": "550e8400-e29b-41d4-a716-446655440000"}'
\`\`\`

## Testing

### Test with MQTT CLI

Install mosquitto clients:
\`\`\`bash
sudo apt-get install mosquitto-clients
\`\`\`

Publish a test message:
\`\`\`bash
mosquitto_pub -h localhost -t "polytrack/machine-123/telemetry" -m '{"JobGoodPartsCounter": 750, "LastCycleTime": 32.5, "MachineStatus": "running"}'
\`\`\`

Subscribe to see messages:
\`\`\`bash
mosquitto_sub -h localhost -t "polytrack/#" -v
\`\`\`

### Test with Python

\`\`\`python
import paho.mqtt.client as mqtt
import json
import time

# Connect to broker
client = mqtt.Client()
client.connect("localhost", 1883, 60)

# Publish telemetry
machine_id = "machine-123"
topic = f"polytrack/{machine_id}/telemetry"

telemetry = {
    "timestamp": int(time.time() * 1000),
    "JobGoodPartsCounter": 850,
    "LastCycleTime": 32.5,
    "MachineStatus": "running"
}

client.publish(topic, json.dumps(telemetry), qos=1)
print(f"Published to {topic}")

client.disconnect()
\`\`\`

### Test with Node.js

\`\`\`javascript
const mqtt = require('mqtt');

// Connect to broker
const client = mqtt.connect('mqtt://localhost:1883');

client.on('connect', () => {
  const machineId = 'machine-123';
  const topic = `polytrack/${machineId}/telemetry`;
  
  const telemetry = {
    timestamp: Date.now(),
    JobGoodPartsCounter: 850,
    LastCycleTime: 32.5,
    MachineStatus: 'running'
  };
  
  client.publish(topic, JSON.stringify(telemetry), { qos: 1 }, (err) => {
    if (err) {
      console.error('Publish error:', err);
    } else {
      console.log(`Published to ${topic}`);
    }
    client.end();
  });
});
\`\`\`

## How Data Flows

### Production Quantity Update Flow

1. **Device publishes** to `polytrack/{machineId}/telemetry` with `JobGoodPartsCounter`
2. **PolyTrack receives** the message
3. **System finds** the current active order for the machine
4. **Order is updated** with the new `JobGoodPartsCounter`
5. **If order is completed** (actual >= target):
   - Machine is unassigned from completed order
   - Next order (if available) is assigned to the machine
   - Machine continues production with new order
6. **Telemetry data** is stored in `machine_data` table for analytics

### Automatic Order Transition

When an order is completed:
- ✅ Current order: `JobGoodPartsCounter` reaches `target_quantity`
- ✅ Machine is unassigned: `machine_id` set to `null` on completed order
- ✅ Next order found: First uncompleted order assigned to machine
- ✅ Production continues: Machine automatically starts next order

## Troubleshooting

### MQTT Client Not Connecting

**Check:**
1. MQTT broker is running: `systemctl status mosquitto`
2. Broker URL in `.env.local` is correct
3. Network firewall allows MQTT port (1883 or 8883)
4. Check logs: Look for `[MQTT]` prefixed messages in console

**Docker-specific issues:**
- If `MQTT_BROKER_URL=mqtt://localhost:1883`, the container can't reach the host machine
- Use `mqtt://host.docker.internal:1883` on Docker Desktop (Windows/Mac)
- Use `mqtt://172.17.0.1:1883` on Linux Docker
- Or run MQTT broker in a Docker container and use service name: `mqtt://mosquitto:1883`

**Test connection:**
\`\`\`bash
mosquitto_sub -h localhost -p 1883 -t "test" -v
\`\`\`

### No MQTT Logs Appearing

**Check:**
1. Application has started and logs show `[MQTT Auto-Init]` or `[MQTT Startup]` messages
2. `MQTT_BROKER_URL` is set in `.env.local` or environment variables
3. At least one machine exists in the database
4. Access the web app at `http://localhost:3000` to trigger initialization if using middleware-based init

**Force re-initialization:**
- Restart the application
- Or call the init endpoint: `curl http://localhost:3000/api/mqtt/init`

### Messages Not Being Received

**Check:**
1. Topic format is correct: `polytrack/{machineId}/{dataType}`
2. Machine ID exists in database
3. JSON payload is valid
4. QoS level is set to 1
5. Check PolyTrack logs for `[MQTT] Received message`

### Orders Not Updating

**Check:**
1. `JobGoodPartsCounter` field is in the telemetry message
2. Machine has an active order assigned
3. Order status is not "completed"
4. Supabase connection is working
5. Check database permissions

## Security Considerations

### Production Deployment

1. **Use TLS/SSL**: Configure broker with `mqtts://` protocol
2. **Authentication**: Enable username/password authentication
3. **ACLs**: Set up Access Control Lists for topic permissions
4. **Network**: Use VPN or private network for broker

### MQTT Broker Configuration (Mosquitto)

Example secure configuration (`/etc/mosquitto/mosquitto.conf`):

\`\`\`
# Listen on secure port
listener 8883
protocol mqtt

# Enable TLS
cafile /etc/mosquitto/certs/ca.crt
certfile /etc/mosquitto/certs/server.crt
keyfile /etc/mosquitto/certs/server.key

# Require authentication
allow_anonymous false
password_file /etc/mosquitto/passwd

# ACLs
acl_file /etc/mosquitto/acls
\`\`\`

ACLs file example (`/etc/mosquitto/acls`):

\`\`\`
# ThingsBoard can publish to any polytrack topic
user thingsboard
topic write polytrack/#

# PolyTrack app can subscribe to all topics
user polytrack
topic read polytrack/#
\`\`\`

## Monitoring

### Check Subscribed Machines

\`\`\`bash
curl http://localhost:3000/api/mqtt/init
\`\`\`

Response:
\`\`\`json
{
  "success": true,
  "message": "MQTT client initialized successfully",
  "data": {
    "subscribed_machines_count": 5,
    "subscribed_machines": [
      "machine-123",
      "machine-456",
      "machine-789"
    ]
  }
}
\`\`\`

### MQTT Broker Statistics

For Mosquitto:
\`\`\`bash
mosquitto_sub -h localhost -t '$SYS/#' -v
\`\`\`

## Migration from Webhook/HTTP

If you're migrating from the previous webhook-based integration:

1. **Keep webhooks running** during transition period
2. **Set up MQTT** broker and configure ThingsBoard
3. **Test MQTT** with a single machine first
4. **Verify data flow** before migrating all machines
5. **Monitor both** systems during transition
6. **Disable webhooks** after confirming MQTT stability

The webhook endpoints remain available for backwards compatibility.

## Support

For issues or questions:
- Check application logs for `[MQTT]` messages
- Verify MQTT broker logs
- Test with MQTT CLI tools
- Review ThingsBoard rule chain execution logs
