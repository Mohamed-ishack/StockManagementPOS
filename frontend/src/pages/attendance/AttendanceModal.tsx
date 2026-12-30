import React, { useEffect, useState } from 'react';
import { X, CalendarCheck2, Clock, AlertCircle, FileText, User } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, EmployeeOption } from '../../types';
import attendanceService from '../../services/attendanceService';
import { useToast } from '../../context/ToastContext';
import {
  ATTENDANCE_STATUS_OPTIONS,
  calculatePreviewHours,
  getTodayIsoDate,
  normalizeTimeInput,
} from './attendanceUtils';

interface AttendanceModalProps {
  isOpen: boolean;
  record: AttendanceRecord | null;
  employees: EmployeeOption[];
  defaultDate?: string;
  onClose: () => void;
  onSaved: () => void;
}

export const AttendanceModal: React.FC<AttendanceModalProps> = ({
  isOpen,
  record,
  employees,
  defaultDate,
  onClose,
  onSaved,
}) => {
  const { success } = useToast();
  const isEditing = Boolean(record);

  const [employeeId, setEmployeeId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(defaultDate || getTodayIsoDate());
  const [status, setStatus] = useState<AttendanceStatus>('PRESENT');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);

    if (record) {
      setEmployeeId(String(record.employeeId));
      setAttendanceDate(record.attendanceDate);
      setStatus(record.status);
      setCheckInTime(normalizeTimeInput(record.checkInTime));
      setCheckOutTime(normalizeTimeInput(record.checkOutTime));
      setNotes(record.notes || '');
    } else {
      setEmployeeId(employees.length > 0 ? String(employees[0].id) : '');
      setAttendanceDate(defaultDate || getTodayIsoDate());
      setStatus('PRESENT');
      setCheckInTime('09:00');
      setCheckOutTime('18:00');
      setNotes('');
    }
  }, [isOpen, record, employees, defaultDate]);

  if (!isOpen) return null;

  const isTimeDisabled = status === 'ABSENT' || status === 'ON_LEAVE';
  const previewHours = isTimeDisabled ? null : calculatePreviewHours(checkInTime, checkOutTime);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedEmployeeId = Number(employeeId);
    if (!parsedEmployeeId || Number.isNaN(parsedEmployeeId)) {
      setFormError('Please select an employee.');
      return;
    }
    if (!attendanceDate) {
      setFormError('Attendance date is required.');
      return;
    }
    if (!isTimeDisabled && previewHours === -1) {
      setFormError('Check-out time cannot be earlier than check-in time.');
      return;
    }

    const payload = {
      employeeId: parsedEmployeeId,
      attendanceDate,
      status,
      checkInTime: isTimeDisabled ? null : checkInTime || null,
      checkOutTime: isTimeDisabled ? null : checkOutTime || null,
      notes: notes.trim() || null,
    };

    setIsSubmitting(true);
    try {
      if (isEditing && record) {
        await attendanceService.updateAttendance(record.id, payload);
        success('Attendance record updated successfully');
      } else {
        await attendanceService.markAttendance(payload);
        success('Attendance marked successfully');
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to save attendance record.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-300">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {isEditing ? 'Edit Attendance Record' : 'Mark Attendance'}
              </h3>
              <p className="text-xs text-slate-300">
                Record employee presence, shift timings, and remarks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Employee <span className="text-rose-500">*</span></span>
            </label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              required
              disabled={isEditing}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="" disabled>
                Select employee...
              </option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode}){emp.department ? ` - ${emp.department}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Check-In Time</span>
              </label>
              <input
                type="time"
                disabled={isTimeDisabled}
                value={isTimeDisabled ? '' : checkInTime}
                onChange={(e) => setCheckInTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Check-Out Time</span>
              </label>
              <input
                type="time"
                disabled={isTimeDisabled}
                value={isTimeDisabled ? '' : checkOutTime}
                onChange={(e) => setCheckOutTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          {!isTimeDisabled && previewHours !== null && (
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border ${
                previewHours < 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {previewHours < 0
                ? 'Invalid time range: check-out must be after check-in.'
                : `Estimated working duration: ${previewHours.toFixed(2)} hours`}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Notes</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks (e.g. half-day medical leave, traffic delay)"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition disabled:opacity-50"
            >
              {isSubmitting && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              <span>{isEditing ? 'Update Record' : 'Save Attendance'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AttendanceModal;
