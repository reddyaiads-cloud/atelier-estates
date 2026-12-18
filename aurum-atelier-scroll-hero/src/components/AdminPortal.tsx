import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck2,
  Check,
  Lock,
  LogOut,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { COMPANY_NAME } from '../lib/constants';
import { buildRolling30Days } from '../lib/calendar30';
import type {
  BookingRequest,
  CalendarSlot,
  CalendarStatus,
} from '../types';

interface AdminPortalProps {
  calendarSlots: Record<string, CalendarSlot>;
  onCalendarUpdated?: () => void;
  onExit: () => void;
}

interface AdminAccountSummary {
  id: string;
  displayName: string;
  isPrimary: boolean;
  isEnv: boolean;
  createdAt: string;
  createdBy: string;
}

type AdminTab = 'calendar' | 'admins';

const ADMIN_API_UNAVAILABLE =
  'The admin sign-in service is not connected. This site needs its admin server to be hosted before sign-in can work.';

async function readApiJson<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) throw new Error(ADMIN_API_UNAVAILABLE);
  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(ADMIN_API_UNAVAILABLE);
  }
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  calendarSlots,
  onCalendarUpdated,
  onExit,
}) => {
  const [passcodeToken, setPasscodeToken] = useState<string | null>(null);
  const [currentAdmin, setCurrentAdmin] = useState<{ id: string; displayName: string } | null>(null);
  const [passcodeConfigured, setPasscodeConfigured] = useState<boolean | null>(null);
  const [adminApiAvailable, setAdminApiAvailable] = useState<boolean | null>(null);
  const [requiresName, setRequiresName] = useState(true);
  const [adminNameInput, setAdminNameInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('calendar');
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [adminsList, setAdminsList] = useState<AdminAccountSummary[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);

  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [busyDateAction, setBusyDateAction] = useState(false);

  // Add New Admin form state
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminConfirm, setNewAdminConfirm] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [removingAdminId, setRemovingAdminId] = useState<string | null>(null);

  const rollingDays = useMemo(() => buildRolling30Days(), []);
  const rangeLabel = useMemo(() => {
    const first = rollingDays[0];
    const last = rollingDays[rollingDays.length - 1];
    return `${first.dayNumber} ${first.monthShort} – ${last.dayNumber} ${last.monthShort} ${last.year}`;
  }, [rollingDays]);

  useEffect(() => {
    let cancelled = false;
    async function checkAuthStatus() {
      try {
        const resp = await fetch('/api/admin/auth-status');
        if (!resp.ok) throw new Error('Unable to check admin status.');
        const data = await readApiJson<{
          passcodeConfigured?: boolean;
          requiresName?: boolean;
        }>(resp);
        if (!cancelled) {
          setAdminApiAvailable(true);
          setPasscodeConfigured(Boolean(data.passcodeConfigured));
          setRequiresName(data.requiresName !== false);
        }
      } catch (err) {
        if (!cancelled) {
          setAdminApiAvailable(false);
          setAuthError(err instanceof Error ? err.message : ADMIN_API_UNAVAILABLE);
          setPasscodeConfigured(true);
          setRequiresName(true);
        }
      }
    }
    void checkAuthStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadBookings = useCallback(async (token: string) => {
    try {
      const resp = await fetch('/api/admin/bookings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { bookings?: BookingRequest[] };
      if (Array.isArray(data.bookings)) {
        setBookings(data.bookings);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const loadAdmins = useCallback(async (token: string) => {
    setAdminsLoading(true);
    try {
      const resp = await fetch('/api/admin/admins', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { admins?: AdminAccountSummary[] };
      if (Array.isArray(data.admins)) {
        setAdminsList(data.admins);
      }
    } catch {
      // Non-fatal
    } finally {
      setAdminsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!passcodeToken) {
      setBookings([]);
      setAdminsList([]);
      return;
    }
    void loadBookings(passcodeToken);
    void loadAdmins(passcodeToken);
  }, [passcodeToken, loadBookings, loadAdmins]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminApiAvailable === false) {
      setAuthError(ADMIN_API_UNAVAILABLE);
      return;
    }
    setAuthError(null);
    setLoggingIn(true);
    try {
      const endpoint = passcodeConfigured === false ? '/api/admin/setup' : '/api/admin/unlock';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminName: adminNameInput.trim(),
          passcode: passcodeInput,
        }),
      });
      const data = await readApiJson<{
        sessionToken?: string;
        admin?: { id: string; displayName: string };
        error?: string;
      }>(resp);
      if (!resp.ok || !data.sessionToken) {
        throw new Error(data.error || 'Invalid admin name or password.');
      }
      setPasscodeToken(data.sessionToken);
      setCurrentAdmin(data.admin ?? { id: 'admin', displayName: adminNameInput.trim() || 'Admin' });
      setPasscodeConfigured(true);
      setPasscodeInput('');
      setActionMsg(null);
      setActionError(null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setPasscodeToken(null);
    setCurrentAdmin(null);
    setPasscodeInput('');
    setSelectedDate(null);
    setActionMsg(null);
    setActionError(null);
    setActiveTab('calendar');
  };

  const selectedSlot = selectedDate ? calendarSlots[selectedDate] : undefined;
  const selectedStatus: CalendarStatus = selectedSlot?.status ?? 'available';

  const selectedBooking = useMemo(() => {
    if (!selectedDate) return null;
    if (selectedSlot?.bookingId) {
      const matched = bookings.find((b) => b.bookingId === selectedSlot.bookingId);
      if (matched) return matched;
    }
    return bookings.find((b) => b.eventDate === selectedDate && b.status !== 'cancelled') ?? null;
  }, [selectedDate, selectedSlot, bookings]);

  const updateCalendarStatus = async (
    dateStr: string,
    status: CalendarStatus,
    bookingId?: string
  ) => {
    if (!passcodeToken) return;
    setBusyDateAction(true);
    setActionMsg(null);
    setActionError(null);
    try {
      const resp = await fetch('/api/admin/calendar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${passcodeToken}`,
        },
        body: JSON.stringify({
          date: dateStr,
          status,
          bookingId: bookingId || '',
        }),
      });
      const data = (await resp.json()) as {
        error?: string;
        booking?: BookingRequest | null;
      };
      if (resp.status === 401) {
        handleLogout();
        setAuthError(data.error || 'Session expired. Please sign in again.');
        return;
      }
      if (!resp.ok) {
        throw new Error(data.error || 'Could not update calendar status.');
      }

      if (data.booking) {
        setBookings((prev) =>
          prev.map((b) => (b.bookingId === data.booking!.bookingId ? data.booking! : b))
        );
      } else {
        void loadBookings(passcodeToken);
      }

      onCalendarUpdated?.();

      const label =
        status === 'booked'
          ? `${dateStr} marked as ALREADY BOOKED.`
          : status === 'unavailable'
            ? `${dateStr} marked as BLOCKED / UNAVAILABLE.`
            : `${dateStr} is now AVAILABLE (Green).`;
      setActionMsg(label);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update schedule date.');
    } finally {
      setBusyDateAction(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeToken) return;
    setActionMsg(null);
    setActionError(null);

    const trimmedName = newAdminName.trim();
    const trimmedPass = newAdminPassword.trim();
    if (trimmedName.length < 2) {
      setActionError('Admin name must be at least 2 characters.');
      return;
    }
    if (trimmedPass.length < 4) {
      setActionError('Password must be at least 4 characters.');
      return;
    }
    if (trimmedPass !== newAdminConfirm.trim()) {
      setActionError('Password and Confirm Password do not match.');
      return;
    }

    setAddingAdmin(true);
    try {
      const resp = await fetch('/api/admin/admins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${passcodeToken}`,
        },
        body: JSON.stringify({
          adminName: trimmedName,
          password: trimmedPass,
        }),
      });
      const data = (await resp.json()) as {
        admin?: AdminAccountSummary;
        error?: string;
      };
      if (resp.status === 401) {
        handleLogout();
        setAuthError(data.error || 'Session expired. Please sign in again.');
        return;
      }
      if (!resp.ok || !data.admin) {
        throw new Error(data.error || 'Could not add new admin.');
      }

      setAdminsList((prev) => [...prev, data.admin!]);
      setNewAdminName('');
      setNewAdminPassword('');
      setNewAdminConfirm('');
      setActionMsg(
        `New admin "${data.admin.displayName}" added. They can now sign in with their name and password.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to create admin account.');
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (adm: AdminAccountSummary) => {
    if (!passcodeToken) return;
    setActionMsg(null);
    setActionError(null);
    setRemovingAdminId(adm.id);
    try {
      const resp = await fetch(`/api/admin/admins/${encodeURIComponent(adm.id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${passcodeToken}`,
        },
      });
      const data = (await resp.json()) as { error?: string };
      if (resp.status === 401) {
        handleLogout();
        setAuthError(data.error || 'Session expired. Please sign in again.');
        return;
      }
      if (!resp.ok) {
        throw new Error(data.error || 'Could not remove admin.');
      }
      setAdminsList((prev) => prev.filter((item) => item.id !== adm.id));
      setActionMsg(`Admin "${adm.displayName}" has been removed.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove admin.');
    } finally {
      setRemovingAdminId(null);
    }
  };

  if (passcodeConfigured === null) {
    return (
      <div className="min-h-screen bg-[#1B1410] text-[#FBF8F3] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl">Loading Admin Panel</p>
          <p className="text-xs text-[#FBF8F3]/65">Checking studio credentials...</p>
        </div>
      </div>
    );
  }

  // Name + Password Sign-In / First-Time Claim (NO Gmail verification)
  if (!passcodeToken) {
    const isFirstRunSetup = passcodeConfigured === false;
    return (
      <div className="min-h-screen bg-[#1B1410] text-[#FBF8F3] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full studio-dark-card rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#C59B43]">{COMPANY_NAME}</p>
              <h1 className="font-display text-3xl font-medium mt-0.5">
                {isFirstRunSetup ? 'Set Admin Credentials' : 'Admin Sign-In'}
              </h1>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="w-9 h-9 rounded-full border border-[#FBF8F3]/15 flex items-center justify-center hover:border-[#C59B43] cursor-pointer"
              aria-label="Return to website"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#FBF8F3]/75 leading-relaxed">
            {isFirstRunSetup
              ? 'First-time setup: create your admin name and password to open the calendar and admin tools.'
              : 'Enter your admin name and password to open the admin panel.'}
          </p>

          {authError && (
            <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs text-red-100 leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={handlePasscodeSubmit} className="space-y-4">
            {(isFirstRunSetup || requiresName) && (
              <div>
                <label htmlFor="adm-name" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                  Admin Name
                </label>
                <input
                  id="adm-name"
                  type="text"
                  required={isFirstRunSetup || requiresName}
                  autoFocus
                  maxLength={60}
                  value={adminNameInput}
                  onChange={(e) => setAdminNameInput(e.target.value)}
                  placeholder="Enter admin name"
                  className="w-full rounded-xl bg-[#1B1410] border border-[#FBF8F3]/15 px-3.5 py-3 text-sm text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
                />
              </div>
            )}

            <div>
              <label htmlFor="adm-passcode" className="block text-xs text-[#FBF8F3]/80 mb-1.5">
                Password
              </label>
              <input
                id="adm-passcode"
                type="password"
                required
                minLength={4}
                maxLength={128}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl bg-[#1B1410] border border-[#FBF8F3]/15 px-3.5 py-3 text-sm text-[#FBF8F3] focus:outline-none focus:border-[#C59B43]"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn || adminApiAvailable === false}
              className="w-full py-3.5 rounded-xl bg-[#C59B43] text-[#1B1410] text-sm font-bold hover:bg-[#FBF8F3] transition-colors cursor-pointer disabled:opacity-50"
            >
              {loggingIn
                ? 'Verifying...'
                : isFirstRunSetup
                  ? 'Save Credentials & Enter'
                  : 'Open Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1B1410] pb-16">
      <header className="sticky top-0 z-30 bg-[#1B1410] text-[#FBF8F3] px-4 sm:px-6 lg:px-10 py-4 border-b border-[#C59B43]/25">
        <div className="max-w-[1160px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-display text-xl sm:text-2xl font-medium block">
              {COMPANY_NAME} · Admin Panel
            </span>
            {currentAdmin && (
              <span className="text-[11px] text-[#C59B43]">
                Signed in as {currentAdmin.displayName}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('calendar');
                setActionMsg(null);
                setActionError(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'calendar'
                  ? 'bg-[#C59B43] text-[#1B1410]'
                  : 'border border-[#FBF8F3]/20 text-[#FBF8F3]/85 hover:border-[#C59B43]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>30-Day Calendar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('admins');
                setActionMsg(null);
                setActionError(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'admins'
                  ? 'bg-[#C59B43] text-[#1B1410]'
                  : 'border border-[#FBF8F3]/20 text-[#FBF8F3]/85 hover:border-[#C59B43]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add / Manage Admins</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              className="px-3.5 py-2 rounded-xl border border-[#FBF8F3]/20 text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#C59B43] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl border border-[#FBF8F3]/20 text-xs font-medium inline-flex items-center gap-1.5 hover:text-red-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 space-y-6">
        {actionMsg && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-5 py-3.5 text-xs sm:text-sm font-medium text-emerald-950 flex items-center justify-between gap-4">
            <span>{actionMsg}</span>
            <button
              type="button"
              onClick={() => setActionMsg(null)}
              className="text-emerald-800 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="rounded-2xl bg-red-50 border border-red-300 px-5 py-3.5 text-xs sm:text-sm font-medium text-red-950 flex items-center justify-between gap-4">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-red-800 hover:text-red-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'calendar' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 30-Day Rolling Calendar */}
            <div className="lg:col-span-7 studio-card rounded-3xl p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1B1410]/12">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1410]">
                    Next 30 Days Schedule
                  </h1>
                  <p className="text-xs font-mono-tabular text-[#5C4E45] mt-0.5">{rangeLabel}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 py-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-emerald-800">
                  <span className="w-2.5 h-2.5 rounded bg-emerald-600" />
                  <span>Available</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-800">
                  <span className="w-2.5 h-2.5 rounded bg-amber-500" />
                  <span>Pending</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-red-800">
                  <span className="w-2.5 h-2.5 rounded bg-red-600" />
                  <span>Already Booked</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#5C4E45]">
                  <span className="w-2.5 h-2.5 rounded bg-[#A99B8E]" />
                  <span>Blocked / Unavailable</span>
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                {rollingDays.map((entry) => {
                  const st: CalendarStatus = calendarSlots[entry.dateStr]?.status ?? 'available';
                  const colorCls =
                    st === 'booked'
                      ? 'bg-red-100 border-red-300 text-red-950'
                      : st === 'pending'
                        ? 'bg-amber-100 border-amber-300 text-amber-950'
                        : st === 'unavailable'
                          ? 'bg-[#F2ECE1] border-[#1B1410]/20 text-[#5C4E45]'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-950';

                  return (
                    <button
                      key={entry.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(entry.dateStr)}
                      className={`rounded-2xl border p-3 flex flex-col items-start justify-between gap-1.5 text-left cursor-pointer transition-all ${colorCls} ${
                        selectedDate === entry.dateStr
                          ? 'ring-2 ring-[#1B1410] ring-offset-2 ring-offset-[#FFFFFF]'
                          : ''
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[10px] font-semibold opacity-80">
                        <span>{entry.weekdayShort}</span>
                        <span>{entry.isToday ? 'Today' : entry.monthShort}</span>
                      </div>
                      <span className="font-mono-tabular text-xl sm:text-2xl font-bold leading-none">
                        {entry.dayNumber}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wide">
                        {st === 'unavailable'
                          ? 'BLOCKED'
                          : st === 'booked'
                            ? 'BOOKED'
                            : st === 'pending'
                              ? 'HOLD'
                              : 'OPEN'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Panel: Tap Any Date -> Direct Status Control */}
            <aside className="lg:col-span-5 studio-card rounded-3xl p-6 sm:p-7 space-y-5">
              {!selectedDate ? (
                <div className="py-12 text-center space-y-2.5">
                  <Calendar className="w-9 h-9 text-[#C59B43] mx-auto" />
                  <h2 className="font-display text-2xl font-semibold text-[#1B1410]">
                    Tap Any Date on Left
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C4E45] leading-relaxed">
                    Directly mark any date as <strong>Already Booked</strong>,{' '}
                    <strong>Blocked / Unavailable</strong>, or <strong>Available</strong>.
                  </p>
                </div>
              ) : (
                <>
                  <div className="border-b border-[#1B1410]/12 pb-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#5C4E45]">Selected Date</p>
                      <h2 className="font-display text-2xl font-semibold font-mono-tabular text-[#1B1410]">
                        {selectedDate}
                      </h2>
                      <p className="text-xs text-[#5C4E45] mt-0.5">
                        {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <span className="text-xs font-bold uppercase px-3 py-1.5 rounded-lg bg-[#1B1410] text-[#C59B43]">
                      {selectedStatus === 'unavailable'
                        ? 'Unavailable'
                        : selectedStatus === 'booked'
                          ? 'Booked'
                          : selectedStatus === 'pending'
                            ? 'Pending'
                            : 'Available'}
                    </span>
                  </div>

                  {selectedBooking && (
                    <div className="space-y-2 text-xs bg-[#FBF8F3] rounded-2xl p-4 border border-[#1B1410]/12">
                      <p className="font-bold text-[#1B1410] uppercase tracking-wider text-[11px]">
                        Linked Customer Request
                      </p>
                      <div className="flex justify-between">
                        <span className="text-[#5C4E45]">Client</span>
                        <span className="font-semibold">{selectedBooking.customerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5C4E45]">Phone</span>
                        <span className="font-mono-tabular">{selectedBooking.customerPhone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5C4E45]">Category</span>
                        <span>{selectedBooking.eventCategory}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5C4E45]">Venue</span>
                        <span className="text-right">{selectedBooking.eventLocation}</span>
                      </div>
                      <div className="pt-1 border-t border-[#1B1410]/10">
                        <span className="text-[#5C4E45] block mb-0.5">Services</span>
                        <p className="text-[#1B1410] font-medium">
                          {selectedBooking.selectedServices.join(', ')}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    {selectedStatus === 'pending' && (
                      <button
                        type="button"
                        disabled={busyDateAction}
                        onClick={() =>
                          updateCalendarStatus(selectedDate, 'booked', selectedBooking?.bookingId)
                        }
                        className="w-full py-3.5 px-4 rounded-xl bg-red-700 text-white text-xs sm:text-sm font-bold hover:bg-red-800 transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        <span>Confirm Booking (Already Booked)</span>
                      </button>
                    )}

                    {selectedStatus !== 'booked' && selectedStatus !== 'pending' && (
                      <button
                        type="button"
                        disabled={busyDateAction}
                        onClick={() =>
                          updateCalendarStatus(selectedDate, 'booked', selectedBooking?.bookingId)
                        }
                        className="w-full py-3.5 px-4 rounded-xl bg-red-700 text-white text-xs sm:text-sm font-bold hover:bg-red-800 transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Already Booked (Mark Red)</span>
                      </button>
                    )}

                    {selectedStatus !== 'unavailable' && (
                      <button
                        type="button"
                        disabled={busyDateAction}
                        onClick={() =>
                          updateCalendarStatus(
                            selectedDate,
                            'unavailable',
                            selectedBooking?.bookingId
                          )
                        }
                        className="w-full py-3.5 px-4 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-xs sm:text-sm font-bold hover:bg-[#5C4E45] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Block Date (Unavailable)</span>
                      </button>
                    )}

                    {selectedStatus !== 'available' && (
                      <button
                        type="button"
                        disabled={busyDateAction}
                        onClick={() =>
                          updateCalendarStatus(
                            selectedDate,
                            'available',
                            selectedBooking?.bookingId
                          )
                        }
                        className="w-full py-3.5 px-4 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-bold hover:bg-emerald-800 transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <CalendarCheck2 className="w-4 h-4" />
                        <span>Set Available Again (Green)</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </aside>
          </div>
        ) : (
          /* Add & Manage Admins Section */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 studio-card rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="border-b border-[#1B1410]/12 pb-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1B1410] text-[#C59B43] flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#1B1410]">
                    Add New Admin
                  </h1>
                  <p className="text-xs text-[#5C4E45]">
                    New admins sign in with Name &amp; Password only.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateAdmin} className="space-y-4">
                <div>
                  <label
                    htmlFor="new-adm-name"
                    className="block text-xs font-semibold text-[#1B1410] mb-1.5"
                  >
                    New Admin Name
                  </label>
                  <input
                    id="new-adm-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="e.g. Suresh Reddy"
                    className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm text-[#1B1410] focus:outline-none focus:border-[#C59B43]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-adm-pass"
                    className="block text-xs font-semibold text-[#1B1410] mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="new-adm-pass"
                    type="password"
                    required
                    minLength={4}
                    maxLength={128}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Minimum 4 characters"
                    className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm text-[#1B1410] focus:outline-none focus:border-[#C59B43]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-adm-confirm"
                    className="block text-xs font-semibold text-[#1B1410] mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="new-adm-confirm"
                    type="password"
                    required
                    minLength={4}
                    maxLength={128}
                    value={newAdminConfirm}
                    onChange={(e) => setNewAdminConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl bg-[#FBF8F3] border border-[#1B1410]/20 px-3.5 py-2.5 text-sm text-[#1B1410] focus:outline-none focus:border-[#C59B43]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={addingAdmin}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#1B1410] text-[#FBF8F3] text-sm font-bold hover:bg-[#5C4E45] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4 text-[#C59B43]" />
                  <span>{addingAdmin ? 'Adding Admin...' : 'Add Admin'}</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 studio-card rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="border-b border-[#1B1410]/12 pb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F2ECE1] text-[#1B1410] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1B1410]">
                      Active Admins ({adminsList.length})
                    </h2>
                    <p className="text-xs text-[#5C4E45]">
                      Authorized team members who can manage the 30-day schedule.
                    </p>
                  </div>
                </div>
              </div>

              {adminsLoading ? (
                <p className="text-xs text-[#5C4E45] py-6">Loading admin accounts...</p>
              ) : adminsList.length === 0 ? (
                <p className="text-xs text-[#5C4E45] py-6">No admins found.</p>
              ) : (
                <div className="space-y-3">
                  {adminsList.map((adm) => {
                    const isSelf = currentAdmin?.id === adm.id;
                    const canRemove = !adm.isPrimary && !adm.isEnv && !isSelf;
                    return (
                      <div
                        key={adm.id}
                        className="rounded-2xl bg-[#FBF8F3] border border-[#1B1410]/12 px-4 py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[#1B1410] text-[#C59B43] flex items-center justify-center shrink-0">
                            <Shield className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm text-[#1B1410] truncate">
                                {adm.displayName}
                              </span>
                              {adm.isPrimary && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#C59B43]/25 text-[#6E4F12]">
                                  Primary
                                </span>
                              )}
                              {isSelf && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5C4E45] mt-0.5">
                              {adm.isEnv
                                ? 'Configured via Environment Secret'
                                : `Added by ${adm.createdBy}`}
                            </p>
                          </div>
                        </div>

                        {canRemove ? (
                          <button
                            type="button"
                            disabled={removingAdminId === adm.id}
                            onClick={() => handleRemoveAdmin(adm)}
                            className="px-3 py-1.5 rounded-lg border border-red-300 bg-red-50 text-red-800 text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{removingAdminId === adm.id ? 'Removing...' : 'Remove'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#5C4E45] shrink-0">
                            {adm.isPrimary ? 'Protected' : 'Active'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
