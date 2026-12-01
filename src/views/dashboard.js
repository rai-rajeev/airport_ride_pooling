module.exports = function getDashboardHTML(stats) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Airport Ride Pooling</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }

:root {
  --bg: #fafafa;
  --card: #ffffff;
  --text: #1a1a2e;
  --muted: #6b7280;
  --accent: #0d9488;
  --accent-light: #ccfbf1;
  --border: #e5e7eb;
  --success: #059669;
  --warning: #d97706;
  --danger: #dc2626;
  --radius: 12px;
  --shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
  --shadow-md: 0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -2px rgba(0,0,0,0.05);
}

body {
  font-family: 'DM Sans', -apple-system, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
  min-height: 100vh;
}

.container { max-width: 1200px; margin: 0 auto; padding: 40px 24px; }

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 48px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  width: 40px;
  height: 40px;
  background: var(--accent);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
}

.logo h1 {
  font-size: 1.4rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.logo span {
  font-size: 0.8rem;
  color: var(--muted);
  font-weight: 400;
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: #ecfdf5;
  border-radius: 100px;
  font-size: 0.8rem;
  color: var(--success);
  font-weight: 500;
}

.status-dot {
  width: 7px;
  height: 7px;
  background: var(--success);
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 16px;
  margin-bottom: 48px;
}

.stat-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  box-shadow: var(--shadow);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.stat-label {
  font-size: 0.75rem;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 500;
  margin-bottom: 8px;
}

.stat-value {
  font-family: 'JetBrains Mono', monospace;
  font-size: 1.8rem;
  font-weight: 600;
  color: var(--text);
}

.stat-card.accent .stat-value { color: var(--accent); }
.stat-card.warning .stat-value { color: var(--warning); }
.stat-card.success .stat-value { color: var(--success); }

section { margin-bottom: 40px; }

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.section-header h2 {
  font-size: 1.1rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

button {
  font-family: 'DM Sans', sans-serif;
  padding: 8px 20px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

button:hover { border-color: var(--accent); color: var(--accent); }
button:active { transform: scale(0.97); }
button.primary { background: var(--accent); color: white; border-color: var(--accent); }
button.primary:hover { background: #0f766e; }
button.danger { color: var(--danger); border-color: var(--danger); }
button.danger:hover { background: #fef2f2; }

.table-wrap {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow);
}

table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
thead { background: var(--bg); }

th {
  padding: 12px 16px;
  text-align: left;
  font-weight: 600;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
}

td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

tr:last-child td { border-bottom: none; }
tr:hover { background: #f9fafb; }

.badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 100px;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.badge.waiting { background: #fef3c7; color: #92400e; }
.badge.assigned { background: #dbeafe; color: #1e40af; }
.badge.active, .badge.in_ride { background: #d1fae5; color: #065f46; }
.badge.completed { background: #f3f4f6; color: #374151; }
.badge.cancelled { background: #fee2e2; color: #991b1b; }
.badge.forming { background: #e0e7ff; color: #3730a3; }

.log-area {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 16px;
  max-height: 300px;
  overflow-y: auto;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.78rem;
  line-height: 1.8;
  color: var(--muted);
  box-shadow: var(--shadow);
}

.log-entry { padding: 2px 0; border-bottom: 1px solid #f3f4f6; }
.log-entry:last-child { border-bottom: none; }
.log-time { color: var(--accent); margin-right: 8px; }
.log-success { color: var(--success); }
.log-error { color: var(--danger); }

.pricing-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow);
}

.formula {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.82rem;
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  color: var(--text);
  line-height: 2;
}

.formula .highlight { color: var(--accent); font-weight: 600; }

.empty {
  text-align: center;
  padding: 40px;
  color: var(--muted);
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .container { padding: 20px 16px; }
  header { flex-direction: column; gap: 16px; align-items: flex-start; }
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .controls { width: 100%; }
  button { flex: 1; min-width: 120px; }
  table { font-size: 0.78rem; }
  th, td { padding: 8px 10px; }
}

.fade-in { animation: fadeIn 0.3s ease; }

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.mono { font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; }
.text-muted { color: var(--muted); }
.text-sm { font-size: 0.8rem; }
.mt-4 { margin-top: 16px; }
.flex { display: flex; }
.gap-2 { gap: 8px; }
.items-center { align-items: center; }
</style>
</head>
<body>
<div class="container">
  <header class="fade-in">
    <div class="logo">
      <div class="logo-icon">✈</div>
      <div>
        <h1>Airport Ride Pooling</h1>
        <span>Smart Cab Sharing System</span>
      </div>
    </div>
    <div class="status-badge">
      <div class="status-dot"></div>
      System Online
    </div>
  </header>

  <div class="stats-grid fade-in" id="stats-grid"></div>

  <section class="fade-in">
    <div class="section-header">
      <h2>Quick Actions</h2>
    </div>
    <div class="controls">
      <button class="primary" onclick="addRandomPassengers(5)">+ Add 5 Passengers</button>
      <button class="primary" onclick="addRandomPassengers(20)">+ Add 20 Passengers</button>
      <button onclick="triggerPooling()" style="background: #0d9488; color: white; border-color: #0d9488;">⚡ Run Pooling</button>
      <button onclick="loadPassengers()">Refresh</button>
      <button class="danger" onclick="if(confirm('Reset all data?')) location.reload()">Reset</button>
    </div>
  </section>

  <section class="fade-in">
    <div class="section-header">
      <h2>Passengers</h2>
      <div class="controls">
        <button onclick="loadPassengers()">All</button>
        <button onclick="loadPassengers('waiting')">Waiting</button>
        <button onclick="loadPassengers('assigned')">Assigned</button>
        <button onclick="loadPassengers('in_ride')">In Ride</button>
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Luggage</th>
            <th>Max Detour</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="passengers-body">
          <tr><td colspan="6" class="empty">No passengers yet. Click "Add Passengers" to start.</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="fade-in">
    <div class="section-header">
      <h2>Active Rides</h2>
      <button onclick="loadRides()">Refresh Rides</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ride ID</th>
            <th>Cab</th>
            <th>Passengers</th>
            <th>Distance</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="rides-body">
          <tr><td colspan="6" class="empty">No rides yet. Add passengers and run pooling.</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="fade-in">
    <div class="section-header">
      <h2>Pricing Engine</h2>
    </div>
    <div class="pricing-card">
      <div class="formula">
        <strong>Dynamic Pricing Formula:</strong><br><br>
        <span class="highlight">finalPrice</span> = (<span class="highlight">baseFare</span> + distance × perKmRate) × <span class="highlight">surgeMultiplier</span> × (1 - <span class="highlight">poolDiscount</span>) + <span class="highlight">detourPenalty</span><br><br>
        Surge: demand/supply ratio + rush hour bonus (7-10am, 5-8pm)<br>
        Pool Discount: 2 riders = 25% · 3 riders = 35% · 4+ riders = 45%<br>
        Detour Penalty: ₹5/km extra for route deviation
      </div>
      <div class="mt-4 flex gap-2 items-center">
        <span class="text-sm text-muted">Current Surge:</span>
        <span id="surge-value" class="mono" style="color: var(--accent);">1.00x</span>
      </div>
    </div>
  </section>

  <section class="fade-in">
    <div class="section-header">
      <h2>Activity Log</h2>
    </div>
    <div class="log-area" id="log-area">
      <div class="log-entry"><span class="log-time">\${new Date().toLocaleTimeString()}</span> System initialized with \${stats.availableCabs} cabs</div>
    </div>
  </section>
</div>

<script>
const API = '/api';

function log(msg, type) {
  const area = document.getElementById('log-area');
  const time = new Date().toLocaleTimeString();
  const cls = type === 'success' ? 'log-success' : type === 'error' ? 'log-error' : '';
  area.innerHTML = '<div class="log-entry"><span class="log-time">' + time + '</span> <span class="' + cls + '">' + msg + '</span></div>' + area.innerHTML;
}

async function fetchJSON(url, opts) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  return res.json();
}

async function refreshStats() {
  const { data } = await fetchJSON(API + '/stats');
  const grid = document.getElementById('stats-grid');
  grid.innerHTML = [
    { label: 'Total Passengers', value: data.totalPassengers, cls: '' },
    { label: 'Waiting', value: data.waitingPassengers, cls: 'warning' },
    { label: 'Active Rides', value: data.activeRides, cls: 'accent' },
    { label: 'Forming', value: data.formingRides, cls: '' },
    { label: 'Completed', value: data.completedRides, cls: 'success' },
    { label: 'Available Cabs', value: data.availableCabs, cls: 'accent' },
    { label: 'Cancellations', value: data.totalCancellations, cls: '' },
  ].map(function(s) { return '<div class="stat-card ' + s.cls + '"><div class="stat-label">' + s.label + '</div><div class="stat-value">' + s.value + '</div></div>'; }).join('');

  const { data: surge } = await fetchJSON(API + '/pricing/surge');
  document.getElementById('surge-value').textContent = surge.surgeMultiplier + 'x';
}

var NAMES = ['Aarav','Priya','Rohan','Ananya','Vivek','Neha','Karan','Divya','Arjun','Meera','Rahul','Sneha','Aditya','Pooja','Nikhil','Sakshi','Manish','Ritu','Suresh','Kavita'];
var AIRPORT = { lat: 23.0725, lng: 72.6267 };
var CITY_AREAS = [
  { name: 'SG Highway', lat: 23.0300, lng: 72.5100 },
  { name: 'Navrangpura', lat: 23.0350, lng: 72.5600 },
  { name: 'Vastrapur', lat: 23.0350, lng: 72.5250 },
  { name: 'Satellite', lat: 23.0150, lng: 72.5150 },
  { name: 'Paldi', lat: 23.0100, lng: 72.5700 },
  { name: 'Maninagar', lat: 23.0000, lng: 72.6000 },
  { name: 'Chandkheda', lat: 23.1100, lng: 72.5800 },
  { name: 'Bopal', lat: 22.9800, lng: 72.4700 },
];

function randomPassenger() {
  var name = NAMES[Math.floor(Math.random() * NAMES.length)];
  var phone = '98' + Math.floor(10000000 + Math.random() * 90000000);
  var toAirport = Math.random() > 0.5;
  var area = CITY_AREAS[Math.floor(Math.random() * CITY_AREAS.length)];
  var jitter = function() { return (Math.random() - 0.5) * 0.02; };
  return {
    name: name,
    phone: String(phone),
    pickupLat: toAirport ? area.lat + jitter() : AIRPORT.lat + jitter(),
    pickupLng: toAirport ? area.lng + jitter() : AIRPORT.lng + jitter(),
    dropLat: toAirport ? AIRPORT.lat + jitter() : area.lat + jitter(),
    dropLng: toAirport ? AIRPORT.lng + jitter() : area.lng + jitter(),
    luggage: Math.floor(Math.random() * 3) + 1,
    maxDetourKm: Math.floor(Math.random() * 5) + 3,
  };
}

async function addRandomPassengers(count) {
  log('Adding ' + count + ' passengers...');
  var promises = [];
  for (var i = 0; i < count; i++) {
    promises.push(fetchJSON(API + '/passengers', {
      method: 'POST',
      body: JSON.stringify(randomPassenger()),
    }));
  }
  await Promise.all(promises);
  log(count + ' passengers added', 'success');
  loadPassengers();
  refreshStats();
}

async function triggerPooling() {
  log('Running pooling algorithm...');
  var start = performance.now();
  var result = await fetchJSON(API + '/pool', { method: 'POST' });
  var elapsed = Math.round(performance.now() - start);
  if (result.success) {
    var d = result.data;
    log('Pooling complete: ' + d.totalRides + ' rides, ' + d.totalGrouped + ' passengers grouped (' + result.latencyMs + 'ms server / ' + elapsed + 'ms total)', 'success');
  } else {
    log('Pooling failed: ' + result.error, 'error');
  }
  loadPassengers();
  loadRides();
  refreshStats();
}

async function loadPassengers(status) {
  var url = status ? API + '/passengers?status=' + status : API + '/passengers';
  var resp = await fetchJSON(url);
  var data = resp.data;
  var tbody = document.getElementById('passengers-body');
  if (!data || data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">No passengers found</td></tr>';
    return;
  }
  tbody.innerHTML = data.slice(0, 50).map(function(p) {
    var cancelBtn = (p.status === 'waiting' || p.status === 'assigned')
      ? '<button class="danger" style="padding:4px 12px;font-size:0.75rem;" onclick="cancelPassenger(\\'' + p.id + '\\')">Cancel</button>'
      : '—';
    return '<tr>' +
      '<td><strong>' + p.name + '</strong><br><span class="text-sm text-muted mono">' + p.id.slice(0,8) + '</span></td>' +
      '<td class="mono">' + p.phone + '</td>' +
      '<td>' + p.luggage + ' bag' + (p.luggage > 1 ? 's' : '') + '</td>' +
      '<td>' + p.maxDetourKm + ' km</td>' +
      '<td><span class="badge ' + p.status + '">' + p.status + '</span></td>' +
      '<td>' + cancelBtn + '</td></tr>';
  }).join('');
}

async function loadRides() {
  var assigned = await fetchJSON(API + '/passengers?status=assigned');
  var rideIds = new Set((assigned.data || []).map(function(p) { return p.rideId; }).filter(Boolean));
  var inRide = await fetchJSON(API + '/passengers?status=in_ride');
  (inRide.data || []).forEach(function(p) { if (p.rideId) rideIds.add(p.rideId); });

  var tbody = document.getElementById('rides-body');
  if (rideIds.size === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">No active rides</td></tr>';
    return;
  }

  var rows = [];
  for (var rideId of rideIds) {
    var resp = await fetchJSON(API + '/rides/' + rideId);
    var ride = resp.data;
    if (!ride) continue;
    var passengers = (ride.passengerDetails || []).map(function(p) { return p.name; }).join(', ');
    var prices = Object.values(ride.pricing || {}).map(function(p) { return '₹' + p.finalPrice; }).join(', ');
    var actions = '';
    if (ride.status === 'forming') actions = '<button style="padding:4px 12px;font-size:0.75rem;" onclick="startRide(\\'' + ride.id + '\\')">Start</button>';
    if (ride.status === 'active') actions = '<button style="padding:4px 12px;font-size:0.75rem;" onclick="completeRide(\\'' + ride.id + '\\')">Complete</button>';
    rows.push('<tr>' +
      '<td class="mono text-sm">' + ride.id.slice(0,8) + '</td>' +
      '<td>' + (ride.cab ? ride.cab.plate + ' <span class="badge">' + ride.cab.type + '</span>' : '—') + '</td>' +
      '<td>' + passengers + '<br><span class="text-sm text-muted">' + prices + '</span></td>' +
      '<td class="mono">' + ride.totalDistance + ' km</td>' +
      '<td><span class="badge ' + ride.status + '">' + ride.status + '</span></td>' +
      '<td>' + actions + '</td></tr>');
  }
  tbody.innerHTML = rows.join('') || '<tr><td colspan="6" class="empty">No active rides</td></tr>';
}

async function cancelPassenger(id) {
  var result = await fetchJSON(API + '/passengers/' + id + '/cancel', {
    method: 'POST', body: JSON.stringify({ reason: 'user_requested' }),
  });
  if (result.success) log('Passenger cancelled. Refund: ₹' + result.data.refundAmount, 'success');
  else log('Cancel failed: ' + result.error, 'error');
  loadPassengers(); loadRides(); refreshStats();
}

async function startRide(id) {
  await fetchJSON(API + '/rides/' + id + '/start', { method: 'PATCH' });
  log('Ride ' + id.slice(0,8) + ' started', 'success');
  loadRides(); refreshStats();
}

async function completeRide(id) {
  await fetchJSON(API + '/rides/' + id + '/complete', { method: 'PATCH' });
  log('Ride ' + id.slice(0,8) + ' completed', 'success');
  loadRides(); refreshStats();
}

refreshStats();
loadPassengers();
</script>
</body>
</html>`;
};