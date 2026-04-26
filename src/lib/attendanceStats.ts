import type { AttendanceRecord } from '../types/attendance';

function startOfLocalDayMs(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Rolling summaries for dashboard UI (records sorted newest-first). */
export function attendanceSummary(records: AttendanceRecord[]) {
  const now = Date.now();
  const dayStart = startOfLocalDayMs(new Date(now));
  const weekStart = now - 7 * 24 * 60 * 60 * 1000;

  let today = 0;
  let last7Days = 0;
  for (const r of records) {
    const t = new Date(r.checkedInAt).getTime();
    if (!Number.isFinite(t)) continue;
    if (t >= dayStart) today += 1;
    if (t >= weekStart) last7Days += 1;
  }

  const last = records[0] ?? null;
  return {
    total: records.length,
    today,
    last7Days,
    last,
  };
}

export function formatRelativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '—';
  const diff = Date.now() - t;
  if (diff < 45_000) return 'Just now';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}h ago`;
  if (diff < 7 * 86400_000) return `${Math.floor(diff / 86400_000)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
