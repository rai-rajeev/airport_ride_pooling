const express = require("express");
const router = express.Router();
const db = require("../db/store");
const pooling = require("../services/pooling");
const pricing = require("../services/pricing");
const geo = require("../services/geo");
const { validate, passengerSchema } = require("../middleware/validator");

// ── Passenger APIs ──

router.post("/passengers", validate(passengerSchema), (req, res) => {
  try {
    const passenger = db.createPassenger(req.body);
    res.status(201).json({ success: true, data: passenger });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/passengers/:id", (req, res) => {
  const passenger = db.getPassenger(req.params.id);
  if (!passenger) return res.status(404).json({ error: "Passenger not found" });
  res.json({ success: true, data: passenger });
});

router.get("/passengers", (req, res) => {
  const { status } = req.query;
  let passengers;
  if (status === "waiting") {
    passengers = db.getWaitingPassengers();
  } else {
    passengers = [...db.passengers.values()];
    if (status) passengers = passengers.filter((p) => p.status === status);
  }
  res.json({ success: true, count: passengers.length, data: passengers });
});

// ── Pooling APIs ──

router.post("/pool", async (req, res) => {
  try {
    const start = Date.now();
    const result = await pooling.poolPassengers();
    const latency = Date.now() - start;
    res.json({ success: true, latencyMs: latency, data: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Ride APIs ──

router.get("/rides/:id", (req, res) => {
  const ride = db.getRide(req.params.id);
  if (!ride) return res.status(404).json({ error: "Ride not found" });

  const cab = db.getCab(ride.cabId);
  const passengers = ride.passengers.map((pid) => db.getPassenger(pid)).filter(Boolean);

  res.json({
    success: true,
    data: {
      ...ride,
      cab: cab ? { id: cab.id, plate: cab.plateNumber, type: cab.type } : null,
      passengerDetails: passengers,
    },
  });
});

router.patch("/rides/:id/start", async (req, res) => {
  const ride = db.getRide(req.params.id);
  if (!ride) return res.status(404).json({ error: "Ride not found" });
  if (ride.status !== "forming") return res.status(400).json({ error: `Cannot start: ride is ${ride.status}` });

  db.updateRide(ride.id, { status: "active", startedAt: new Date().toISOString() });
  ride.passengers.forEach((pid) => db.updatePassenger(pid, { status: "in_ride" }));

  res.json({ success: true, data: db.getRide(ride.id) });
});

router.patch("/rides/:id/complete", async (req, res) => {
  const ride = db.getRide(req.params.id);
  if (!ride) return res.status(404).json({ error: "Ride not found" });
  if (ride.status !== "active") return res.status(400).json({ error: `Cannot complete: ride is ${ride.status}` });

  db.updateRide(ride.id, { status: "completed", completedAt: new Date().toISOString() });
  ride.passengers.forEach((pid) => db.updatePassenger(pid, { status: "completed" }));

  const cab = db.getCab(ride.cabId);
  if (cab) {
    db.updateCab(cab.id, {
      available: true,
      availableSeats: cab.totalSeats,
      availableLuggage: cab.totalLuggage,
    });
  }

  res.json({ success: true, data: db.getRide(ride.id) });
});

// ── Cancellation API ──

router.post("/passengers/:id/cancel", async (req, res) => {
  try {
    const result = await pooling.cancelPassenger(req.params.id, req.body.reason);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── Cab APIs ──

router.get("/cabs", (req, res) => {
  const { available } = req.query;
  let cabs;
  if (available === "true") {
    cabs = db.getAvailableCabs();
  } else {
    cabs = [...db.cabs.values()];
  }
  res.json({ success: true, count: cabs.length, data: cabs });
});

router.get("/cabs/:id", (req, res) => {
  const cab = db.getCab(req.params.id);
  if (!cab) return res.status(404).json({ error: "Cab not found" });
  res.json({ success: true, data: cab });
});

// ── Pricing API ──

router.get("/pricing/surge", (req, res) => {
  const surge = pricing.calculateSurgeMultiplier();
  const stats = db.getStats();
  res.json({
    success: true,
    data: {
      surgeMultiplier: surge,
      waitingPassengers: stats.waitingPassengers,
      availableCabs: stats.availableCabs,
      demandSupplyRatio: stats.availableCabs > 0
        ? Math.round((stats.waitingPassengers / stats.availableCabs) * 100) / 100
        : "∞",
    },
  });
});

router.post("/pricing/estimate", (req, res) => {
  const { pickupLat, pickupLng, dropLat, dropLng, cabType = "sedan", poolSize = 1 } = req.body;

  if (!pickupLat || !pickupLng || !dropLat || !dropLng) {
    return res.status(400).json({ error: "pickup and drop coordinates required" });
  }

  const distance = geo.haversine(pickupLat, pickupLng, dropLat, dropLng);
  const fakeCab = {
    baseFare: cabType === "van" ? 500 : cabType === "suv" ? 350 : 200,
    perKmRate: cabType === "van" ? 30 : cabType === "suv" ? 22 : 15,
  };

  const estimate = pricing.calculatePrice(fakeCab, distance, poolSize);
  res.json({ success: true, data: { distanceKm: distance, ...estimate } });
});

// ── Stats API ──

router.get("/stats", (req, res) => {
  res.json({ success: true, data: db.getStats() });
});

module.exports = router;