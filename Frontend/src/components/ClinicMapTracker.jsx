import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Crosshair,
  ExternalLink,
  MapPin,
  Navigation,
  Route,
} from "lucide-react";
import { api } from "../services/api";

class MapErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: "1.25rem",
            borderRadius: 14,
            background: "#f1f7fb",
            border: "1px solid #d5e3ef",
            color: "#0C2454",
            fontSize: "0.85rem",
          }}
        >
          <strong>Clinic Location:</strong> {this.props.fallbackAddress || "Mumbai, Maharashtra"}
        </div>
      );
    }
    return this.props.children;
  }
}

function ClinicMapInner({
  doctors = [],
  selectedDoctor = null,
  onSelectDoctor,
  onNearbyDoctorsFound,
  patientAddressDefault = "",
  compact = false,
  height = 300,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [patientAddress, setPatientAddress] = useState(patientAddressDefault);
  const [radiusKm, setRadiusKm] = useState("0");
  const [trackingInfo, setTrackingInfo] = useState(null);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const [geoNote, setGeoNote] = useState("");

  useEffect(() => {
    if (patientAddressDefault && !patientAddress) {
      setPatientAddress(patientAddressDefault);
    }
  }, [patientAddressDefault]);

  const activeDoc = selectedDoctor || doctors[0] || null;
  const clinicLat = activeDoc?.coordinates?.lat || 19.1364;
  const clinicLng = activeDoc?.coordinates?.lng || 72.8362;
  const clinicAddress =
    activeDoc?.fullAddress ||
    [activeDoc?.clinic, activeDoc?.city].filter(Boolean).join(", ") ||
    "Apollo Clinic, Andheri, Mumbai";

  // Initialize Leaflet map safely once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    try {
      const map = L.map(mapContainerRef.current, {
        center: [clinicLat, clinicLng],
        zoom: compact ? 14 : 13,
        zoomControl: true,
        attributionControl: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      setTimeout(() => {
        try {
          map.invalidateSize();
        } catch {
          // ignore
        }
      }, 150);
    } catch {
      // Map initialization protected
    }

    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // ignore
        }
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Re-render markers and route polyline whenever doctors, activeDoc, or trackingInfo changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    try {
      group.clearLayers();
      const boundsPoints = [];

      const docList = compact && activeDoc ? [activeDoc] : doctors.length ? doctors : activeDoc ? [activeDoc] : [];
      docList.forEach((doc) => {
        const lat = doc.coordinates?.lat || 19.1364;
        const lng = doc.coordinates?.lng || 72.8362;
        const isSelected = activeDoc?._id ? activeDoc._id === doc._id : doc.name === activeDoc?.name;

        const clinicIcon = L.divIcon({
          className: "vb-osm-pin",
          html: `<div style="width:${isSelected ? 34 : 26}px;height:${isSelected ? 34 : 26}px;border-radius:50%;background:${isSelected ? "#075b67" : "#0e8e96"};color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;box-shadow:0 4px 12px rgba(12,36,84,0.32);">+</div>`,
          iconSize: [isSelected ? 34 : 26, isSelected ? 34 : 26],
          iconAnchor: [isSelected ? 17 : 13, isSelected ? 17 : 13],
        });

        const marker = L.marker([lat, lng], { icon: clinicIcon }).addTo(group);
        const addr = doc.fullAddress || [doc.clinic, doc.city].filter(Boolean).join(", ");
        marker.bindPopup(
          `<div style="font-family:Inter,sans-serif;min-width:150px;"><strong>${doc.name}</strong><br/><span style="color:#0b848c;font-size:12px;">${doc.clinic || ""}</span><br/><span style="color:#526a88;font-size:11px;">${addr}</span></div>`
        );
        if (onSelectDoctor) {
          marker.on("click", () => onSelectDoctor(doc));
        }
        boundsPoints.push([lat, lng]);
      });

      if (trackingInfo?.origin) {
        const oLat = trackingInfo.origin.lat;
        const oLng = trackingInfo.origin.lng;
        const patientIcon = L.divIcon({
          className: "vb-osm-patient-pin",
          html: `<div style="width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 5px rgba(37,99,235,0.22);"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        L.marker([oLat, oLng], { icon: patientIcon })
          .addTo(group)
          .bindPopup(`<strong>Your Location</strong><br/>${trackingInfo.origin.label || ""}`);
        boundsPoints.push([oLat, oLng]);

        if (Array.isArray(trackingInfo.routeCoords) && trackingInfo.routeCoords.length >= 2) {
          L.polyline(trackingInfo.routeCoords, {
            color: "#0b848c",
            weight: 4,
            opacity: 0.85,
            dashArray: trackingInfo.routeSource === "osrm" ? undefined : "7 6",
          }).addTo(group);
        }
      }

      if (boundsPoints.length >= 2) {
        map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], compact ? 14 : 13, { animate: true });
      }
    } catch {
      // Safe fallback
    }
  }, [doctors, activeDoc?._id, activeDoc?.name, clinicLat, clinicLng, trackingInfo, compact]);

  async function runDistanceTrack(overrides = {}) {
    if (!activeDoc) return;
    setTrackingBusy(true);
    setGeoNote("");
    try {
      const res = await api.trackClinicDistance({
        patientAddress: overrides.patientAddress ?? patientAddress,
        patientLat: overrides.patientLat ?? null,
        patientLng: overrides.patientLng ?? null,
        doctorId: activeDoc._id || "",
        doctorName: activeDoc.name,
      });
      setTrackingInfo(res.data || null);
    } catch {
      setGeoNote("Could not reach routing service; showing clinic coordinates.");
    } finally {
      setTrackingBusy(false);
    }
  }

  // Recompute distance automatically if active doctor changes while tracking is active
  useEffect(() => {
    if (trackingInfo && activeDoc) {
      runDistanceTrack();
    }
  }, [activeDoc?._id, activeDoc?.name]);

  async function runNearbyDoctorsSearch(overrides = {}) {
    setNearbyBusy(true);
    setGeoNote("");
    try {
      const res = await api.findNearbyDoctorsFromMap({
        patientAddress: overrides.patientAddress ?? (patientAddress || "Andheri, Mumbai"),
        patientLat: overrides.patientLat ?? null,
        patientLng: overrides.patientLng ?? null,
        radiusKm: Number(overrides.radiusKm ?? radiusKm) || 0,
      });
      const payload = res.data || {};
      if (payload.origin) {
        setTrackingInfo((prev) => ({
          ...(prev || {}),
          origin: payload.origin,
          routeCoords: prev?.routeCoords || [],
        }));
      }
      if (Array.isArray(payload.doctors)) {
        onNearbyDoctorsFound?.(payload.doctors, payload.origin);
        if (payload.doctors[0] && onSelectDoctor) {
          onSelectDoctor(payload.doctors[0]);
        }
        setGeoNote(
          `Found ${payload.doctors.length} nearby doctor${payload.doctors.length === 1 ? "" : "s"} sorted by distance from ${payload.origin?.label || "your location"}.`
        );
      }
    } catch {
      setGeoNote("Could not search nearby doctors; showing default list.");
    } finally {
      setNearbyBusy(false);
    }
  }

  function handleUseGps() {
    if (!navigator?.geolocation) {
      setGeoNote("GPS not supported in this browser — enter your address above.");
      return;
    }
    setTrackingBusy(true);
    setGeoNote("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setPatientAddress(`Current GPS (${lat}, ${lng})`);
        runDistanceTrack({
          patientAddress: "Your Current GPS Location",
          patientLat: lat,
          patientLng: lng,
        });
        if (!compact && onNearbyDoctorsFound) {
          runNearbyDoctorsSearch({
            patientAddress: "Your Current GPS Location",
            patientLat: lat,
            patientLng: lng,
          });
        }
      },
      () => {
        setTrackingBusy(false);
        setGeoNote("Location permission denied. Type your address to track distance.");
      },
      { timeout: 6000 }
    );
  }

  const osmDirectionsUrl = trackingInfo?.origin
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${trackingInfo.origin.lat}%2C${trackingInfo.origin.lng}%3B${clinicLat}%2C${clinicLng}`
    : `https://www.openstreetmap.org/?mlat=${clinicLat}&mlon=${clinicLng}#map=15/${clinicLat}/${clinicLng}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
      {/* Patient Address -> Clinic Distance Tracker Bar */}
      <div
        style={{
          display: "flex",
          gap: "0.45rem",
          flexWrap: "wrap",
          alignItems: "center",
          background: "#f8fcff",
          border: "1px solid #d5e3ef",
          borderRadius: 12,
          padding: "0.5rem 0.65rem",
        }}
      >
        <MapPin size={16} color="#2563eb" style={{ flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Enter your address (e.g. Andheri East, Mumbai)..."
          value={patientAddress}
          onChange={(e) => setPatientAddress(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              runDistanceTrack();
            }
          }}
          style={{
            flex: 1,
            minWidth: 160,
            border: "none",
            outline: "none",
            background: "transparent",
            fontSize: "0.83rem",
            color: "#0C2454",
          }}
        />
        <button
          type="button"
          onClick={handleUseGps}
          title="Use GPS location"
          className="vb-btn-outline-rect"
          style={{ padding: "0.35rem 0.6rem", fontSize: "0.76rem" }}
        >
          <Crosshair size={13} color="#0b848c" /> GPS
        </button>
        <button
          type="button"
          onClick={() => runDistanceTrack()}
          disabled={trackingBusy}
          className="vb-btn-primary-rect"
          style={{ padding: "0.38rem 0.78rem", fontSize: "0.78rem" }}
        >
          <Route size={13} /> {trackingBusy ? "Tracking..." : "Track Distance"}
        </button>
      </div>

      {!compact && onNearbyDoctorsFound && (
        <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
          <select
            value={radiusKm}
            onChange={(e) => setRadiusKm(e.target.value)}
            style={{
              border: "1px solid #cbdbe8",
              borderRadius: 9,
              padding: "0.36rem 0.65rem",
              fontSize: "0.78rem",
              background: "#fff",
              color: "#0C2454",
            }}
          >
            <option value="0">All Distances</option>
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
            <option value="20">Within 20 km</option>
          </select>
          <button
            type="button"
            disabled={nearbyBusy}
            onClick={() => runNearbyDoctorsSearch()}
            className="vb-btn-outline-rect"
            style={{ fontSize: "0.78rem", padding: "0.36rem 0.75rem", color: "#075b67", borderColor: "#99dfe3", background: "#eef8fc" }}
          >
            <MapPin size={13} color="#0b848c" />
            {nearbyBusy ? "Finding Nearby..." : "Find Nearby Doctors on Map"}
          </button>
        </div>
      )}

      {geoNote && (
        <div style={{ fontSize: "0.76rem", color: "#075b67", fontWeight: 600, paddingLeft: 2 }}>{geoNote}</div>
      )}

      {/* Interactive OpenStreetMap Canvas */}
      <div
        style={{
          position: "relative",
          borderRadius: 14,
          overflow: "hidden",
          border: "1px solid #d5e3ef",
          height,
          background: "#e9f3fa",
        }}
      >
        <div ref={mapContainerRef} style={{ width: "100%", height: "100%", zIndex: 1 }} />
      </div>

      {/* Distance & Clinic Summary Footer */}
      <div
        style={{
          background: "#f4fafd",
          border: "1px solid #d8e6f2",
          borderRadius: 12,
          padding: "0.65rem 0.85rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.65rem",
          fontSize: "0.82rem",
        }}
      >
        <div>
          <div style={{ fontWeight: 700, color: "#0C2454" }}>
            {activeDoc?.name || "Clinic"} ·{" "}
            <span style={{ color: "#0b848c" }}>
              {trackingInfo
                ? `${trackingInfo.distanceKm} km (~${trackingInfo.durationMin} min drive)`
                : `${activeDoc?.distanceKm || 2.1} km away`}
            </span>
          </div>
          <div style={{ fontSize: "0.76rem", color: "#526a88" }}>{clinicAddress}</div>
        </div>
        <a
          href={osmDirectionsUrl}
          target="_blank"
          rel="noreferrer"
          className="vb-btn-outline-rect"
          style={{ fontSize: "0.77rem", padding: "0.38rem 0.72rem" }}
        >
          <Navigation size={13} color="#0b848c" /> Directions <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}

export function ClinicMapTracker(props) {
  const activeDoc = props.selectedDoctor || props.doctors?.[0];
  const fallbackAddress =
    activeDoc?.fullAddress || [activeDoc?.clinic, activeDoc?.city].filter(Boolean).join(", ");
  return (
    <MapErrorBoundary fallbackAddress={fallbackAddress}>
      <ClinicMapInner {...props} />
    </MapErrorBoundary>
  );
}
