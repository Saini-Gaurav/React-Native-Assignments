import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AttendanceRecord } from '../types/attendance';

const STORAGE_KEY = '@geoattend/attendance_v1';

export async function getAttendanceRecords(): Promise<AttendanceRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (r): r is AttendanceRecord =>
          typeof r === 'object' &&
          r !== null &&
          'id' in r &&
          'checkedInAt' in r &&
          typeof (r as AttendanceRecord).checkedInAt === 'string',
      )
      .sort(
        (a, b) =>
          new Date(b.checkedInAt).getTime() - new Date(a.checkedInAt).getTime(),
      );
  } catch {
    return [];
  }
}

export async function appendAttendanceRecord(
  record: Omit<AttendanceRecord, 'id'>,
): Promise<AttendanceRecord> {
  const full: AttendanceRecord = {
    ...record,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  };
  const existing = await getAttendanceRecords();
  const next = [full, ...existing];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return full;
}
