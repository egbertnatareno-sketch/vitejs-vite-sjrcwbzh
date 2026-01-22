import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  doc,
  writeBatch,
} from "firebase/firestore";
import * as XLSX from "xlsx";

import { db } from "./firebase";
import { Filters, Job, JobStatus } from "./types";

import FiltersBar from "./components/FiltersBar";
import JobsTable from "./components/JobsTable";
import JobDrawer from "./components/JobDrawer";
import ImportExcel from "./components/ImportExcel";
import Tabs, { TabKey } from "./components/Tabs";
import AddJobModal from "./components/AddJobModal";
import MapView from "./components/MapView";

import { computeConflicts } from "./utils/overlap";

const DEFAULT_FILTERS: Filters = {
  rigs: [],
  statuses: [],
  contractor: "",
  engineer: "",
  search: "",
};

function includesCI(hay: string, needle: string) {
  return hay.toLowerCase().includes(needle.toLowerCase());
}

function safeMs(j: Job, which: "start" | "end") {
  const ts = which === "start" ? j.startDate : j.endDate;
  return ts?.toMillis ? ts.toMillis() : 0;
}

// ✅ Defines what counts as the "same job" (duplicate key)
function dedupeKey(j: Job) {
  const rig = (j.rigId || "").trim();
  const job = (j.jobName || "").trim();
  const wo = (j.workOrder || "").trim();
  const start = safeMs(j, "start");
  const end = safeMs(j, "end");

  if (!rig || !job || !start) return ""; // ignore incomplete rows
  return `${rig}||${job}||${wo}||${start}||${end}`;
}

