const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversine(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// console.log(haversine(23.03, 72.51, 23.07, 72.63));

// Time: O(n²) where n = number of stops
// For 8 stops, that's 64 operations. Basically instant.
function optimizeRoute(stops) {
  if (stops.length <= 2) return stops;

  const visited = new Set();
  const route = [stops[0]];
  visited.add(0);

  for (let i = 1; i < stops.length; i++) {
    let nearest = -1;
    let minDist = Infinity;

    for (let j = 0; j < stops.length; j++) {
      if (visited.has(j)) continue;
      const last = route[route.length - 1];
      const dist = haversine(last.lat, last.lng, stops[j].lat, stops[j].lng);
      if (dist < minDist) {
        minDist = dist;
        nearest = j;
      }
    }

    if (nearest !== -1) {
      visited.add(nearest);
      route.push(stops[nearest]);
    }
  }

  return route;
}

function totalRouteDistance(stops) {
  let total = 0;
  for (let i = 1; i < stops.length; i++) {
    total += haversine(stops[i-1].lat, stops[i-1].lng, stops[i].lat, stops[i].lng);
  }
  return Math.round(total * 100) / 100;
}

module.exports = { haversine, optimizeRoute, totalRouteDistance };