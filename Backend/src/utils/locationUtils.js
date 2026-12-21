const CLINIC_GEO_PRESETS = {
  "apollo clinic, andheri": {
    lat: 19.1364,
    lng: 72.8362,
    fullAddress: "Link Road, Andheri West, Mumbai, Maharashtra 400053",
  },
  "fortis hospital, andheri": {
    lat: 19.1245,
    lng: 72.852,
    fullAddress: "Veera Desai Road, Andheri West, Mumbai, Maharashtra 400058",
  },
  "kokilaben hospital, andheri": {
    lat: 19.131,
    lng: 72.8249,
    fullAddress: "Rao Saheb Achutrao Patwardhan Marg, Four Bungalows, Andheri West, Mumbai 400053",
  },
};

const LOCAL_AREA_COORDS = [
  { keywords: ["andheri west", "lokhandwala", "four bungalows", "versova"], lat: 19.1334, lng: 72.8266 },
  { keywords: ["andheri east", "chakala", "marol", "saki naka"], lat: 19.1136, lng: 72.8697 },
  { keywords: ["andheri"], lat: 19.1197, lng: 72.8464 },
  { keywords: ["bandra"], lat: 19.0596, lng: 72.8295 },
  { keywords: ["juhu"], lat: 19.1075, lng: 72.8263 },
  { keywords: ["powai"], lat: 19.1176, lng: 72.906 },
  { keywords: ["goregaon"], lat: 19.1663, lng: 72.8526 },
  { keywords: ["malad"], lat: 19.1874, lng: 72.8484 },
  { keywords: ["borivali"], lat: 19.2307, lng: 72.8567 },
  { keywords: ["dadar"], lat: 19.0178, lng: 72.8478 },
  { keywords: ["worli", "lower parel"], lat: 19.0005, lng: 72.8243 },
  { keywords: ["thane"], lat: 19.2183, lng: 72.9781 },
  { keywords: ["navi mumbai", "vashi"], lat: 19.0745, lng: 72.9978 },
  { keywords: ["pune", "kothrud", "shivajinagar", "wellness street"], lat: 18.5204, lng: 73.8567 },
  { keywords: ["mumbai"], lat: 19.076, lng: 72.8777 },
];

// Technology: JavaScript Geospatial Helper (Attaches coordinates and full clinic address)
export function enrichDoctorLocation(doc) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  const key = (obj.clinic || "").trim().toLowerCase();
  const preset = CLINIC_GEO_PRESETS[key];

  if (preset) {
    if (!obj.coordinates?.lat || !obj.coordinates?.lng || (obj.coordinates.lat === 19.1364 && key !== "apollo clinic, andheri")) {
      obj.coordinates = { lat: preset.lat, lng: preset.lng };
    }
    if (!obj.fullAddress) {
      obj.fullAddress = preset.fullAddress;
    }
  } else {
    obj.coordinates = obj.coordinates?.lat && obj.coordinates?.lng
      ? obj.coordinates
      : { lat: 19.1197, lng: 72.8464 };
    obj.fullAddress = obj.fullAddress || [obj.clinic, obj.city].filter(Boolean).join(", ");
  }

  return obj;
}

// Computes straight-line distance in kilometers between two latitude/longitude coordinates.
export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

// Technology: JavaScript Fetch API & OpenStreetMap Nominatim Geocoder (With local fallback)
export async function geocodeAddressSafe(address = "") {
  const trimmed = String(address || "").trim();
  if (!trimmed) {
    return { lat: 19.1197, lng: 72.8464, label: "Andheri, Mumbai", source: "fallback" };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "VitaBridge-Healthcare-Platform/1.0",
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        return {
          lat: Number(results[0].lat),
          lng: Number(results[0].lon),
          label: results[0].display_name || trimmed,
          source: "nominatim",
        };
      }
    }
  } catch {
    // Fall back safely to local landmark lookup below
  }

  const lower = trimmed.toLowerCase();
  const matched = LOCAL_AREA_COORDS.find((area) =>
    area.keywords.some((kw) => lower.includes(kw))
  );
  if (matched) {
    return { lat: matched.lat, lng: matched.lng, label: trimmed, source: "local-lookup" };
  }

  return { lat: 19.1197, lng: 72.8464, label: trimmed, source: "fallback" };
}

// Technology: JavaScript Fetch API & OSRM Public Routing Engine (Driving distance & route points)
export async function getRouteAndDistanceSafe(origin, destination) {
  const straightKm = haversineKm(origin.lat, origin.lng, destination.lat, destination.lng);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const route = json?.routes?.[0];
      if (route?.distance !== undefined) {
        const roadKm = Number((route.distance / 1000).toFixed(2));
        const durationMin = Math.max(1, Math.round((route.duration || 0) / 60));
        const coords = Array.isArray(route.geometry?.coordinates)
          ? route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
          : [
              [origin.lat, origin.lng],
              [destination.lat, destination.lng],
            ];
        return {
          distanceKm: roadKm,
          durationMin,
          routeCoords: coords,
          routeSource: "osrm",
        };
      }
    }
  } catch {
    // Fallback to Haversine below
  }

  const estimatedRoadKm = Number((straightKm * 1.25).toFixed(2));
  const durationMin = Math.max(3, Math.round((estimatedRoadKm / 24) * 60));
  return {
    distanceKm: estimatedRoadKm,
    durationMin,
    routeCoords: [
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
    ],
    routeSource: "haversine",
  };
}
