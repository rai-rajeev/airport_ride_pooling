const { v4: uuid } = require("uuid");

class Database {
  constructor() {
    this.passengers = new Map();
    this.rides = new Map();
    this.cabs = new Map();
    this.cancellations = new Map();
    this.pricingHistory = new Map();

    // Indexes for fast lookups
    this.indexes = {
      passengerByStatus: new Map(),    // status -> Set<passengerId>
      rideByStatus: new Map(),         // status -> Set<rideId>
      rideByPassenger: new Map(),      // passengerId -> Set<rideId>
      cabByAvailability: new Map(),    // available -> Set<cabId>
    };

    // Locks for concurrency
    this.locks = new Map();

    this._seedCabs();
  }

  _seedCabs() {
    const cabTypes = [
      { type: "sedan", seats: 3, luggageCapacity: 3, baseFare: 200, perKm: 15 },
      { type: "suv", seats: 5, luggageCapacity: 5, baseFare: 350, perKm: 22 },
      { type: "van", seats: 7, luggageCapacity: 8, baseFare: 500, perKm: 30 },
    ];

    for (let i = 0; i < 50; i++) {
      const cabType = cabTypes[i % 3];
      const cab = {
        id: uuid(),
        plateNumber: `GJ-05-${String(1000 + i).slice(1)}`,
        type: cabType.type,
        totalSeats: cabType.seats,
        availableSeats: cabType.seats,
        totalLuggage: cabType.luggageCapacity,
        availableLuggage: cabType.luggageCapacity,
        baseFare: cabType.baseFare,
        perKmRate: cabType.perKm,
        currentLat: 23.0225 + (Math.random() - 0.5) * 0.05,
        currentLng: 72.5714 + (Math.random() - 0.5) * 0.05,
        available: true,
        createdAt: new Date().toISOString(),
      };
      this.cabs.set(cab.id, cab);
      this._addToIndex("cabByAvailability", true, cab.id);
    }
  }

  // ── Index Helpers ──
  _addToIndex(indexName, key, value) {
    if (!this.indexes[indexName].has(key)) {
      this.indexes[indexName].set(key, new Set());
    }
    this.indexes[indexName].get(key).add(value);
  }

  _removeFromIndex(indexName, key, value) {
    const set = this.indexes[indexName].get(key);
    if (set) {
      set.delete(value);
      if (set.size === 0) this.indexes[indexName].delete(key);
    }
  }

  _getFromIndex(indexName, key) {
    return this.indexes[indexName].get(key) || new Set();
  }

  // ── Concurrency Lock (simulates row-level locking) ──
  async acquireLock(resource, timeout = 5000) {
    const start = Date.now();
    while (this.locks.has(resource)) {
      if (Date.now() - start > timeout) throw new Error(`Lock timeout: ${resource}`);
      await new Promise((r) => setTimeout(r, 10));
    }
    this.locks.set(resource, Date.now());
  }

  releaseLock(resource) {
    this.locks.delete(resource);
  }

  // ── Passenger CRUD ──
  createPassenger(data) {
    const passenger = {
      id: uuid(),
      name: data.name,
      phone: data.phone,
      pickupLat: data.pickupLat,
      pickupLng: data.pickupLng,
      dropLat: data.dropLat,
      dropLng: data.dropLng,
      luggage: data.luggage || 1,
      maxDetourKm: data.maxDetourKm || 5,
      status: "waiting",
      rideId: null,
      createdAt: new Date().toISOString(),
    };
    this.passengers.set(passenger.id, passenger);
    this._addToIndex("passengerByStatus", "waiting", passenger.id);
    return passenger;
  }

  getPassenger(id) {
    return this.passengers.get(id) || null;
  }

  updatePassenger(id, updates) {
    const p = this.passengers.get(id);
    if (!p) return null;
    const oldStatus = p.status;
    Object.assign(p, updates);
    if (updates.status && updates.status !== oldStatus) {
      this._removeFromIndex("passengerByStatus", oldStatus, id);
      this._addToIndex("passengerByStatus", updates.status, id);
    }
    return p;
  }

  getWaitingPassengers() {
    const ids = this._getFromIndex("passengerByStatus", "waiting");
    return [...ids].map((id) => this.passengers.get(id)).filter(Boolean);
  }

  // ── Ride CRUD ──
  createRide(data) {
    const ride = {
      id: uuid(),
      cabId: data.cabId,
      passengers: data.passengerIds || [],
      status: "forming",
      route: data.route || [],
      totalDistance: data.totalDistance || 0,
      estimatedTime: data.estimatedTime || 0,
      pricing: data.pricing || {},
      createdAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
    };
    this.rides.set(ride.id, ride);
    this._addToIndex("rideByStatus", "forming", ride.id);
    ride.passengers.forEach((pid) => {
      this._addToIndex("rideByPassenger", pid, ride.id);
    });
    return ride;
  }

  getRide(id) {
    return this.rides.get(id) || null;
  }

  updateRide(id, updates) {
    const ride = this.rides.get(id);
    if (!ride) return null;
    const oldStatus = ride.status;
    Object.assign(ride, updates);
    if (updates.status && updates.status !== oldStatus) {
      this._removeFromIndex("rideByStatus", oldStatus, id);
      this._addToIndex("rideByStatus", updates.status, id);
    }
    return ride;
  }

  // ── Cab Operations ──
  getAvailableCabs() {
    const ids = this._getFromIndex("cabByAvailability", true);
    return [...ids].map((id) => this.cabs.get(id)).filter(Boolean);
  }

  getCab(id) {
    return this.cabs.get(id) || null;
  }

  updateCab(id, updates) {
    const cab = this.cabs.get(id);
    if (!cab) return null;
    const wasAvailable = cab.available;
    Object.assign(cab, updates);
    if (updates.available !== undefined && updates.available !== wasAvailable) {
      this._removeFromIndex("cabByAvailability", wasAvailable, id);
      this._addToIndex("cabByAvailability", updates.available, id);
    }
    return cab;
  }

  // ── Cancellation Log ──
  logCancellation(data) {
    const record = {
      id: uuid(),
      passengerId: data.passengerId,
      rideId: data.rideId,
      reason: data.reason || "user_requested",
      refundAmount: data.refundAmount || 0,
      cancelledAt: new Date().toISOString(),
    };
    this.cancellations.set(record.id, record);
    return record;
  }

  // ── Pricing History ──
  logPricing(data) {
    const record = {
      id: uuid(),
      rideId: data.rideId,
      passengerId: data.passengerId,
      baseFare: data.baseFare,
      distanceFare: data.distanceFare,
      surgeMultiplier: data.surgeMultiplier,
      poolDiscount: data.poolDiscount,
      detourPenalty: data.detourPenalty,
      finalPrice: data.finalPrice,
      createdAt: new Date().toISOString(),
    };
    this.pricingHistory.set(record.id, record);
    return record;
  }

  // ── Stats ──
  getStats() {
    return {
      totalPassengers: this.passengers.size,
      waitingPassengers: this._getFromIndex("passengerByStatus", "waiting").size,
      activeRides: this._getFromIndex("rideByStatus", "active").size,
      formingRides: this._getFromIndex("rideByStatus", "forming").size,
      completedRides: this._getFromIndex("rideByStatus", "completed").size,
      availableCabs: this._getFromIndex("cabByAvailability", true).size,
      totalCancellations: this.cancellations.size,
    };
  }
}

module.exports = new Database();