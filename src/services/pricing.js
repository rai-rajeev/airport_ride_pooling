const db = require("../db/store");

/*
  PRICING FORMULA:
  ────────────────
  finalPrice = (baseFare + distanceFare) × surgeMultiplier × (1 - poolDiscount) + detourPenalty

  Where:
    baseFare      = cab type base fare (sedan: ₹200, suv: ₹350, van: ₹500)
    distanceFare  = distance × perKmRate
    surgeMultiplier = f(demand/supply ratio, time of day)
                      1.0x normal, up to 2.5x peak
    poolDiscount  = f(poolSize): 2 riders = 25%, 3 = 35%, 4+ = 45%
    detourPenalty = extra km due to pooling × ₹5/km (compensates detour)

  Complexity: O(1) per passenger pricing calculation
*/

function calculateSurgeMultiplier() {
  const waiting = db.getWaitingPassengers().length;
  const available = db.getAvailableCabs().length;

  if (available === 0) return 2.5;

  const ratio = waiting / available;
  const hour = new Date().getHours();
  const isRushHour = (hour >= 7 && hour <= 10) || (hour >= 17 && hour <= 20);

  let surge = 1.0;
  if (ratio > 3) surge = 2.0;
  else if (ratio > 2) surge = 1.7;
  else if (ratio > 1) surge = 1.3;

  if (isRushHour) surge = Math.min(surge * 1.2, 2.5);

  return Math.round(surge * 100) / 100;
}

function getPoolDiscount(poolSize) {
  if (poolSize >= 4) return 0.45;
  if (poolSize >= 3) return 0.35;
  if (poolSize >= 2) return 0.25;
  return 0;
}

function calculatePrice(cab, distanceKm, poolSize, detourKm = 0) {
  const baseFare = cab.baseFare;
  const distanceFare = distanceKm * cab.perKmRate;
  const surgeMultiplier = calculateSurgeMultiplier();
  const poolDiscount = getPoolDiscount(poolSize);
  const detourPenalty = detourKm * 5;

  const beforeDiscount = (baseFare + distanceFare) * surgeMultiplier;
  const finalPrice = Math.round(beforeDiscount * (1 - poolDiscount) + detourPenalty);

  return {
    baseFare,
    distanceFare: Math.round(distanceFare),
    surgeMultiplier,
    poolDiscount,
    detourPenalty,
    finalPrice,
    breakdown: {
      raw: Math.round(baseFare + distanceFare),
      afterSurge: Math.round(beforeDiscount),
      afterPoolDiscount: Math.round(beforeDiscount * (1 - poolDiscount)),
      afterDetourPenalty: finalPrice,
    },
  };
}

function calculateRefund(originalPrice, rideStatus) {
  if (rideStatus === "forming") return originalPrice;
  if (rideStatus === "active") return Math.round(originalPrice * 0.5);
  return 0;
}

module.exports = { calculatePrice, calculateSurgeMultiplier, getPoolDiscount, calculateRefund };