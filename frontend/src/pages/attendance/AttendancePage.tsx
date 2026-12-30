import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Users,
  History,
  BarChart3,
  Plus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Save,
  CheckCheck,
  Search,
  Edit2,
  Trash2,
  LogIn,
  LogOut,
  Download,
  UserCheck,
  UserX,
  Clock,
  RotateCcw,
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import employeeService from '../../services/employeeService';
import type {
  AttendanceBulkEntry,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummaryResponse,
  DailyRosterEntry,
  DailyRosterResponse,
  Employee,
  EmployeeOption,
  PageResponse,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils';
import EmployeeModal from './EmployeeModal';
import AttendanceModal from './AttendanceModal';
import {
  ATTENDANCE_STATUS_OPTIONS,
  calculatePreviewHours,
  formatTimeDisplay,
  getCurrentTimeHHMM,
  getStatusMeta,
  getTodayIsoDate,
  normalizeTimeInput,
} from './attendanceUtils';

type TabKey = 'daily' | 'history' | 'summary' | 'employees';

interface RosterDraftRow {
  employeeId: number;
  status: AttendanceStatus | null;
  checkInTime: string;
  checkOutTime: string;
  notes: string;
}

const shiftDate = (isoDate: string, days: number): string => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

const getMonthStartIso = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
};