export default function App() {
  const [tab, setTab] = useState<TabKey>("schedule");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [openJob, setOpenJob] = useState<Job | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // ✅ Selected job (sync Schedule ↔ Map)
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // ✅ CSS Full Screen
  const [fullScreen, setFullScreen] = useState(false);

  // ✅ True Fullscreen
  const containerRef = useRef<HTMLDivElement>(null);
  const [trueFs, setTrueFs] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "jobs"), orderBy("startDate", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      })) as Job[];
      setJobs(rows);
    });
    return () => unsub();
  }, []);

  // ✅ Sync CSS fullscreen with true fullscreen changes
  useEffect(() => {
    const handler = () => {
      const isFs = !!document.fullscreenElement;
      setTrueFs(isFs);
      setFullScreen(isFs);
    };

    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  async function toggleTrueFullscreen() {
    try {
      if (!document.fullscreenElement) {
        setFullScreen(true);
        await (containerRef.current?.requestFullscreen?.() ||
          document.documentElement.requestFullscreen());
      } else {
        await document.exitFullscreen();
      }
    } catch (e) {
      console.error(e);
      alert("True fullscreen was blocked by the browser.");
    }
  }

  const filtered = useMemo(() => {
    const f = filters;

    return jobs.filter((j) => {
      if (f.rigs.length && !f.rigs.includes(j.rigId)) return false;
      if (f.statuses.length && !f.statuses.includes(j.status as JobStatus))
        return false;
      if (f.contractor && j.contractor !== f.contractor) return false;
      if (f.engineer && j.engineer !== f.engineer) return false;

      if (f.from && j.startDate?.toMillis() < f.from.getTime()) return false;
      if (f.to && j.startDate?.toMillis() > f.to.getTime() + 86400000)
        return false;

      if (f.search) {
        const s = f.search.trim();
        const blob = [
          j.jobName,
          j.workOrder,
          j.contractor,
          j.engineer,
          j.notes,
          j.locationText,
        ]
          .filter(Boolean)
          .join(" • ");
        if (!includesCI(blob, s)) return false;
      }

      return true;
    });
  }, [jobs, filters]);

  const conflicts = useMemo(() => computeConflicts(filtered), [filtered]);

  const kpi = useMemo(() => {
    const total = filtered.length;
    const byStatus: Record<string, number> = {};
    for (const j of filtered) {
      byStatus[j.status] = (byStatus[j.status] || 0) + 1;
    }
    return { total, byStatus };
  }, [filtered]);

  const dupes = useMemo(() => {
    const seen = new Map<string, string>();
    const out: Job[] = [];

    for (const j of jobs) {
      const key = dedupeKey(j);
      if (!key) continue;

      if (!seen.has(key)) {
        seen.set(key, j.id);
      } else {
        out.push(j);
      }
    }

    return out;
  }, [jobs]);

  function exportToExcel(rows: Job[]) {
    if (!rows.length) {
      alert("No rows to export (your filters may be too tight).");
      return;
    }

    const data = rows.map((j) => ({
      Rig: j.rigName || "",
      Job: j.jobName || "",
      Contractor: j.contractor || "",
      Engineer: j.engineer || "",
      "Work Order": j.workOrder || "",
      Status: j.status || "",
      "Start Date": j.startDate
        ? new Date(j.startDate.toMillis()).toLocaleDateString()
        : "",
      "End Date": j.endDate
        ? new Date(j.endDate.toMillis()).toLocaleDateString()
        : "",
      Duration: j.duration ?? "",
      "Days on Job": j.daysOnJob ?? "",
      Scope: j.scope || "",
      "Water Samples": j.waterSamples ?? "",
      "Test Hole Depth": j.testHoleDepth ?? "",
      "Location Text": j.locationText || "",
      Notes: j.notes || "",
      Lat: j.lat ?? "",
      Lng: j.lng ?? "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Rig Schedule");

    const fileName = `Rig_Schedule_Export_${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

    XLSX.writeFile(workbook, fileName);
  }

  async function cleanDuplicates() {
    if (dupes.length === 0) {
      alert("No duplicates found.");
      return;
    }

    const ok = confirm(
      `This will DELETE ${dupes.length} duplicate job(s) from Firestore.\n\nContinue?`
    );
    if (!ok) return;

    try {
      const chunkSize = 450;
      let deleted = 0;

      for (let i = 0; i < dupes.length; i += chunkSize) {
        const chunk = dupes.slice(i, i + chunkSize);
        const batch = writeBatch(db);

        for (const j of chunk) {
          batch.delete(doc(db, "jobs", j.id));
        }

        await batch.commit();
        deleted += chunk.length;
      }

      alert(`✅ Deleted ${deleted} duplicate job(s).`);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to clean duplicates. Check console for details.");
    }
  }

  return (
    <div
      ref={containerRef}
      className={`container ${fullScreen ? "fullscreen" : ""}`}
    >
      <div className="header">
        <div>
          <div className="h1">Rig Schedule (Internal)</div>
          <div className="small">
            Multi-rig scheduling dashboard • Firestore-backed • Click rows to edit
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Tabs active={tab} onChange={setTab} />

          <button className="pill" onClick={() => setAddOpen(true)}>
            Add Job
          </button>

          <button className="pill" onClick={() => exportToExcel(filtered)}>
            Export Excel
          </button>

          <button className="pill" onClick={() => setFullScreen((v) => !v)}>
            {fullScreen ? "Exit Full Screen" : "Full Screen"}
          </button>

          <button className="pill" onClick={toggleTrueFullscreen}>
            {trueFs ? "Exit True Fullscreen" : "True Fullscreen"}
          </button>

          <button
            className="pill"
            onClick={cleanDuplicates}
            style={{
              borderColor: dupes.length ? "var(--bad)" : undefined,
              color: dupes.length ? "var(--bad)" : undefined,
              opacity: dupes.length ? 1 : 0.6,
            }}
            title={
              dupes.length
                ? `${dupes.length} duplicate(s) detected`
                : "No duplicates detected"
            }
          >
            Clean Duplicates{dupes.length ? ` (${dupes.length})` : ""}
          </button>
        </div>
      </div>

      <div className="page">
        {/* ✅ SCHEDULE TAB */}
        {tab === "schedule" && (
          <>
            <div className="kpi" style={{ marginBottom: 12 }}>
              <span className="pill">Jobs: {kpi.total}</span>

              {Object.entries(kpi.byStatus).map(([s, n]) => (
                <span key={s} className="pill">
                  {s}: {n}
                </span>
              ))}

              {conflicts.size > 0 && (
                <span className="pill" style={{ color: "var(--bad)" }}>
                  Conflicts: {conflicts.size}
                </span>
              )}
            </div>

            <FiltersBar jobs={jobs} filters={filters} setFilters={setFilters} />

            <div className="tableWrap">
              <JobsTable
                jobs={filtered}
                conflicts={conflicts}
                selectedJobId={selectedJobId}
                onOpen={(job) => {
                  setSelectedJobId(job.id);
                  setOpenJob(job);
                }}
                onSelect={(jobId) => {
                  setSelectedJobId(jobId);
                }}
              />
            </div>

            <JobDrawer job={openJob} onClose={() => setOpenJob(null)} />
          </>
        )}

        {/* ✅ IMPORT TAB */}
        {tab === "import" && <ImportExcel />}

        {/* ✅ MAP TAB */}
{tab === "map" && (
  <div className="mapWrap">
    <MapView jobs={filtered as any} fullHeight={fullScreen} />
  </div>
)}

      </div>

      <AddJobModal isOpen={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
