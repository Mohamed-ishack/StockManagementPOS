import React, { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Calendar,
  RefreshCw,
  UserCircle2,
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import type { MyAttendanceResponse } from '../../types';
import Badge from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils';
import { formatTimeDisplay, getStatusMeta } from './attendanceUtils';

export const MyAttendancePage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [data, setData] = useState<MyAttendanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const fetchMyAttendance = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await attendanceService.getMyAttendance();
      setData(res);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load your attendance.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyAttendance();
  }, [fetchMyAttendance]);

  const handleCheckIn = async () => {
    setIsActing(true);
    try {
      await attendanceService.selfCheckIn(notes);
      setNotes('');
      success('Checked in successfully');
      await fetchMyAttendance();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Unable to check in');
    } finally {
      setIsActing(false);
    }
  };

  const handleCheckOut = async () => {
    setIsActing(true);
    try {
      await attendanceService.selfCheckOut(notes);
      setNotes('');
      success('Checked out successfully');
      await fetchMyAttendance();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Unable to check out');
    } finally {
      setIsActing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <LoadingSpinner message="Loading attendance..." size="lg" />
      </div>
    );
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={fetchMyAttendance} />;
  }

  if (!data?.linked || !data.employee) {
    return (
      <div className="max-w-2xl mx-auto py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Employee Profile Not Linked</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your user account is not yet linked to an employee record. Ask an administrator to link
            your account under <strong>Attendance &gt; Employees</strong> to enable self check-in
            and personal history.
          </p>
        </div>
      </div>
    );
  }

  const todayRec = data.todayRecord;
  const hasCheckedIn = Boolean(todayRec?.checkInTime);
  const hasCheckedOut = Boolean(todayRec?.checkOutTime);
  const todayMeta = getStatusMeta(todayRec?.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-violet-600 text-white rounded-2xl shadow-sm">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">My Attendance</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {data.employee.fullName} ({data.employee.employeeCode})
              {data.employee.department ? ` · ${data.employee.department}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchMyAttendance}
          className="inline-flex items-center space-x-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Today's Action Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" />
            <span>Today · {formatDate(data.todayDate)}</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {todayMeta ? (
              <Badge variant={todayMeta.badgeVariant}>{todayMeta.label}</Badge>
            ) : (
              <Badge variant="neutral">Not Checked In Yet</Badge>
            )}
            <span className="text-sm text-slate-600">
              In: <strong className="text-slate-900">{formatTimeDisplay(todayRec?.checkInTime)}</strong>
            </span>
            <span className="text-sm text-slate-600">
              Out: <strong className="text-slate-900">{formatTimeDisplay(todayRec?.checkOutTime)}</strong>
            </span>
            {todayRec?.workingHours !== null && todayRec?.workingHours !== undefined && (
              <span className="text-sm font-semibold text-indigo-600">
                {Number(todayRec.workingHours).toFixed(2)} hrs
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {!hasCheckedOut && (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note..."
              className="px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 sm:w-52"
            />
          )}

          {!hasCheckedIn && (
            <button
              type="button"
              disabled={isActing}
              onClick={handleCheckIn}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 shadow-sm transition disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>Check In Now</span>
            </button>
          )}

          {hasCheckedIn && !hasCheckedOut && (
            <button
              type="button"
              disabled={isActing}
              onClick={handleCheckOut}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 shadow-sm transition disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Check Out Now</span>
            </button>
          )}

          {hasCheckedIn && hasCheckedOut && (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
              <span>Shift Completed</span>
            </div>
          )}
        </div>
      </div>

      {/* Monthly KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Present</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">{data.presentThisMonth}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Late</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">{data.lateThisMonth}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Half Day</div>
          <div className="mt-1 text-2xl font-bold text-indigo-600">{data.halfDayThisMonth}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Absent</div>
          <div className="mt-1 text-2xl font-bold text-rose-600">{data.absentThisMonth}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="text-[11px] font-semibold uppercase text-slate-500">On Leave</div>
          <div className="mt-1 text-2xl font-bold text-slate-700">{data.onLeaveThisMonth}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Hours (Month)</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {Number(data.hoursThisMonth || 0).toFixed(1)}h
          </div>
        </div>
      </div>

      {/* Recent Attendance History */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <UserCircle2 className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Last 30 Days</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Check-In</th>
                <th className="py-3 px-4">Check-Out</th>
                <th className="py-3 px-4">Hours</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                    No attendance records found for the last 30 days.
                  </td>
                </tr>
              ) : (
                data.recentRecords.map((rec) => {
                  const meta = getStatusMeta(rec.status);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {formatDate(rec.attendanceDate)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={meta?.badgeVariant || 'neutral'}>
                          {meta?.label || rec.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatTimeDisplay(rec.checkInTime)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatTimeDisplay(rec.checkOutTime)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {rec.workingHours !== null && rec.workingHours !== undefined
                          ? `${Number(rec.workingHours).toFixed(2)}h`
                          : '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs">{rec.notes || '-'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MyAttendancePage;