export const AttendancePage: React.FC = () => {
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('daily');
  const [departments, setDepartments] = useState<string[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);

  // --- Daily Roster State ---
  const [rosterDate, setRosterDate] = useState<string>(getTodayIsoDate());
  const [rosterDepartment, setRosterDepartment] = useState<string>('');
  const [rosterSearch, setRosterSearch] = useState<string>('');
  const [roster, setRoster] = useState<DailyRosterResponse | null>(null);
  const [drafts, setDrafts] = useState<Record<number, RosterDraftRow>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isRosterLoading, setIsRosterLoading] = useState(false);
  const [isSavingBulk, setIsSavingBulk] = useState(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  // --- History State ---
  const [historyPage, setHistoryPage] = useState<PageResponse<AttendanceRecord> | null>(null);
  const [historyEmployeeId, setHistoryEmployeeId] = useState<string>('');
  const [historyDepartment, setHistoryDepartment] = useState<string>('');
  const [historyStatus, setHistoryStatus] = useState<string>('');
  const [historyStartDate, setHistoryStartDate] = useState<string>(getMonthStartIso());
  const [historyEndDate, setHistoryEndDate] = useState<string>(getTodayIsoDate());
  const [historySearch, setHistorySearch] = useState<string>('');
  const [historyPageNum, setHistoryPageNum] = useState(0);
  const [historyPageSize, setHistoryPageSize] = useState(10);
  const [historySortBy, setHistorySortBy] = useState('attendanceDate');
  const [historySortDir, setHistorySortDir] = useState<'asc' | 'desc'>('desc');
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // --- Summary State ---
  const [summaryStartDate, setSummaryStartDate] = useState<string>(getMonthStartIso());
  const [summaryEndDate, setSummaryEndDate] = useState<string>(getTodayIsoDate());
  const [summaryDepartment, setSummaryDepartment] = useState<string>('');
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // --- Employees State ---
  const [employeesPage, setEmployeesPage] = useState<PageResponse<Employee> | null>(null);
  const [empSearch, setEmpSearch] = useState<string>('');
  const [empDepartment, setEmpDepartment] = useState<string>('');
  const [empStatusFilter, setEmpStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [empPageNum, setEmpPageNum] = useState(0);
  const [empPageSize, setEmpPageSize] = useState(10);
  const [isEmpLoading, setIsEmpLoading] = useState(false);
  const [empError, setEmpError] = useState<string | null>(null);

  // --- Modals & Confirm Dialogs ---
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState<AttendanceRecord | null>(null);

  const [attendanceToDelete, setAttendanceToDelete] = useState<AttendanceRecord | null>(null);
  const [isDeletingAttendance, setIsDeletingAttendance] = useState(false);

  const [employeeToDeactivate, setEmployeeToDeactivate] = useState<Employee | null>(null);
  const [isUpdatingEmployeeStatus, setIsUpdatingEmployeeStatus] = useState(false);

  // Load metadata
  const fetchMetadata = useCallback(async () => {
    try {
      const [deptList, optList] = await Promise.all([
        employeeService.getDepartments(),
        employeeService.getActiveEmployees(),
      ]);
      setDepartments(deptList || []);
      setEmployeeOptions(optList || []);
    } catch (err) {
      console.error('Failed to load employee metadata', err);
    }
  }, []);

  // Load daily roster
  const fetchRoster = useCallback(async () => {
    setIsRosterLoading(true);
    setRosterError(null);
    try {
      const data = await attendanceService.getDailyRoster({
        date: rosterDate,
        department: rosterDepartment || undefined,
        search: rosterSearch || undefined,
      });
      setRoster(data);
      const initialDrafts: Record<number, RosterDraftRow> = {};
      data.entries.forEach((entry) => {
        initialDrafts[entry.employeeId] = {
          employeeId: entry.employeeId,
          status: entry.status ?? null,
          checkInTime: normalizeTimeInput(entry.checkInTime),
          checkOutTime: normalizeTimeInput(entry.checkOutTime),
          notes: entry.notes || '',
        };
      });
      setDrafts(initialDrafts);
      setHasUnsavedChanges(false);
    } catch (err: unknown) {
      setRosterError((err as { message?: string })?.message || 'Failed to load daily attendance roster.');
    } finally {
      setIsRosterLoading(false);
    }
  }, [rosterDate, rosterDepartment, rosterSearch]);

  // Load attendance history
  const fetchHistory = useCallback(async () => {
    setIsHistoryLoading(true);
    setHistoryError(null);
    try {
      const data = await attendanceService.getAttendanceHistory({
        employeeId: historyEmployeeId ? Number(historyEmployeeId) : undefined,
        department: historyDepartment || undefined,
        status: historyStatus || undefined,
        startDate: historyStartDate || undefined,
        endDate: historyEndDate || undefined,
        search: historySearch || undefined,
        page: historyPageNum,
        size: historyPageSize,
        sort: `${historySortBy},${historySortDir}`,
      });
      setHistoryPage(data);
    } catch (err: unknown) {
      setHistoryError((err as { message?: string })?.message || 'Failed to load attendance history.');
    } finally {
      setIsHistoryLoading(false);
    }
  }, [
    historyEmployeeId,
    historyDepartment,
    historyStatus,
    historyStartDate,
    historyEndDate,
    historySearch,
    historyPageNum,
    historyPageSize,
    historySortBy,
    historySortDir,
  ]);

  // Load summary report
  const fetchSummary = useCallback(async () => {
    setIsSummaryLoading(true);
    setSummaryError(null);
    try {
      const data = await attendanceService.getSummary({
        startDate: summaryStartDate || undefined,
        endDate: summaryEndDate || undefined,
        department: summaryDepartment || undefined,
      });
      setSummary(data);
    } catch (err: unknown) {
      setSummaryError((err as { message?: string })?.message || 'Failed to load attendance summary.');
    } finally {
      setIsSummaryLoading(false);
    }
  }, [summaryStartDate, summaryEndDate, summaryDepartment]);

  // Load employee directory
  const fetchEmployees = useCallback(async () => {
    setIsEmpLoading(true);
    setEmpError(null);
    try {
      const activeParam = empStatusFilter === 'all' ? undefined : empStatusFilter === 'active';
      const data = await employeeService.getEmployees({
        search: empSearch || undefined,
        department: empDepartment || undefined,
        active: activeParam,
        page: empPageNum,
        size: empPageSize,
        sort: 'firstName,asc',
      });
      setEmployeesPage(data);
    } catch (err: unknown) {
      setEmpError((err as { message?: string })?.message || 'Failed to load employees.');
    } finally {
      setIsEmpLoading(false);
    }
  }, [empSearch, empDepartment, empStatusFilter, empPageNum, empPageSize]);

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  useEffect(() => {
    if (activeTab === 'history') fetchHistory();
  }, [activeTab, fetchHistory]);

  useEffect(() => {
    if (activeTab === 'summary') fetchSummary();
  }, [activeTab, fetchSummary]);

  useEffect(() => {
    if (activeTab === 'employees') fetchEmployees();
  }, [activeTab, fetchEmployees]);

  // Draft row update helper
  const updateDraft = (employeeId: number, patch: Partial<RosterDraftRow>) => {
    setDrafts((prev) => {
      const existing = prev[employeeId] || {
        employeeId,
        status: null,
        checkInTime: '',
        checkOutTime: '',
        notes: '',
      };
      const updated = { ...existing, ...patch };
      if (patch.status === 'ABSENT' || patch.status === 'ON_LEAVE') {
        updated.checkInTime = '';
        updated.checkOutTime = '';
      }
      return { ...prev, [employeeId]: updated };
    });
    setHasUnsavedChanges(true);
  };

  const handleMarkAllPresent = () => {
    if (!roster) return;
    setDrafts((prev) => {
      const next = { ...prev };
      roster.entries.forEach((entry) => {
        const cur = next[entry.employeeId];
        next[entry.employeeId] = {
          employeeId: entry.employeeId,
          status: cur?.status || 'PRESENT',
          checkInTime: cur?.checkInTime || '09:00',
          checkOutTime: cur?.checkOutTime || '',
          notes: cur?.notes || '',
        };
      });
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const handleSaveBulkAttendance = async () => {
    if (!roster) return;
    const entries: AttendanceBulkEntry[] = [];
    for (const row of roster.entries) {
      const draft = drafts[row.employeeId];
      if (!draft?.status) continue;
      const isOff = draft.status === 'ABSENT' || draft.status === 'ON_LEAVE';
      if (!isOff && draft.checkInTime && draft.checkOutTime) {
        if (calculatePreviewHours(draft.checkInTime, draft.checkOutTime) === -1) {
          toastError(`Check-out cannot be earlier than check-in for ${row.employeeName}`);
          return;
        }
      }
      entries.push({
        employeeId: row.employeeId,
        status: draft.status,
        checkInTime: isOff ? null : draft.checkInTime || null,
        checkOutTime: isOff ? null : draft.checkOutTime || null,
        notes: draft.notes.trim() || null,
      });
    }

    if (entries.length === 0) {
      toastError('Select a status for at least one employee before saving.');
      return;
    }

    setIsSavingBulk(true);
    try {
      await attendanceService.bulkMarkAttendance({
        attendanceDate: rosterDate,
        entries,
      });
      success(`Saved attendance for ${entries.length} employee(s)`);
      await fetchRoster();
      if (activeTab === 'summary') fetchSummary();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Failed to save attendance.');
    } finally {
      setIsSavingBulk(false);
    }
  };

  const handleQuickCheckIn = async (entry: DailyRosterEntry) => {
    try {
      await attendanceService.checkIn({
        employeeId: entry.employeeId,
        attendanceDate: rosterDate,
        checkInTime: getCurrentTimeHHMM(),
      });
      success(`${entry.employeeName} checked in`);
      fetchRoster();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Check-in failed');
    }
  };

  const handleQuickCheckOut = async (entry: DailyRosterEntry) => {
    try {
      await attendanceService.checkOut({
        employeeId: entry.employeeId,
        attendanceDate: rosterDate,
        checkOutTime: getCurrentTimeHHMM(),
      });
      success(`${entry.employeeName} checked out`);
      fetchRoster();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Check-out failed');
    }
  };

  const handleDeleteAttendance = async () => {
    if (!attendanceToDelete) return;
    setIsDeletingAttendance(true);
    try {
      await attendanceService.deleteAttendance(attendanceToDelete.id);
      success('Attendance record deleted');
      setAttendanceToDelete(null);
      fetchHistory();
      fetchRoster();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Failed to delete attendance record');
    } finally {
      setIsDeletingAttendance(false);
    }
  };

  const handleToggleEmployeeActive = async () => {
    if (!employeeToDeactivate) return;
    setIsUpdatingEmployeeStatus(true);
    try {
      if (employeeToDeactivate.active) {
        await employeeService.deleteEmployee(employeeToDeactivate.id, false);
        success(`${employeeToDeactivate.fullName} deactivated`);
      } else {
        await employeeService.activateEmployee(employeeToDeactivate.id);
        success(`${employeeToDeactivate.fullName} reactivated`);
      }
      setEmployeeToDeactivate(null);
      fetchEmployees();
      fetchMetadata();
      fetchRoster();
    } catch (err: unknown) {
      toastError((err as { message?: string })?.message || 'Failed to update employee status');
    } finally {
      setIsUpdatingEmployeeStatus(false);
    }
  };

  const handleExportSummaryCsv = () => {
    if (!summary || summary.employeeSummaries.length === 0) {
      toastError('No summary rows to export');
      return;
    }
    const headers = [
      'Employee Code',
      'Employee Name',
      'Department',
      'Designation',
      'Present',
      'Late',
      'Half Day',
      'Absent',
      'On Leave',
      'Marked Days',
      'Total Hours',
      'Attendance %',
    ];
    const escapeCsv = (val: string | number | undefined) => {
      const s = String(val ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const lines = [
      headers.join(','),
      ...summary.employeeSummaries.map((r) =>
        [
          r.employeeCode,
          r.employeeName,
          r.department || '',
          r.designation || '',
          r.presentDays,
          r.lateDays,
          r.halfDays,
          r.absentDays,
          r.onLeaveDays,
          r.totalMarkedDays,
          Number(r.totalWorkingHours).toFixed(2),
          Number(r.attendancePercentage).toFixed(2),
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-summary-${summary.startDate}-to-${summary.endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    success('Attendance summary exported to CSV');
  };

  // KPI metrics from roster
  const kpiStats = useMemo(() => {
    const total = roster?.totalEmployees ?? employeeOptions.length;
    const present = (roster?.presentCount ?? 0) + (roster?.lateCount ?? 0);
    const absent = roster?.absentCount ?? 0;
    const onLeaveOrHalf = (roster?.halfDayCount ?? 0) + (roster?.onLeaveCount ?? 0);
    const unmarked = roster?.unmarkedCount ?? 0;
    return { total, present, absent, onLeaveOrHalf, unmarked };
  }, [roster, employeeOptions.length]);

  const historyColumns: Column<AttendanceRecord>[] = [
    {
      key: 'attendanceDate',
      header: 'Date',
      sortable: true,
      render: (r) => <span className="font-semibold text-slate-900">{formatDate(r.attendanceDate)}</span>,
    },
    {
      key: 'employeeName',
      header: 'Employee',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{r.employeeName}</div>
          <div className="text-[11px] text-slate-500">
            {r.employeeCode}
            {r.department ? ` · ${r.department}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (r) => {
        const meta = getStatusMeta(r.status);
        return <Badge variant={meta?.badgeVariant || 'neutral'}>{meta?.label || r.status}</Badge>;
      },
    },
    {
      key: 'checkInTime',
      header: 'Check-In / Out',
      render: (r) => (
        <div className="text-xs text-slate-700 space-y-0.5">
          <div>In: <span className="font-medium">{formatTimeDisplay(r.checkInTime)}</span></div>
          <div>Out: <span className="font-medium">{formatTimeDisplay(r.checkOutTime)}</span></div>
        </div>
      ),
    },
    {
      key: 'workingHours',
      header: 'Hours',
      render: (r) =>
        r.workingHours !== null && r.workingHours !== undefined ? (
          <span className="font-semibold text-indigo-700">{Number(r.workingHours).toFixed(2)}h</span>
        ) : (
          <span className="text-slate-400">-</span>
        ),
    },
    {
      key: 'notes',
      header: 'Notes & Marked By',
      render: (r) => (
        <div className="max-w-xs">
          <div className="text-xs text-slate-700 truncate">{r.notes || '-'}</div>
          <div className="text-[10px] text-slate-400">By {r.markedBy}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center space-x-1">
          <button
            type="button"
            title="Edit Record"
            onClick={() => {
              setEditingAttendance(r);
              setIsAttendanceModalOpen(true);
            }}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete Record"
            onClick={() => setAttendanceToDelete(r)}
            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const employeeColumns: Column<Employee>[] = [
    {
      key: 'employeeCode',
      header: 'Employee',
      render: (emp) => (
        <div>
          <div className="font-semibold text-slate-900">{emp.fullName}</div>
          <div className="text-[11px] font-mono text-indigo-600">{emp.employeeCode}</div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Role & Dept',
      render: (emp) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800">{emp.designation || '-'}</div>
          <div className="text-slate-500">{emp.department || 'Unassigned'}</div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (emp) => (
        <div className="text-xs text-slate-700">
          <div>{emp.phone}</div>
          {emp.email && <div className="text-slate-500">{emp.email}</div>}
        </div>
      ),
    },
    {
      key: 'joiningDate',
      header: 'Joined',
      render: (emp) => <span className="text-xs text-slate-700">{formatDate(emp.joiningDate)}</span>,
    },
    {
      key: 'monthlySalary',
      header: 'Salary',
      render: (emp) => (
        <span className="text-xs font-semibold text-slate-900">
          {emp.monthlySalary ? formatCurrency(emp.monthlySalary) : '-'}
        </span>
      ),
    },
    {
      key: 'username',
      header: 'Login Account',
      render: (emp) =>
        emp.username ? (
          <Badge variant="info" size="sm">@{emp.username}</Badge>
        ) : (
          <span className="text-xs text-slate-400">Not linked</span>
        ),
    },
    {
      key: 'active',
      header: 'Status',
      render: (emp) => (
        <Badge variant={emp.active ? 'success' : 'neutral'} size="sm">
          {emp.active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (emp) => (
        <div className="flex items-center space-x-1">
          <button
            type="button"
            title="Edit Employee"
            onClick={() => {
              setEditingEmployee(emp);
              setIsEmployeeModalOpen(true);
            }}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={emp.active ? 'Deactivate Employee' : 'Reactivate Employee'}
            onClick={() => setEmployeeToDeactivate(emp)}
            className={`p-1.5 rounded-lg transition ${
              emp.active
                ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
            }`}
          >
            {emp.active ? <Trash2 className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
          </button>
        </div>
      ),
    },
  ];

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'daily', label: 'Daily Attendance', icon: <CalendarCheck2 className="w-4 h-4" /> },
    { key: 'history', label: 'Attendance History', icon: <History className="w-4 h-4" /> },
    { key: 'summary', label: 'Monthly Summary', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'employees', label: 'Employees', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-2xl shadow-sm">
            <CalendarCheck2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Employee Attendance</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Track daily staff attendance, check-in/out timings, working hours, and monthly reports
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              fetchMetadata();
              if (activeTab === 'daily') fetchRoster();
              if (activeTab === 'history') fetchHistory();
              if (activeTab === 'summary') fetchSummary();
              if (activeTab === 'employees') fetchEmployees();
            }}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingAttendance(null);
              setIsAttendanceModalOpen(true);
            }}
            disabled={employeeOptions.length === 0}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Mark Entry</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingEmployee(null);
              setIsEmployeeModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Employees
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{kpiStats.total}</div>
          <div className="mt-1 text-xs text-slate-500">{kpiStats.unmarked} unmarked for selected date</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Present / Late
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{kpiStats.present}</div>
          <div className="mt-1 text-xs text-slate-500">
            {roster?.lateCount ?? 0} marked late on {formatDate(rosterDate)}
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Absent
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">{kpiStats.absent}</div>
          <div className="mt-1 text-xs text-slate-500">On {formatDate(rosterDate)}</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Half Day / Leave
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{kpiStats.onLeaveOrHalf}</div>
          <div className="mt-1 text-xs text-slate-500">
            {roster?.halfDayCount ?? 0} half day · {roster?.onLeaveCount ?? 0} on leave
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 inline-flex flex-wrap gap-1 shadow-xs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition ${
              activeTab === tab.key
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: DAILY ATTENDANCE ROSTER                                    */}
      {/* ================================================================= */}
      {activeTab === 'daily' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Date Navigation */}
              <div className="inline-flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setRosterDate((prev) => shiftDate(prev, -1))}
                  className="p-2 text-slate-600 hover:bg-slate-100 transition"
                  title="Previous day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <input
                  type="date"
                  value={rosterDate}
                  onChange={(e) => setRosterDate(e.target.value)}
                  className="px-2 py-1.5 text-xs font-semibold text-slate-800 border-x border-slate-200 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setRosterDate((prev) => shiftDate(prev, 1))}
                  className="p-2 text-slate-600 hover:bg-slate-100 transition"
                  title="Next day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setRosterDate(getTodayIsoDate())}
                className="px-3 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 rounded-xl hover:bg-indigo-100 transition"
              >
                Today
              </button>

              <select
                value={rosterDepartment}
                onChange={(e) => setRosterDepartment(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Search employee..."
                  className="pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 w-48"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleMarkAllPresent}
                disabled={!roster || roster.entries.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark Unmarked Present</span>
              </button>

              <button
                type="button"
                onClick={handleSaveBulkAttendance}
                disabled={isSavingBulk || !roster || roster.entries.length === 0}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition disabled:opacity-50 ${
                  hasUnsavedChanges
                    ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30'
                    : 'bg-slate-800 hover:bg-slate-900'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingBulk ? 'Saving...' : hasUnsavedChanges ? 'Save Changes' : 'Save Attendance'}</span>
              </button>
            </div>
          </div>

          {rosterError ? (
            <ErrorState message={rosterError} onRetry={fetchRoster} />
          ) : isRosterLoading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
              Loading daily attendance roster...
            </div>
          ) : !roster || roster.entries.length === 0 ? (
            <EmptyState
              title="No active employees found"
              description="Add employees first to start marking daily attendance."
              actionLabel="Add First Employee"
              onAction={() => {
                setEditingEmployee(null);
                setIsEmployeeModalOpen(true);
              }}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Check-In</th>
                      <th className="py-3 px-4">Check-Out</th>
                      <th className="py-3 px-4">Hours</th>
                      <th className="py-3 px-4">Notes</th>
                      <th className="py-3 px-4">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.entries.map((entry) => {
                      const draft = drafts[entry.employeeId] || {
                        employeeId: entry.employeeId,
                        status: null,
                        checkInTime: '',
                        checkOutTime: '',
                        notes: '',
                      };
                      const isOff = draft.status === 'ABSENT' || draft.status === 'ON_LEAVE';
                      const hours = isOff
                        ? null
                        : calculatePreviewHours(draft.checkInTime, draft.checkOutTime);

                      return (
                        <tr key={entry.employeeId} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{entry.employeeName}</div>
                            <div className="text-[11px] text-slate-500">
                              <span className="font-mono text-indigo-600">{entry.employeeCode}</span>
                              {entry.department ? ` · ${entry.department}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1 flex-wrap min-w-[260px]">
                              {ATTENDANCE_STATUS_OPTIONS.map((opt) => {
                                const isSelected = draft.status === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => updateDraft(entry.employeeId, { status: opt.value })}
                                    className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition ${
                                      isSelected
                                        ? opt.pillActiveClass
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="time"
                              disabled={isOff}
                              value={isOff ? '' : draft.checkInTime}
                              onChange={(e) =>
                                updateDraft(entry.employeeId, { checkInTime: e.target.value })
                              }
                              className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="time"
                              disabled={isOff}
                              value={isOff ? '' : draft.checkOutTime}
                              onChange={(e) =>
                                updateDraft(entry.employeeId, { checkOutTime: e.target.value })
                              }
                              className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                            />
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                            {hours === -1 ? (
                              <span className="text-rose-600">Invalid</span>
                            ) : hours !== null ? (
                              <span className="text-indigo-700">{hours.toFixed(2)}h</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={draft.notes}
                              onChange={(e) => updateDraft(entry.employeeId, { notes: e.target.value })}
                              placeholder="Note..."
                              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg w-36 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {!entry.checkInTime ? (
                              <button
                                type="button"
                                onClick={() => handleQuickCheckIn(entry)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition"
                              >
                                <LogIn className="w-3 h-3" />
                                <span>Check In</span>
                              </button>
                            ) : !entry.checkOutTime ? (
                              <button
                                type="button"
                                onClick={() => handleQuickCheckOut(entry)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition"
                              >
                                <LogOut className="w-3 h-3" />
                                <span>Check Out</span>
                              </button>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">Done</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: ATTENDANCE HISTORY                                         */}
      {/* ================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              type="text"
              value={historySearch}
              onChange={(e) => {
                setHistorySearch(e.target.value);
                setHistoryPageNum(0);
              }}
              placeholder="Search name, code, note..."
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <select
              value={historyEmployeeId}
              onChange={(e) => {
                setHistoryEmployeeId(e.target.value);
                setHistoryPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Employees</option>
              {employeeOptions.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                </option>
              ))}
            </select>
            <select
              value={historyDepartment}
              onChange={(e) => {
                setHistoryDepartment(e.target.value);
                setHistoryPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={historyStatus}
              onChange={(e) => {
                setHistoryStatus(e.target.value);
                setHistoryPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Statuses</option>
              {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <input
              type="date"
              value={historyStartDate}
              onChange={(e) => {
                setHistoryStartDate(e.target.value);
                setHistoryPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
            <input
              type="date"
              value={historyEndDate}
              onChange={(e) => {
                setHistoryEndDate(e.target.value);
                setHistoryPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          {historyError ? (
            <ErrorState message={historyError} onRetry={fetchHistory} />
          ) : (
            <>
              <Table
                columns={historyColumns}
                data={historyPage?.content || []}
                keyExtractor={(item) => item.id}
                isLoading={isHistoryLoading}
                sortBy={historySortBy}
                sortDirection={historySortDir}
                onSort={(key) => {
                  if (historySortBy === key) {
                    setHistorySortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
                  } else {
                    setHistorySortBy(key);
                    setHistorySortDir('desc');
                  }
                  setHistoryPageNum(0);
                }}
              />
              {historyPage && historyPage.totalElements > 0 && (
                <Pagination
                  currentPage={historyPage.number}
                  totalPages={historyPage.totalPages}
                  totalElements={historyPage.totalElements}
                  pageSize={historyPageSize}
                  onPageChange={setHistoryPageNum}
                  onPageSizeChange={(size) => {
                    setHistoryPageSize(size);
                    setHistoryPageNum(0);
                  }}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: MONTHLY SUMMARY                                            */}
      {/* ================================================================= */}
      {activeTab === 'summary' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold">From</span>
                <input
                  type="date"
                  value={summaryStartDate}
                  onChange={(e) => setSummaryStartDate(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold">To</span>
                <input
                  type="date"
                  value={summaryEndDate}
                  onChange={(e) => setSummaryEndDate(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <select
                value={summaryDepartment}
                onChange={(e) => setSummaryDepartment(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportSummaryCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl hover:bg-indigo-100 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {summaryError ? (
            <ErrorState message={summaryError} onRetry={fetchSummary} />
          ) : isSummaryLoading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
              Generating attendance summary...
            </div>
          ) : summary ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Avg Attendance Rate</div>
                  <div className="mt-1 text-2xl font-bold text-emerald-600">
                    {Number(summary.averageAttendanceRate).toFixed(1)}%
                  </div>
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Total Records</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900">{summary.totalRecords}</div>
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Total Working Hours</div>
                  <div className="mt-1 text-2xl font-bold text-indigo-600">
                    {Number(summary.totalWorkingHours).toFixed(1)}h
                  </div>
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Total Absences</div>
                  <div className="mt-1 text-2xl font-bold text-rose-600">{summary.absentCount}</div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="py-3 px-4">Employee</th>
                        <th className="py-3 px-4 text-center">Present</th>
                        <th className="py-3 px-4 text-center">Late</th>
                        <th className="py-3 px-4 text-center">Half Day</th>
                        <th className="py-3 px-4 text-center">Absent</th>
                        <th className="py-3 px-4 text-center">Leave</th>
                        <th className="py-3 px-4 text-right">Hours</th>
                        <th className="py-3 px-4">Attendance %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.employeeSummaries.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400">
                            No attendance records found in this date range.
                          </td>
                        </tr>
                      ) : (
                        summary.employeeSummaries.map((row) => {
                          const pct = Number(row.attendancePercentage);
                          const barColor =
                            pct >= 90 ? 'bg-emerald-500' : pct >= 75 ? 'bg-amber-500' : 'bg-rose-500';
                          return (
                            <tr key={row.employeeId} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-900">{row.employeeName}</div>
                                <div className="text-[11px] text-slate-500">
                                  {row.employeeCode}
                                  {row.department ? ` · ${row.department}` : ''}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center font-semibold text-emerald-600">
                                {row.presentDays}
                              </td>
                              <td className="py-3 px-4 text-center font-semibold text-amber-600">
                                {row.lateDays}
                              </td>
                              <td className="py-3 px-4 text-center font-semibold text-indigo-600">
                                {row.halfDays}
                              </td>
                              <td className="py-3 px-4 text-center font-semibold text-rose-600">
                                {row.absentDays}
                              </td>
                              <td className="py-3 px-4 text-center text-slate-600">
                                {row.onLeaveDays}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold text-slate-800">
                                {Number(row.totalWorkingHours).toFixed(2)}h
                              </td>
                              <td className="py-3 px-4 min-w-[140px]">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full ${barColor} rounded-full`}
                                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-bold text-slate-800 w-12 text-right">
                                    {pct.toFixed(1)}%
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: EMPLOYEES DIRECTORY                                        */}
      {/* ================================================================= */}
      {activeTab === 'employees' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={empSearch}
                onChange={(e) => {
                  setEmpSearch(e.target.value);
                  setEmpPageNum(0);
                }}
                placeholder="Search by name, code, phone, designation..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <select
              value={empDepartment}
              onChange={(e) => {
                setEmpDepartment(e.target.value);
                setEmpPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={empStatusFilter}
              onChange={(e) => {
                setEmpStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
                setEmpPageNum(0);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
              <option value="all">All Status</option>
            </select>
          </div>

          {empError ? (
            <ErrorState message={empError} onRetry={fetchEmployees} />
          ) : (
            <>
              <Table
                columns={employeeColumns}
                data={employeesPage?.content || []}
                keyExtractor={(item) => item.id}
                isLoading={isEmpLoading}
              />
              {employeesPage && employeesPage.totalElements > 0 && (
                <Pagination
                  currentPage={employeesPage.number}
                  totalPages={employeesPage.totalPages}
                  totalElements={employeesPage.totalElements}
                  pageSize={empPageSize}
                  onPageChange={setEmpPageNum}
                  onPageSizeChange={(size) => {
                    setEmpPageSize(size);
                    setEmpPageNum(0);
                  }}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* Modals */}
      <EmployeeModal
        isOpen={isEmployeeModalOpen}
        employee={editingEmployee}
        departments={departments}
        onClose={() => {
          setIsEmployeeModalOpen(false);
          setEditingEmployee(null);
        }}
        onSaved={() => {
          fetchMetadata();
          fetchRoster();
          if (activeTab === 'employees') fetchEmployees();
        }}
      />

      <AttendanceModal
        isOpen={isAttendanceModalOpen}
        record={editingAttendance}
        employees={employeeOptions}
        defaultDate={rosterDate}
        onClose={() => {
          setIsAttendanceModalOpen(false);
          setEditingAttendance(null);
        }}
        onSaved={() => {
          fetchRoster();
          if (activeTab === 'history') fetchHistory();
          if (activeTab === 'summary') fetchSummary();
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(attendanceToDelete)}
        title="Delete Attendance Record"
        message={
          attendanceToDelete
            ? `Delete attendance for ${attendanceToDelete.employeeName} on ${formatDate(
                attendanceToDelete.attendanceDate
              )}?`
            : ''
        }
        confirmLabel="Delete"
        isDestructive
        isLoading={isDeletingAttendance}
        onConfirm={handleDeleteAttendance}
        onCancel={() => setAttendanceToDelete(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(employeeToDeactivate)}
        title={employeeToDeactivate?.active ? 'Deactivate Employee' : 'Reactivate Employee'}
        message={
          employeeToDeactivate?.active
            ? `Deactivate ${employeeToDeactivate.fullName} (${employeeToDeactivate.employeeCode})? Their historical attendance records will be preserved.`
            : `Reactivate ${employeeToDeactivate?.fullName} (${employeeToDeactivate?.employeeCode}) so they appear in daily attendance rosters again?`
        }
        confirmLabel={employeeToDeactivate?.active ? 'Deactivate' : 'Reactivate'}
        isDestructive={Boolean(employeeToDeactivate?.active)}
        isLoading={isUpdatingEmployeeStatus}
        onConfirm={handleToggleEmployeeActive}
        onCancel={() => setEmployeeToDeactivate(null)}
      />
    </div>
  );
};

export default AttendancePage;
