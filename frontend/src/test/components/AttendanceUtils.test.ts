import { describe, it, expect } from 'vitest';
import {
  calculatePreviewHours,
  formatTimeDisplay,
  getStatusMeta,
  normalizeTimeInput,
} from '../../pages/attendance/attendanceUtils';

describe('Attendance Utilities', () => {
  it('calculates working hours accurately', () => {
    expect(calculatePreviewHours('09:00', '17:30')).toBe(8.5);
    expect(calculatePreviewHours('09:15', '13:45')).toBe(4.5);
    expect(calculatePreviewHours('09:00:00', '18:00:00')).toBe(9);
  });

  it('returns -1 when check-out is earlier than check-in', () => {
    expect(calculatePreviewHours('18:00', '09:00')).toBe(-1);
  });

  it('returns null when check-in or check-out is missing', () => {
    expect(calculatePreviewHours('09:00', '')).toBeNull();
    expect(calculatePreviewHours('', '18:00')).toBeNull();
  });

  it('normalizes LocalTime strings for HTML time inputs', () => {
    expect(normalizeTimeInput('09:30:00')).toBe('09:30');
    expect(normalizeTimeInput('14:05')).toBe('14:05');
    expect(normalizeTimeInput(null)).toBe('');
  });

  it('formats 24-hour times to 12-hour AM/PM display', () => {
    expect(formatTimeDisplay('00:15:00')).toBe('12:15 AM');
    expect(formatTimeDisplay('09:05:00')).toBe('09:05 AM');
    expect(formatTimeDisplay('12:00:00')).toBe('12:00 PM');
    expect(formatTimeDisplay('17:45:00')).toBe('05:45 PM');
    expect(formatTimeDisplay(null)).toBe('-');
  });

  it('returns metadata for all attendance statuses', () => {
    expect(getStatusMeta('PRESENT')?.label).toBe('Present');
    expect(getStatusMeta('ABSENT')?.badgeVariant).toBe('danger');
    expect(getStatusMeta('HALF_DAY')?.label).toBe('Half Day');
    expect(getStatusMeta('LATE')?.badgeVariant).toBe('warning');
    expect(getStatusMeta('ON_LEAVE')?.label).toBe('On Leave');
    expect(getStatusMeta(null)).toBeUndefined();
  });
});
