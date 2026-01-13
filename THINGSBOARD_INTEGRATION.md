# ThingsBoard Integration Guide

## Overview
This guide explains how to integrate ThingsBoard with PolyTrack to automatically update order quantities based on IoT sensor data.

## API Endpoints for ThingsBoard

### 1. Telemetry Endpoint
**URL:** `POST /api/thingsboard/telemetry`

Use this for real-time sensor data (production counters, etc.)

### 2. Attributes Endpoint  
**URL:** `POST /api/thingsboard/attributes`

Use this for device configuration or status updates

### 3. Generic Webhook
**URL:** `POST /api/thingsboard/webhook`

Flexible endpoint that handles multiple ThingsBoard payload formats

## ThingsBoard Configuration

### Step 1: Create REST API Integration

1. Go to **Integrations** in ThingsBoard
2. Click **"+"** to add new integration
3. Select **"REST API Call"**
4. Configure as follows:

**Basic Settings:**
- **Name:** `PolyTrack Quantity Update`
- **Type:** `REST API Call`
- **Debug mode:** `Enabled` (for testing)

**Connection Settings:**
- **Base URL:** `http://your-polytrack-domain.com/api/thingsboard`
- **HTTP Method:** `POST`
- **Headers:**
  \`\`\`
  Content-Type: application/json
  \`\`\`

### Step 2: Configure Payload

Choose one of these payload configurations based on your data structure:

#### Option A: Simple Telemetry Format
\`\`\`json
{
  "orderId": "${orderId}",
  "actualQuantity": "${actualQuantity}",
  "targetQuantity": "${targetQuantity}",
  "deviceName": "${deviceName}",
  "timestamp": "${ts}"
}
\`\`\`

#### Option B: ThingsBoard Standard Format
\`\`\`json
{
  "deviceName": "${deviceName}",
  "deviceType": "${deviceType}",
  "ts": ${ts},
  "values": {
    "orderId": "${orderId}",
    "actualQuantity": "${actualQuantity}",
    "targetQuantity": "${targetQuantity}"
  }
}
\`\`\`

#### Option C: Attributes Format
\`\`\`json
{
  "deviceName": "${deviceName}",
  "deviceType": "${deviceType}",
  "attributes": {
    "orderId": "${orderId}",
    "status": "${status}",
    "targetQuantity": "${targetQuantity}",
    "actualQuantity": "${actualQuantity}"
  }
}
\`\`\`

### Step 3: Set Up Rule Chain

1. Go to **Rule Chains**
2. Open your rule chain (or create new one)
3. Add **"REST API Call"** node
4. Configure the node:
   - **Integration:** Select your PolyTrack integration
   - **Use metadata:** Enable if using device metadata

### Step 4: Configure Device Attributes

For each production device, set these attributes:

**Server Attributes:**
\`\`\`json
{
  "orderId": "AUF001",
  "targetQuantity": 1000
}
\`\`\`

**Shared Attributes:**
\`\`\`json
{
  "productionLine": "Line1",
  "station": "Assembly"
}
\`\`\`

## Example Device Telemetry

Send telemetry from your devices in this format:

\`\`\`json
{
  "actualQuantity": 850,
  "status": "production",
  "quality": "good"
}
\`\`\`

## Testing the Integration

### 1. Test with cURL
\`\`\`bash
# Test telemetry endpoint
curl -X POST http://localhost:3000/api/thingsboard/telemetry \
  -H "Content-Type: application/json" \
  -d '{
    "deviceName": "ProductionLine1",
    "deviceType": "Counter",
    "ts": 1642678800000,
    "values": {
      "orderId": "AUF001",
      "actualQuantity": 850,
      "targetQuantity": 1000
    }
  }'

# Test webhook endpoint
curl -X POST http://localhost:3000/api/thingsboard/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "AUF001",
    "actualQuantity": 750
  }'
\`\`\`

### 2. Test in ThingsBoard

1. Go to your device
2. Send test telemetry:
   \`\`\`json
   {
     "actualQuantity": 800
   }
   \`\`\`
3. Check the integration logs
4. Verify the order was updated in PolyTrack

## Payload Variable Mapping

ThingsBoard variables you can use in payloads:

| Variable | Description | Example |
|----------|-------------|---------|
| `${deviceName}` | Device name | "ProductionLine1" |
| `${deviceType}` | Device type | "Counter" |
| `${ts}` | Timestamp | 1642678800000 |
| `${orderId}` | From device attributes | "AUF001" |
| `${actualQuantity}` | From telemetry | 850 |
| `${targetQuantity}` | From attributes | 1000 |
| `${status}` | From telemetry/attributes | "production" |

## Error Handling

The API returns detailed error messages:

\`\`\`json
{
  "success": false,
  "error": "Missing orderId in telemetry data"
}
\`\`\`

Common errors:
- Missing `orderId` in payload
- Invalid quantity values (must be numbers)
- Database connection issues
- Order not found

## Production Considerations

1. **Authentication:** Add API key authentication for production
2. **Rate Limiting:** Implement rate limiting for high-frequency updates
3. **Logging:** Enable detailed logging for troubleshooting
4. **Monitoring:** Set up monitoring for failed API calls
5. **Backup:** Ensure data backup for critical quantity updates

## Advanced Configuration

### Conditional Updates
Use ThingsBoard rule chain conditions to only send updates when:
- Quantity changes significantly
- Status changes
- Quality thresholds are met

### Batch Updates
For high-frequency data, consider batching updates:
\`\`\`json
{
  "updates": [
    {"orderId": "AUF001", "actualQuantity": 800},
    {"orderId": "AUF002", "actualQuantity": 650}
  ]
}
\`\`\`

### Custom Transformations
Use ThingsBoard transformation nodes to:
- Calculate derived values
- Filter data
- Format payloads
- Add business logic
