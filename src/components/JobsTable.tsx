import React from "react";
import { Job } from "../types";

export default function JobsTable({
  jobs,
  conflicts,
  onOpen,
  onSelect,
  selectedJobId,
}: {
  jobs: Job[];
  conflicts: Set<string>;
  onOpen: (job: Job) => void;
  onSelect?: (jobId: string) => void;
  selectedJobId?: string | null;
}) {
  function fmtDate(ts: any) {
    if (!ts?.toMillis) return "";
    try {
      return new Date(ts.toMillis()).toISOString().slice(0, 10);
    } catch {
      return "";
    }
  }

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Rig</th>
          <th>Job</th>
          <th>Contractor</th>
          <th>Engineer</th>
          <th>WO</th>
          <th>Start</th>
          <th>End</th>
          <th>Dur</th>
          <th>Days</th>
          <th>Status</th>
          <th>Scope</th>
          <th>Water</th>
          <th>Test Hole</th>
          <th>Location</th>
          <th>Notes</th>
        </tr>
      </thead>

      <tbody>
        {jobs.map((j) => {
          const isConflict = conflicts.has(j.id);
          const isSelected = selectedJobId === j.id;

          return (
            <tr
              key={j.id}
              className={[
                "row",
                isConflict ? "rowConflict" : "",
                isSelected ? "rowSelected" : "",
              ].join(" ")}
              onClick={() => {
                onSelect?.(j.id);
                onOpen(j);
              }}
            >
              <td>{j.rigName || j.rigId || "-"}</td>
              <td>{j.jobName || "-"}</td>
              <td>{j.contractor || "-"}</td>
              <td>{j.engineer || "-"}</td>
              <td>{j.workOrder || "-"}</td>
              <td>{fmtDate(j.startDate)}</td>
              <td>{fmtDate(j.endDate)}</td>
              <td>{j.duration ?? ""}</td>
              <td>{j.daysOnJob ?? ""}</td>
              <td>
                <span className="pill">{j.status || "-"}</span>
              </td>
              <td>{j.scope || ""}</td>
              <td>{j.waterSamples ?? ""}</td>
              <td>{j.testHoleDepth ?? ""}</td>
              <td>
                {j.lat && j.lng ? (
                  <a
                    href={`https://www.google.com/maps?q=${j.lat},${j.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Map link
                  </a>
                ) : (
                  j.locationText || ""
                )}
              </td>
              <td className="notesCell">{j.notes || ""}</td>
            </tr>
          );
        })}

        {jobs.length === 0 && (
          <tr>
            <td colSpan={15} style={{ padding: 16, opacity: 0.7 }}>
              No jobs match your filters.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
