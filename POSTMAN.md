# Postman Testing Guide

## Setup (One-time)

### Step 1: Import the Collection
1. Open Postman
2. Click **Import** (top-left)
3. Drag and drop `postman_collection.json` from this project
4. You'll see **"Airport Ride Pooling API"** in your collections sidebar

### Step 2: Start the Server
```bash
cd airport-ride-pooling
npm install
npm start
```
You should see:
```
  ✈  Airport Ride Pooling System
  ─────────────────────────────────
  Dashboard:  http://localhost:3000
  50 cabs ready
```

---

## Testing Flow (Run in This Order)

The collection has **auto-saved variables**. When you create a passenger, the ID is automatically saved and used in later requests. Just run them top-to-bottom.

### 1. System Health
```
GET http://localhost:3000/api/stats
```
**What to check**: You should see 50 available cabs, 0 passengers, 0 rides.

### 2. Create 3 Passengers

Run these three requests in order:

```
POST http://localhost:3000/api/passengers

Body:
{
  "name": "Aarav Sharma",
  "phone": "9876543210",
  "pickupLat": 23.0300,
  "pickupLng": 72.5100,
  "dropLat": 23.0725,
  "dropLng": 72.6267,
  "luggage": 2,
  "maxDetourKm": 5
}
```

**What to check**: Status 201, `status: "waiting"`, an `id` is returned.

> The Postman tests auto-save the passenger ID into `{{passenger_id}}`.

### 3. Test Validation

```
POST http://localhost:3000/api/passengers

Body:
{
  "name": "Bad Input"
}
```

**What to check**: Status 400 with `"Validation failed"` and a list of missing fields.

### 4. List Passengers

```
GET http://localhost:3000/api/passengers
GET http://localhost:3000/api/passengers?status=waiting
GET http://localhost:3000/api/passengers/{{passenger_id}}
```

### 5. ⚡ Run Pooling (THE CORE TEST)

```
POST http://localhost:3000/api/pool
```

**What to check**:
- `success: true`
- `latencyMs` should be **under 300ms** (usually 2-10ms)
- `totalRides >= 1`
- `totalGrouped` shows how many passengers were pooled
- Each ride shows cab info, passenger names, and individual pricing

**The response looks like:**
```json
{
  "success": true,
  "latencyMs": 3,
  "data": {
    "rides": [
      {
        "rideId": "abc-123...",
        "cab": { "plate": "GJ-05-001", "type": "sedan" },
        "passengers": [
          { "name": "Aarav Sharma", "pricing": { "finalPrice": 285, "poolDiscount": 0.35 } },
          { "name": "Priya Patel", "pricing": { "finalPrice": 270, "poolDiscount": 0.35 } },
          { "name": "Rohan Mehta", "pricing": { "finalPrice": 295, "poolDiscount": 0.35 } }
        ],
        "totalDistance": 14.23
      }
    ],
    "totalGrouped": 3,
    "totalRides": 1
  }
}
```

### 6. Ride Lifecycle

```
GET   http://localhost:3000/api/rides/{{ride_id}}     ← See ride details
PATCH http://localhost:3000/api/rides/{{ride_id}}/start    ← Status → "active"
PATCH http://localhost:3000/api/rides/{{ride_id}}/complete ← Status → "completed"
```

**What to check**: Status transitions: forming → active → completed.

### 7. Cancellation

```
POST http://localhost:3000/api/passengers
  Body: { "name": "Cancel Test", "phone": "111", ... }

POST http://localhost:3000/api/passengers/{{passenger_id}}/cancel
  Body: { "reason": "changed_mind" }
```

**What to check**: `reason: "changed_mind"`, `refundAmount` is returned.

### 8. Pricing

```
GET  http://localhost:3000/api/pricing/surge

POST http://localhost:3000/api/pricing/estimate
Body:
{
  "pickupLat": 23.03,
  "pickupLng": 72.51,
  "dropLat": 23.07,
  "dropLng": 72.63,
  "cabType": "sedan",
  "poolSize": 2
}
```

**What to check**: `poolDiscount: 0.25` for 2 riders, `surgeMultiplier >= 1.0`, price breakdown with baseFare, distanceFare, etc.

### 9. Cabs

```
GET http://localhost:3000/api/cabs
GET http://localhost:3000/api/cabs?available=true
GET http://localhost:3000/api/cabs/{{cab_id}}
```

---

## Run All Tests at Once

In Postman:
1. Click the **three dots** next to collection name
2. Click **Run collection**
3. Click **Run Airport Ride Pooling API**

All 20+ requests run sequentially. Green = pass, Red = fail.

---

## Manual Testing with cURL

If you prefer terminal:

```bash
# Create passenger
curl -X POST http://localhost:3000/api/passengers \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","phone":"123","pickupLat":23.03,"pickupLng":72.51,"dropLat":23.07,"dropLng":72.63,"luggage":1}'

# Run pooling
curl -X POST http://localhost:3000/api/pool

# Get stats
curl http://localhost:3000/api/stats

# Price estimate
curl -X POST http://localhost:3000/api/pricing/estimate \
  -H "Content-Type: application/json" \
  -d '{"pickupLat":23.03,"pickupLng":72.51,"dropLat":23.07,"dropLng":72.63,"cabType":"sedan","poolSize":2}'
```

---

## What Each Postman Test Validates

| Request | Tests |
|---------|-------|
| Create Passenger | Status 201, status is "waiting" |
| Invalid Passenger | Status 400, has error details |
| Run Pooling | Status 200, latency < 300ms, rides created |
| Start Ride | Status changes to "active" |
| Complete Ride | Status changes to "completed" |
| Cancel | Reason recorded, refund calculated |
| Price Estimate (solo) | No pool discount |
| Price Estimate (pool of 3) | 35% pool discount |