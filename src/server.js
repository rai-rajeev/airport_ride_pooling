const express = require("express");
const RateLimiter = require("./middleware/rateLimiter");
const apiRoutes = require("./routes/api");
const getDashboardHTML = require("./views/dashboard");
const db = require("./db/store");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

const limiter = new RateLimiter({ windowMs: 1000, maxRequests: 100 });
app.use("/api", limiter.middleware());

app.use("/api", apiRoutes);

app.get("/api/docs", (req, res) => {
  res.json({
    title: "Airport Ride Pooling API",
    version: "1.0.0",
    baseUrl: `http://localhost:${PORT}/api`,
    endpoints: {
      passengers: {
        "POST /api/passengers": "Register a new passenger",
        "GET /api/passengers": "List passengers (?status=waiting|assigned|in_ride|completed|cancelled)",
        "GET /api/passengers/:id": "Get passenger details",
        "POST /api/passengers/:id/cancel": "Cancel a passenger booking",
      },
      pooling: {
        "POST /api/pool": "Trigger pooling algorithm (groups waiting passengers into cabs)",
      },
      rides: {
        "GET /api/rides/:id": "Get ride details with passengers and cab info",
        "PATCH /api/rides/:id/start": "Start a ride",
        "PATCH /api/rides/:id/complete": "Complete a ride",
      },
      cabs: {
        "GET /api/cabs": "List all cabs (?available=true)",
        "GET /api/cabs/:id": "Get cab details",
      },
      pricing: {
        "GET /api/pricing/surge": "Get current surge multiplier",
        "POST /api/pricing/estimate": "Estimate ride price",
      },
      stats: {
        "GET /api/stats": "System statistics",
      },
    },
  });
});

app.get("/", (req, res) => {
  const stats = db.getStats();
  res.send(getDashboardHTML(stats));
});

app.listen(PORT, () => {
  console.log("");
  console.log("  ✈  Airport Ride Pooling System");
  console.log("  ─────────────────────────────────");
  console.log("  Dashboard:  http://localhost:" + PORT);
  console.log("  API Docs:   http://localhost:" + PORT + "/api/docs");
  console.log("  Stats:      http://localhost:" + PORT + "/api/stats");
  console.log("");
  console.log("  " + db.getStats().availableCabs + " cabs ready");
  console.log("");
});

module.exports = app;