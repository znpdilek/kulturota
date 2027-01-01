// OSRM tabanlı rota servisi (FOSSGIS public sunucuları — ücretsiz, API key yok).
// "trip" ucu Gezgin Satıcı (TSP) problemini sunucu tarafında çözer:
// seçilen mekanlar için EN KISA ziyaret sırasını ve gerçek yol geometrisini döner.
//
// Modlar:
//   foot → yürüyüş  (routing.openstreetmap.de/routed-foot)
//   car  → araba    (routing.openstreetmap.de/routed-car)
//
// Not: Bu public sunucular adil kullanım ister; istekler kullanıcı etkileşimiyle
// (durak ekleme/çıkarma, mod değişimi) tetiklenir, sürekli poll edilmez.

const OSRM_BASE = {
  foot: 'https://routing.openstreetmap.de/routed-foot',
  car: 'https://routing.openstreetmap.de/routed-car',
};

/**
 * Seçilen duraklar için optimize edilmiş gezi rotası döner.
 *
 * @param {Array<[lat, lng]>} latlngs - durak koordinatları (seçim sırasıyla)
 * @param {'foot'|'car'} mode
 * @returns {Promise<{
 *   order: number[],            // girdi dizisine göre optimize sıra (index'ler)
 *   geometry: Array<[lat,lng]>, // yol çizgisi (Leaflet Polyline için)
 *   legs: Array<{distance: number, duration: number}>, // ardışık duraklar arası
 *   totalDistance: number,      // metre
 *   totalDuration: number,      // saniye
 * }>}
 */
export async function getOptimizedTrip(latlngs, mode = 'foot') {
  if (!Array.isArray(latlngs) || latlngs.length < 2) {
    throw new Error('En az 2 durak gerekli.');
  }
  const base = OSRM_BASE[mode] || OSRM_BASE.foot;
  // OSRM koordinatları lon,lat ister
  const coords = latlngs.map(([lat, lng]) => `${lng},${lat}`).join(';');
  const url =
    `${base}/trip/v1/driving/${coords}` +
    `?roundtrip=false&source=first&destination=any` +
    `&overview=full&geometries=geojson&steps=false`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM hatası: ${res.status}`);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.trips?.length) {
    throw new Error(data.message || 'Rota hesaplanamadı.');
  }

  const trip = data.trips[0];

  // waypoints[i].waypoint_index = girdideki i. durağın optimize sıradaki yeri.
  // Bizim istediğimiz tersi: sıradaki her pozisyon için girdi index'i.
  const order = new Array(latlngs.length);
  data.waypoints.forEach((wp, inputIndex) => {
    order[wp.waypoint_index] = inputIndex;
  });

  return {
    order,
    geometry: trip.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    legs: trip.legs.map((leg) => ({
      distance: leg.distance,
      duration: leg.duration,
    })),
    totalDistance: trip.distance,
    totalDuration: trip.duration,
  };
}

/**
 * SIRASI SABİT duraklar için yol geometrisi ve durak arası mesafeleri döner
 * (kayıtlı rotaları göstermek için; sıralama değiştirilmez).
 */
export async function getRouteAlongRoads(latlngs, mode = 'foot') {
  if (!Array.isArray(latlngs) || latlngs.length < 2) {
    throw new Error('En az 2 durak gerekli.');
  }
  const base = OSRM_BASE[mode] || OSRM_BASE.foot;
  const coords = latlngs.map(([lat, lng]) => `${lng},${lat}`).join(';');
  const url =
    `${base}/route/v1/driving/${coords}` +
    `?overview=full&geometries=geojson&steps=false`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM hatası: ${res.status}`);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(data.message || 'Rota hesaplanamadı.');
  }
  const route = data.routes[0];
  return {
    geometry: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    legs: route.legs.map((leg) => ({
      distance: leg.distance,
      duration: leg.duration,
    })),
    totalDistance: route.distance,
    totalDuration: route.duration,
  };
}

export const formatDistance = (meters) => {
  if (meters == null) return '';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};

export const formatDuration = (seconds) => {
  if (seconds == null) return '';
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} dk`;
  const h = Math.floor(mins / 60);
  return `${h} sa ${mins % 60} dk`;
};
