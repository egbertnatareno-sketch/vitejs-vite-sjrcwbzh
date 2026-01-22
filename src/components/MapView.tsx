import React, { useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";

type Job = {
  id: string;
  rigName?: string;
  jobName?: string;
  contractor?: string;
  engineer?: string;
  workOrder?: string;
  status?: string;
  lat?: number | null;
  lng?: number | null;
  locationText?: string;
  notes?: string;
};

export default function MapView({
  jobs,
  fullHeight = false,
}: {
  jobs: Job[];
  fullHeight?: boolean;
}) {
  const [satellite, setSatellite] = useState(true);
  const [labels, setLabels] = useState(true);

  const pins = useMemo(() => {
    return jobs.filter(
      (j) => typeof j.lat === "number" && typeof j.lng === "number"
    );
  }, [jobs]);

  const fallbackCenter: [number, number] = [29.7604, -95.3698]; // Houston
  const center: [number, number] =
    pins.length > 0
      ? [(pins[0].lat as number), (pins[0].lng as number)]
      : fallbackCenter;

  // ✅ KEY FIX: default height in regular view so map always shows
  const wrapperHeight = fullHeight ? "calc(100vh - 170px)" : 540;

  if (pins.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 14,
          background: "rgba(255,255,255,0.03)",
        }}
      >
        <div style={{ fontWeight: 800, marginBottom: 6 }}>Map</div>
        <div style={{ opacity: 0.85 }}>
          No jobs have Lat/Long yet. <br />
          Once you fill <b>lat</b> & <b>lng</b>, pins will show automatically.
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        height: wrapperHeight,
        width: "100%",
        borderRadius: 14,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.12)",
        position: "relative",
      }}
    >
      {/* ✅ Toggle Controls */}
      <div
        style={{
          position: "absolute",
          zIndex: 999,
          top: 12,
          right: 12,
          display: "flex",
          gap: 8,
        }}
      >
        <button className="pill" onClick={() => setSatellite((v) => !v)}>
          {satellite ? "Streets" : "Satellite"}
        </button>

        {satellite && (
          <button
            className="pill"
            onClick={() => setLabels((v) => !v)}
            style={{ opacity: labels ? 1 : 0.7 }}
          >
            {labels ? "Labels On" : "Labels Off"}
          </button>
        )}
      </div>

      <MapContainer
        center={center}
        zoom={9}
        style={{ height: "100%", width: "100%" }}
      >
        {/* ✅ BASE LAYER */}
        {satellite ? (
          <TileLayer
            attribution="Tiles © Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        ) : (
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        )}

        {/* ✅ LABELS OVERLAY */}
        {satellite && labels && (
          <TileLayer
            attribution="Labels © Esri"
            url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          />
        )}

        {/* ✅ PINS */}
        {pins.map((j) => (
          <Marker key={j.id} position={[j.lat as number, j.lng as number]}>
            <Popup>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>
                {j.jobName || "Job"}
              </div>
              <div>
                <b>Rig:</b> {j.rigName || "-"}
              </div>
              <div>
                <b>Contractor:</b> {j.contractor || "-"}
              </div>
              <div>
                <b>Engineer:</b> {j.engineer || "-"}
              </div>
              <div>
                <b>WO:</b> {j.workOrder || "-"}
              </div>
              <div>
                <b>Status:</b> {j.status || "-"}
              </div>

              <div style={{ marginTop: 8 }}>
                <a
                  href={`https://www.google.com/maps?q=${j.lat},${j.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Google Maps
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
