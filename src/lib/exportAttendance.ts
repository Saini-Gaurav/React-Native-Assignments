import { GEOFENCE_RADIUS_METERS, OFFICE } from '../constants/geofence';
import type { AttendanceRecord } from '../types/attendance';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Human-readable export: short header + blank line + standard CSV (opens in Sheets / Excel).
 * Records are listed newest-first to match the app.
 */
export function buildAttendanceCsv(records: AttendanceRecord[]): string {
  const exportedAt = new Date().toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const preamble = [
    'GeoAttend — attendance export',
    `Exported: ${exportedAt}`,
    `Office: ${OFFICE.name}`,
    `Office coordinates: ${OFFICE.latitude}, ${OFFICE.longitude}`,
    `Geofence radius: ${GEOFENCE_RADIUS_METERS} m`,
    `Entries: ${records.length}`,
    '',
    'Below is a comma-separated table you can open in Excel, Numbers, or Google Sheets.',
    '',
  ].join('\n');

  const header = [
    '#',
    'Date and time (device)',
    'Distance from office (m)',
    'Latitude',
    'Longitude',
  ].join(',');

  const body = records.map((r, index) => {
    const dt = new Date(r.checkedInAt).toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return [
      String(index + 1),
      escapeCsvCell(dt),
      String(r.distanceFromCenterMeters),
      String(r.latitude),
      String(r.longitude),
    ].join(',');
  });

  return `${preamble}${header}\n${body.join('\n')}`;
}
