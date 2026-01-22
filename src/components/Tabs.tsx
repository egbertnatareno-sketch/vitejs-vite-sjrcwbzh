import React from "react";

export type TabKey = "schedule" | "import" | "map";

export default function Tabs({
  active,
  onChange,
}: {
  active: TabKey;
  onChange: (t: TabKey) => void;
}) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <button
        className="pill"
        style={{ opacity: active === "schedule" ? 1 : 0.7 }}
        onClick={() => onChange("schedule")}
      >
        Schedule
      </button>

      <button
        className="pill"
        style={{ opacity: active === "import" ? 1 : 0.7 }}
        onClick={() => onChange("import")}
      >
        Import Excel
      </button>

      <button
        className="pill"
        style={{ opacity: active === "map" ? 1 : 0.7 }}
        onClick={() => onChange("map")}
      >
        Map
      </button>
    </div>
  );
}
