import { Job } from "../types";

function ms(j: Job, which: "start" | "end") {
  const t = which === "start" ? j.startDate : j.endDate;
  return t?.toMillis ? t.toMillis() : 0;
}

export function computeConflicts(jobs: Job[]) {
  const conflicts = new Set<string>();

  // group by rig
  const byRig = new Map<string, Job[]>();
  for (const j of jobs) {
    if (!j.rigId) continue;
    if (!byRig.has(j.rigId)) byRig.set(j.rigId, []);
    byRig.get(j.rigId)!.push(j);
  }

  for (const [, list] of byRig) {
    const sorted = [...list].sort((a, b) => ms(a, "start") - ms(b, "start"));

    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const aS = ms(a, "start");
      const aE = ms(a, "end") || aS;

      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        const bS = ms(b, "start");
        const bE = ms(b, "end") || bS;

        // since sorted by start date, if b starts after a ends, no more overlaps
        if (bS > aE) break;

        // overlap (inclusive)
        const overlap = bS <= aE && bE >= aS;
        if (overlap) {
          conflicts.add(a.id);
          conflicts.add(b.id);
        }
      }
    }
  }

  return conflicts;
}
