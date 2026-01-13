# PolyTrack API Documentation

## Overview
The PolyTrack API provides RESTful endpoints for external applications to interact with order data, specifically focusing on quantity management.

## Base URL
\`\`\`
http://localhost:3000/api
\`\`\`

## Authentication
Currently, the API does not require authentication. In production, consider implementing API keys or OAuth.

## Endpoints

### Orders

#### GET /api/orders
Get all orders with quantity data.

**Response:**
\`\`\`json
{
  "success": true,
  "data": [
    {
      "id": "AUF001",
      "customer": "Customer Name",
      "product": "Product Name",
      "target_quantity": 1000,
      "actual_quantity": 750,
      "status": "production",
      "delivery_date": "2024-01-15",
      "planned_start": "2024-01-01",
      "planned_end": "2024-01-10",
      "updated_at": "2024-01-05T10:30:00Z"
    }
  ],
  "source": "database" // or "mock"
}
\`\`\`

#### GET /api/orders/{id}
Get specific order by ID.

**Parameters:**
- `id` (string): Order ID

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "AUF001",
    "customer": "Customer Name",
    "product": "Product Name",
    "target_quantity": 1000,
    "actual_quantity": 750,
    "status": "production",
    "delivery_date": "2024-01-15",
    "planned_start": "2024-01-01",
    "planned_end": "2024-01-10",
    "updated_at": "2024-01-05T10:30:00Z"
  },
  "source": "database"
}
\`\`\`

#### POST /api/orders
Create a new order.

**Request Body:**
\`\`\`json
{
  "customer": "Customer Name",
  "product": "Product Name",
  "quantity": 1000,
  "delivery_date": "2024-01-15",
  "planned_start": "2024-01-01",
  "planned_end": "2024-01-10",
  "target_quantity": 1000,
  "actual_quantity": 0,
  "status": "new"
}
\`\`\`

#### PUT /api/orders/{id}
Update entire order.

**Parameters:**
- `id` (string): Order ID

**Request Body:** Complete order object

#### DELETE /api/orders/{id}
Delete an order.

**Parameters:**
- `id` (string): Order ID

### Quantity Management

#### GET /api/orders/{id}/quantity
Get quantity data for a specific order.

**Parameters:**
- `id` (string): Order ID

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "AUF001",
    "target_quantity": 1000,
    "actual_quantity": 750,
    "quantity_difference": 250,
    "completion_percentage": 75,
    "updated_at": "2024-01-05T10:30:00Z"
  },
  "source": "database"
}
\`\`\`

#### PATCH /api/orders/{id}/quantity
Update quantity data for a specific order.

**Parameters:**
- `id` (string): Order ID

**Request Body:**
\`\`\`json
{
  "target_quantity": 1200,
  "actual_quantity": 800
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "AUF001",
    "target_quantity": 1200,
    "actual_quantity": 800,
    "quantity_difference": 400,
    "completion_percentage": 67,
    "updated_at": "2024-01-05T11:00:00Z"
  },
  "message": "Quantity data updated successfully"
}
\`\`\`

#### POST /api/orders/bulk-quantity
Update quantity data for multiple orders in a single request.

**Request Body:**
\`\`\`json
{
  "updates": [
    {
      "id": "AUF001",
      "target_quantity": 1200,
      "actual_quantity": 800
    },
    {
      "id": "AUF002",
      "actual_quantity": 500
    }
  ]
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "updated": [
      {
        "id": "AUF001",
        "target_quantity": 1200,
        "actual_quantity": 800,
        "quantity_difference": 400,
        "completion_percentage": 67,
        "updated_at": "2024-01-05T11:00:00Z"
      }
    ],
    "errors": [],
    "total_processed": 2,
    "successful_updates": 1,
    "failed_updates": 0
  }
}
\`\`\`

## Error Responses

All endpoints return error responses in the following format:

\`\`\`json
{
  "success": false,
  "error": "Error message description"
}
\`\`\`

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `404`: Not Found
- `500`: Internal Server Error
- `503`: Service Unavailable (Database not configured)

## Data Source
The API automatically detects whether a database is configured:
- If Supabase is configured and connected, it uses the database
- If not configured, it falls back to mock data for read operations
- Write operations require a configured database

## Example Usage

### JavaScript/Node.js
\`\`\`javascript
// Get all orders
const response = await fetch('/api/orders');
const data = await response.json();

// Update order quantity
const updateResponse = await fetch('/api/orders/AUF001/quantity', {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    actual_quantity: 850
  })
});
\`\`\`

### cURL
\`\`\`bash
# Get order quantity
curl -X GET http://localhost:3000/api/orders/AUF001/quantity

# Update order quantity
curl -X PATCH http://localhost:3000/api/orders/AUF001/quantity \
  -H "Content-Type: application/json" \
  -d '{"actual_quantity": 850}'
