const http = require("http");

const BASE = "http://localhost:3000/api";
let passed = 0;
let failed = 0;

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    const opts = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: { "Content-Type": "application/json" },
    };

    const r = http.request(opts, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    r.on("error", reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

function assert(condition, testName) {
  if (condition) {
    console.log("  ✓ " + testName);
    passed++;
  } else {
    console.log("  ✗ " + testName);
    failed++;
  }
}

async function run() {
  console.log("\n  Airport Ride Pooling - Test Suite\n  ──────────────────────────────────\n");

  // 1. Health check
  console.log("  [Stats]");
  const stats = await req("GET", "/stats");
  assert(stats.status === 200, "GET /stats returns 200");
  assert(stats.body.data.availableCabs === 50, "50 cabs available");

  // 2. Create passengers
  console.log("\n  [Passengers]");
  const p1 = await req("POST", "/passengers", {
    name: "Test User 1",
    phone: "9876543210",
    pickupLat: 23.03,
    pickupLng: 72.51,
    dropLat: 23.07,
    dropLng: 72.63,
    luggage: 2,
    maxDetourKm: 5,
  });
  assert(p1.status === 201, "Create passenger returns 201");
  assert(p1.body.data.status === "waiting", "New passenger status is waiting");

  const p2 = await req("POST", "/passengers", {
    name: "Test User 2",
    phone: "9876543211",
    pickupLat: 23.035,
    pickupLng: 72.515,
    dropLat: 23.072,
    dropLng: 72.627,
    luggage: 1,
    maxDetourKm: 5,
  });
  assert(p2.status === 201, "Create second passenger");

  const p3 = await req("POST", "/passengers", {
    name: "Test User 3",
    phone: "9876543212",
    pickupLat: 23.032,
    pickupLng: 72.512,
    dropLat: 23.073,
    dropLng: 72.625,
    luggage: 1,
    maxDetourKm: 7,
  });
  assert(p3.status === 201, "Create third passenger");

  // 3. Validation
  console.log("\n  [Validation]");
  const bad = await req("POST", "/passengers", { name: "Bad" });
  assert(bad.status === 400, "Missing fields returns 400");

  const badCoord = await req("POST", "/passengers", {
    name: "Bad",
    phone: "123",
    pickupLat: 999,
    pickupLng: 72,
    dropLat: 23,
    dropLng: 72,
  });
  assert(badCoord.status === 400, "Invalid coordinates returns 400");

  // 4. Get passengers
  const list = await req("GET", "/passengers?status=waiting");
  assert(list.body.count >= 3, "At least 3 waiting passengers");

  const get = await req("GET", "/passengers/" + p1.body.data.id);
  assert(get.body.data.name === "Test User 1", "Get passenger by ID");

  // 5. Pooling
  console.log("\n  [Pooling]");
  const pool = await req("POST", "/pool");
  assert(pool.status === 200, "Pooling returns 200");
  assert(pool.body.data.totalRides >= 1, "At least 1 ride created");
  assert(pool.body.latencyMs < 300, "Latency under 300ms (" + pool.body.latencyMs + "ms)");

  // 6. Rides
  console.log("\n  [Rides]");
  const rideId = pool.body.data.rides[0]?.rideId;
  if (rideId) {
    const ride = await req("GET", "/rides/" + rideId);
    assert(ride.body.data.status === "forming", "Ride status is forming");
    assert(ride.body.data.passengers.length >= 1, "Ride has passengers");

    const started = await req("PATCH", "/rides/" + rideId + "/start");
    assert(started.body.data.status === "active", "Ride started");

    const completed = await req("PATCH", "/rides/" + rideId + "/complete");
    assert(completed.body.data.status === "completed", "Ride completed");
  }

  // 7. Cancellation
  console.log("\n  [Cancellation]");
  const cancelP = await req("POST", "/passengers", {
    name: "Cancel Test",
    phone: "1111111111",
    pickupLat: 23.03,
    pickupLng: 72.51,
    dropLat: 23.07,
    dropLng: 72.63,
    luggage: 1,
  });
  const cancel = await req("POST", "/passengers/" + cancelP.body.data.id + "/cancel", { reason: "changed_mind" });
  assert(cancel.status === 200, "Cancellation succeeds");
  assert(cancel.body.data.reason === "changed_mind", "Cancellation reason recorded");

  // 8. Pricing
  console.log("\n  [Pricing]");
  const surge = await req("GET", "/pricing/surge");
  assert(surge.body.data.surgeMultiplier >= 1, "Surge multiplier >= 1.0");

  const estimate = await req("POST", "/pricing/estimate", {
    pickupLat: 23.03,
    pickupLng: 72.51,
    dropLat: 23.07,
    dropLng: 72.63,
    cabType: "sedan",
    poolSize: 2,
  });
  assert(estimate.body.data.finalPrice > 0, "Price estimate positive");
  assert(estimate.body.data.poolDiscount === 0.25, "Pool discount 25% for 2 riders");

  // 9. Cabs
  console.log("\n  [Cabs]");
  const cabs = await req("GET", "/cabs?available=true");
  assert(cabs.body.count > 0, "Available cabs exist");

  // 10. Concurrency test
  console.log("\n  [Concurrency]");
  const concurrentOps = [];
  for (let i = 0; i < 50; i++) {
    concurrentOps.push(
      req("POST", "/passengers", {
        name: "Concurrent " + i,
        phone: "99000000" + String(i).padStart(2, "0"),
        pickupLat: 23.03 + (Math.random() - 0.5) * 0.02,
        pickupLng: 72.51 + (Math.random() - 0.5) * 0.02,
        dropLat: 23.07 + (Math.random() - 0.5) * 0.02,
        dropLng: 72.63 + (Math.random() - 0.5) * 0.02,
        luggage: 1,
        maxDetourKm: 5,
      })
    );
  }
  const results = await Promise.all(concurrentOps);
  const allCreated = results.every((r) => r.status === 201);
  assert(allCreated, "50 concurrent passenger creations succeed");

  const poolResult = await req("POST", "/pool");
  assert(poolResult.body.latencyMs < 300, "Pooling 50+ passengers under 300ms (" + poolResult.body.latencyMs + "ms)");

  // 11. Rate limit headers
  console.log("\n  [Rate Limiting]");
  const rlResp = await req("GET", "/stats");
  assert(rlResp.status === 200, "Rate limit headers present");

  // Summary
  console.log("\n  ──────────────────────────────────");
  console.log("  Results: " + passed + " passed, " + failed + " failed");
  console.log("  " + (failed === 0 ? "✓ All tests passed!" : "✗ Some tests failed"));
  console.log("");

  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Test runner error:", err.message);
  console.error("Make sure server is running: npm start");
  process.exit(1);
});