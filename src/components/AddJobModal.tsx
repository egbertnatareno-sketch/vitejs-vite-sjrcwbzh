// src/components/AddJobModal.tsx
import React, { useMemo, useState } from "react";
import { addDoc, collection, Timestamp } from "firebase/firestore";
import { db } from "../firebase";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
};

const STATUSES = ["Planned", "Active", "Standby", "Complete", "Cancelled"] as const;

function daysBetween(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const ms = e.getTime() - s.getTime();
  if (Number.isNaN(ms)) return 0;
  return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)) + 1);
}

export default function AddJobModal({ isOpen, onClose, onCreated }: Props) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    rigName: "",
    jobName: "",
    contractor: "",
    engineer: "",
    workOrder: "",
    status: "Planned",
    startDate: "",
    endDate: "",
    duration: "",
    daysOnJob: "0",
    scope: "",
    waterSamples: "",
    testHoleDepth: "",
    notes: "",
    locationText: "",
  });

  const autoDuration = useMemo(() => {
    if (!form.startDate || !form.endDate) return 0;
    return daysBetween(form.startDate, form.endDate);
  }, [form.startDate, form.endDate]);

  if (!isOpen) return null;

  const update = (key: keyof typeof form, val: string) =>
    setForm((p) => ({ ...p, [key]: val }));

  async function handleSave() {
    // Basic validation
    if (!form.rigName.trim()) return alert("Rig is required.");
    if (!form.jobName.trim()) return alert("Job is required.");
    if (!form.startDate) return alert("Start Date is required.");
    if (!form.endDate) return alert("End Date is required.");

    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return alert("Start/End date is invalid. Use the date picker.");
    }
    if (end < start) return alert("End Date cannot be before Start Date.");

    const durationNum =
      form.duration.trim() !== "" ? Number(form.duration) : autoDuration;

    const daysOnJobNum = form.daysOnJob.trim() !== "" ? Number(form.daysOnJob) : 0;

    const testHoleDepthNum =
      form.testHoleDepth.trim() !== "" ? Number(form.testHoleDepth) : null;

    if (Number.isNaN(durationNum)) return alert("Duration must be a number.");
    if (Number.isNaN(daysOnJobNum)) return alert("Days on Job must be a number.");
    if (testHoleDepthNum !== null && Number.isNaN(testHoleDepthNum))
      return alert("Test Hole Depth must be a number.");

    setSaving(true);

    try {
      const rigId =
        "rig-" +
        form.rigName
          .toLowerCase()
          .replace(/rig/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");

      await addDoc(collection(db, "jobs"), {
        rigId,
        rigName: form.rigName.trim(),
        jobName: form.jobName.trim(),
        contractor: form.contractor.trim(),
        engineer: form.engineer.trim(),
        workOrder: form.workOrder.trim(),
        status: form.status,

        startDate: Timestamp.fromDate(start),
        endDate: Timestamp.fromDate(end),

        duration: durationNum,
        daysOnJob: daysOnJobNum,

        scope: form.scope.trim(),
        waterSamples: form.waterSamples.trim(),
        testHoleDepth: testHoleDepthNum,

        notes: form.notes.trim(),
        locationText: form.locationText.trim(),

        // Lat/Long left blank (fill later)
        lat: null,
        lng: null,

        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      alert("✅ Job added!");
      onCreated?.();
      onClose();
    } catch (err: any) {
      console.error(err);
      alert("❌ Failed to add job. Check console for details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 9999,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "min(900px, 100%)",
          background: "#0b1220",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 16,
          padding: 18,
          color: "white",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>Add New Job</div>
            <div style={{ opacity: 0.75, fontSize: 13 }}>
              Creates a new job directly in Firestore. Lat/Long stays blank.
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "white",
              padding: "8px 12px",
              borderRadius: 10,
              cursor: "pointer",
              height: 36,
            }}
          >
            Close
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 12,
            marginTop: 14,
          }}
        >
          <Field label="Rig *">
            <input value={form.rigName} onChange={(e) => update("rigName", e.target.value)} placeholder="Rig No. 1" />
          </Field>

          <Field label="Job *">
            <input value={form.jobName} onChange={(e) => update("jobName", e.target.value)} placeholder="MC MUD 138 Remote Well" />
          </Field>

          <Field label="Work Order">
            <input value={form.workOrder} onChange={(e) => update("workOrder", e.target.value)} placeholder="HD24026" />
          </Field>

          <Field label="Contractor">
            <input value={form.contractor} onChange={(e) => update("contractor", e.target.value)} placeholder="Alsay" />
          </Field>

          <Field label="Engineer">
            <input value={form.engineer} onChange={(e) => update("engineer", e.target.value)} placeholder="Egbert" />
          </Field>

          <Field label="Status">
            <select value={form.status} onChange={(e) => update("status", e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>

          <Field label="Start Date *">
            <input type="date" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} />
          </Field>

          <Field label="End Date *">
            <input type="date" value={form.endDate} onChange={(e) => update("endDate", e.target.value)} />
          </Field>

          <Field label={`Duration (days) (auto: ${autoDuration})`}>
            <input value={form.duration} onChange={(e) => update("duration", e.target.value)} placeholder="Leave blank to auto-calc" />
          </Field>

          <Field label="Days on Job">
            <input value={form.daysOnJob} onChange={(e) => update("daysOnJob", e.target.value)} placeholder="0" />
          </Field>

          <Field label="Scope">
            <input value={form.scope} onChange={(e) => update("scope", e.target.value)} placeholder="16x10x1650’" />
          </Field>

          <Field label="Water Samples">
            <input value={form.waterSamples} onChange={(e) => update("waterSamples", e.target.value)} placeholder="4" />
          </Field>

          <Field label="Test Hole Depth">
            <input value={form.testHoleDepth} onChange={(e) => update("testHoleDepth", e.target.value)} placeholder="3000" />
          </Field>

          <Field label="Location text">
            <input value={form.locationText} onChange={(e) => update("locationText", e.target.value)} placeholder="County/City/Site Name" />
          </Field>

          <Field label="Notes" span={3}>
            <textarea
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Anything important..."
              rows={3}
            />
          </Field>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "white",
              padding: "10px 14px",
              borderRadius: 10,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              background: saving ? "rgba(60,120,255,0.5)" : "rgba(60,120,255,0.9)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "white",
              padding: "10px 14px",
              borderRadius: 10,
              cursor: saving ? "not-allowed" : "pointer",
              fontWeight: 700,
            }}
          >
            {saving ? "Saving..." : "Add Job"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  span = 1,
}: {
  label: string;
  children: React.ReactNode;
  span?: 1 | 2 | 3;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, gridColumn: `span ${span}` }}>
      <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
      <div
        style={{
          display: "flex",
          gap: 8,
        }}
      >
        {children}
      </div>
      <style>{`
        input, select, textarea {
          width: 100%;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.14);
          border-radius: 10px;
          color: white;
          padding: 10px 12px;
          outline: none;
        }
        textarea { resize: vertical; }
      `}</style>
    </div>
  );
}
