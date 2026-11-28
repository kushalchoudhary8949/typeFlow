import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Ban,
  CheckCircle2,
  Download,
  Eye,
  Search,
  Trash2,
} from 'lucide-react';
import {
  buildUsersCsv,
  filterAndSortAdminUsers,
  type DateRangePreset,
  type EnrichedAdminUser,
  type UserFilterOptions,
  type UserSortField,
  type UserStatus,
} from '../../utils/adminMetrics';

interface AdminUsersSectionProps {
  users: EnrichedAdminUser[];
  currentAdminUid?: string;
  mutatingId: string | null;
  onSelectUser: (user: EnrichedAdminUser) => void;
  onToggleStatus: (user: EnrichedAdminUser, nextStatus: 'active' | 'suspended') => Promise<void>;
  onDeleteUser: (user: EnrichedAdminUser) => Promise<void>;
  onLogExport: (reportName: string, rowCount: number) => Promise<void>;
}

const PAGE_SIZE = 12;

export function AdminUsersSection({
  users,
  currentAdminUid,
  mutatingId,
  onSelectUser,
  onToggleStatus,
  onDeleteUser,
  onLogExport,
}: AdminUsersSectionProps) {
  const [filters, setFilters] = useState<UserFilterOptions>({
    search: '',
    status: 'all',
    datePreset: 'all',
    sortBy: 'lastActiveAt',
    sortDir: 'desc',
  });
  const [page, setPage] = useState(1);
  const [confirmModal, setConfirmModal] = useState<{
    type: 'suspend' | 'reactivate' | 'delete';
    user: EnrichedAdminUser;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredUsers = useMemo(
    () => filterAndSortAdminUsers(users, filters),
    [users, filters]
  );

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function updateFilter<K extends keyof UserFilterOptions>(key: K, val: UserFilterOptions[K]) {
    setFilters((prev) => ({ ...prev, [key]: val }));
    setPage(1);
  }

  async function handleConfirmAction() {
    if (!confirmModal) return;
    setActionError(null);
    try {
      if (confirmModal.type === 'delete') {
        await onDeleteUser(confirmModal.user);
      } else if (confirmModal.type === 'suspend') {
        await onToggleStatus(confirmModal.user, 'suspended');
      } else {
        await onToggleStatus(confirmModal.user, 'active');
      }
      setConfirmModal(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    }
  }

  function handleExportCsv() {
    const csv = buildUsersCsv(filteredUsers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `horsetyping-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    void onLogExport('Users Directory', filteredUsers.length);
  }

  const statusBadge = (u: EnrichedAdminUser) => {
    if (u.effectiveStatus === 'suspended') {
      return (
        <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:border-[#ca4754]/50 dark:bg-[#ca4754]/15 dark:text-[#f28b95]">
          Suspended
        </span>
      );
    }
    if (u.effectiveStatus === 'inactive') {
      return (
        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-[#3d4044] dark:bg-[#323437] dark:text-[#9ea0a6]">
          Inactive
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-[#7ec699]/40 dark:bg-[#7ec699]/10 dark:text-[#7ec699]">
        {u.isCurrentlyOnline && (
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        )}
        Active
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-[#3d4044] dark:bg-[#26282b]">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-[#646669]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search users by name, email, or user ID"
              placeholder="Search name, email, or ID..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5] dark:placeholder:text-[#646669] dark:focus:border-[#e2b714]"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value as 'all' | UserStatus)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-amber-500 focus:outline-none dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            aria-label="Filter by registration date"
            value={filters.datePreset}
            onChange={(e) => updateFilter('datePreset', e.target.value as DateRangePreset)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-amber-500 focus:outline-none dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
          >
            <option value="all">All Registration Dates</option>
            <option value="today">Registered Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Sort users by"
              value={filters.sortBy}
              onChange={(e) => updateFilter('sortBy', e.target.value as UserSortField)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-amber-500 focus:outline-none dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
            >
              <option value="lastActiveAt">Sort: Last Active</option>
              <option value="createdAt">Sort: Registration Date</option>
              <option value="avgWpm">Sort: Average WPM</option>
              <option value="bestWpm">Sort: Best WPM</option>
              <option value="avgAccuracy">Sort: Accuracy</option>
              <option value="totalTests">Sort: Total Tests</option>
            </select>
            <button
              type="button"
              onClick={() =>
                updateFilter('sortDir', filters.sortDir === 'desc' ? 'asc' : 'desc')
              }
              aria-label={`Sort direction: ${filters.sortDir === 'desc' ? 'descending' : 'ascending'}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 hover:border-slate-300 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]"
            >
              <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="uppercase">{filters.sortDir}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredUsers.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e2b714] px-3.5 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV ({filteredUsers.length})
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#3d4044] dark:bg-[#26282b]">
        {pagedUsers.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-[#9ea0a6]">
            {users.length === 0
              ? 'No users registered in HorseTyping yet.'
              : 'No users match the active search or filter criteria.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#9ea0a6]">
                  <th className="px-4 py-3 font-medium">User ID</th>
                  <th className="px-4 py-3 font-medium">Full Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                  <th className="px-4 py-3 font-medium">Last Active</th>
                  <th className="px-4 py-3 font-medium text-right">Total Tests</th>
                  <th className="px-4 py-3 font-medium text-right">Avg WPM</th>
                  <th className="px-4 py-3 font-medium text-right">Accuracy</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#3d4044]/70">
                {pagedUsers.map((u) => {
                  const isSelf = u.uid === currentAdminUid;
                  const busy = mutatingId === u.uid;
                  return (
                    <tr
                      key={u.uid}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#323437]/50"
                    >
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
                        <span title={u.uid}>{u.uid.slice(0, 10)}…</span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectUser(u)}
                          className="font-semibold text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
                        >
                          {u.name}
                        </button>
                        {u.role === 'admin' && (
                          <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-[#e2b714]/15 dark:text-[#e2b714]">
                            Admin
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-[#9ea0a6]">{u.email}</td>
                      <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-[#9ea0a6]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-[#9ea0a6]">
                        {new Date(u.lastActiveAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800 dark:text-[#d1d0c5]">
                        {u.totalTests}
                        {u.totalPracticeSessions > 0 && (
                          <span className="ml-1 text-[10px] text-slate-400 dark:text-[#646669]">
                            (+{u.totalPracticeSessions}p)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-amber-600 dark:text-[#e2b714]">
                        {u.avgWpm}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-600 dark:text-[#7ec699]">
                        {u.avgAccuracy}%
                      </td>
                      <td className="px-4 py-3">{statusBadge(u)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectUser(u)}
                            aria-label={`View profile for ${u.name}`}
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:border-amber-500 hover:text-amber-600 dark:border-[#3d4044] dark:text-[#9ea0a6] dark:hover:border-[#e2b714] dark:hover:text-[#e2b714]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          {!isSelf && (
                            <>
                              {u.effectiveStatus === 'suspended' ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    setConfirmModal({ type: 'reactivate', user: u })
                                  }
                                  aria-label={`Reactivate ${u.name}`}
                                  className="rounded-md border border-emerald-200 p-1.5 text-emerald-600 hover:bg-emerald-50 disabled:opacity-40 dark:border-[#7ec699]/40 dark:text-[#7ec699] dark:hover:bg-[#7ec699]/10"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setConfirmModal({ type: 'suspend', user: u })}
                                  aria-label={`Suspend ${u.name}`}
                                  className="rounded-md border border-amber-200 p-1.5 text-amber-600 hover:bg-amber-50 disabled:opacity-40 dark:border-[#e2b714]/40 dark:text-[#e2b714] dark:hover:bg-[#e2b714]/10"
                                >
                                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirmModal({ type: 'delete', user: u })}
                                aria-label={`Delete ${u.name}`}
                                className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-[#ca4754]/50 dark:text-[#f28b95] dark:hover:bg-[#ca4754]/15"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredUsers.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#9ea0a6]">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredUsers.length)} of {filteredUsers.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40 dark:border-[#3d4044] dark:hover:bg-[#323437]"
              >
                Previous
              </button>
              <span className="font-mono">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40 dark:border-[#3d4044] dark:hover:bg-[#323437]"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl dark:border-[#3d4044] dark:bg-[#26282b] dark:text-[#d1d0c5]">
            <h3 id="confirm-action-title" className="text-base font-bold">
              {confirmModal.type === 'delete'
                ? 'Delete User Account?'
                : confirmModal.type === 'suspend'
                  ? 'Suspend User Account?'
                  : 'Reactivate User Account?'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-[#9ea0a6]">
              {confirmModal.type === 'delete'
                ? `This permanently deletes ${confirmModal.user.name} (${confirmModal.user.email}) and all ${confirmModal.user.totalSessions} saved test records from Firestore. This action is recorded in the audit log and cannot be undone.`
                : confirmModal.type === 'suspend'
                  ? `Suspending ${confirmModal.user.name} (${confirmModal.user.email}) immediately blocks new test submissions and profile modifications.`
                  : `Reactivating ${confirmModal.user.name} (${confirmModal.user.email}) restores full typing and account privileges.`}
            </p>
            {actionError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-[#f28b95]">{actionError}</p>
            )}
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  setActionError(null);
                }}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#3d4044] dark:text-[#d1d0c5] dark:hover:bg-[#323437]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={mutatingId === confirmModal.user.uid}
                onClick={() => void handleConfirmAction()}
                className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                  confirmModal.type === 'delete'
                    ? 'bg-[#ca4754] text-white hover:bg-[#b53d49]'
                    : confirmModal.type === 'suspend'
                      ? 'bg-amber-600 text-white hover:bg-amber-700'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {mutatingId === confirmModal.user.uid
                  ? 'Applying...'
                  : confirmModal.type === 'delete'
                    ? 'Confirm Delete'
                    : confirmModal.type === 'suspend'
                      ? 'Confirm Suspend'
                      : 'Confirm Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
