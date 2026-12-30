import type { AttendanceStatus } from '../../types';

export interface AttendanceStatusMeta {
  value: AttendanceStatus;
  label: string;
  shortLabel: string;
  badgeVariant: 'success' | 'danger' | 'warning' | 'info' | 'neutral';
  pillActiveClass: string;
}

export const ATTENDANCE_STATUS_OPTIONS: AttendanceStatusMeta[] = [
  {
    value: 'PRESENT',
    label: 'Present',
    shortLabel: 'P',
    badgeVariant: 'success',
    pillActiveClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
  },
  {
    value: 'LATE',
    label: 'Late',
    shortLabel: 'L',
    badgeVariant: 'warning',
    pillActiveClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
  },
  {
    value: 'HALF_DAY',
    label: 'Half Day',
    shortLabel: 'H',
    badgeVariant: 'info',
    pillActiveClass: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
  },
  {
    value: 'ABSENT',
    label: 'Absent',
    shortLabel: 'A',
    badgeVariant: 'danger',
    pillActiveClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
  },
  {
    value: 'ON_LEAVE',
    label: 'On Leave',
    shortLabel: 'OL',
    badgeVariant: 'neutral',
    pillActiveClass: 'bg-slate-600 text-white border-slate-600 shadow-xs',
  },
];

export const getStatusMeta = (status?: AttendanceStatus | null): AttendanceStatusMeta | undefined =>
  ATTENDANCE_STATUS_OPTIONS.find((item) => item.value === status);

export const normalizeTimeInput = (time?: string | null): string => {
  if (!time) return '';
  // Backend LocalTime serializes as "HH:mm:ss"; HTML time input expects "HH:mm"
  return time.slice(0, 5);
};

export const formatTimeDisplay = (time?: string | null): string => {
  if (!time) return '-';
  const parts = time.split(':');
  if (parts.length < 2) return time;
  const hour24 = Number(parts[0]);
  const minute = parts[1];
  if (Number.isNaN(hour24)) return time;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${suffix}`;
};

export const calculatePreviewHours = (checkIn?: string, checkOut?: string): number | null => {
  if (!checkIn || !checkOut) return null;
  const [inH, inM] = checkIn.slice(0, 5).split(':').map(Number);
  const [outH, outM] = checkOut.slice(0, 5).split(':').map(Number);
  if ([inH, inM, outH, outM].some((n) => Number.isNaN(n))) return null;
  const diffMinutes = outH * 60 + outM - (inH * 60 + inM);
  if (diffMinutes < 0) return -1;
  return Math.round((diffMinutes / 60) * 100) / 100;
};

export const getTodayIsoDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getCurrentTimeHHMM = (): string => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};
