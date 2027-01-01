'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AnimatedPanel, SLIDING_SPRING } from '@/components/ui/motion-primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Search,
  UserCheck,
  Users,
  User,
  Eye,
  GraduationCap,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Batch {
  id: string;
  name: string;
  code: string;
  mode?: string;
  fee?: number | null;
}

interface PendingBatchRequest {
  id: string;
  batchId: string;
  status: string;
  createdAt: string;
  batch: Batch | null;
}

interface UserRecord {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  address: string | null;
  dateOfBirth: string | null;
  academicCategory: string | null;
  preferredMode: string | null;
  preferredBatchId: string | null;
  preferredBatch: (Batch & { courseName?: string | null }) | null;
  isApproved: boolean;
  isActive: boolean;
  createdAt: string;
  enrollments: {
    id?: string;
    enrolledAt?: string;
    isActive?: boolean;
    batch: Batch | null;
    course?: { id: string; name: string } | null;
  }[];
  pendingBatchRequests?: PendingBatchRequest[];
}

function getUserBatches(u: UserRecord): Batch[] {
  const map = new Map<string, Batch>();
  for (const e of u.enrollments) {
    if (e.isActive !== false && e.batch) {
      map.set(e.batch.id, e.batch);
    }
  }
  if (u.preferredBatch) {
    map.set(u.preferredBatch.id, u.preferredBatch);
  }
  return Array.from(map.values());
}

export function UsersClient({
  initialUsers,
  batches,
  initialFilter = 'ALL',
}: {
  initialUsers: UserRecord[];
  batches: Batch[];
  initialFilter?: 'ALL' | 'PENDING' | 'NOT_ENROLLED' | 'ENROLLED';
}) {
  const router = useRouter();
  const [users, setUsers] = useState<UserRecord[]>(initialUsers);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'NOT_ENROLLED' | 'ENROLLED'>(initialFilter);
  const [detailUser, setDetailUser] = useState<UserRecord | null>(null);
  const [enrollTarget, setEnrollTarget] = useState<UserRecord | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [savingBatch, setSavingBatch] = useState(false);
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const enrolledCount = users.filter((u) => getUserBatches(u).length > 0).length;
  const pendingApprovalCount = users.filter(
    (u) => (u.pendingBatchRequests?.length || 0) > 0
  ).length;
  const signedInOnlyCount = users.length - enrolledCount;

  const filteredUsers = users.filter((u) => {
    const enrolledBatches = getUserBatches(u);
    const hasPending = (u.pendingBatchRequests?.length || 0) > 0;
    if (filter === 'PENDING' && !hasPending) return false;
    if (filter === 'ENROLLED' && enrolledBatches.length === 0) return false;
    if (filter === 'NOT_ENROLLED' && enrolledBatches.length > 0) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name && u.name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.phone && u.phone.toLowerCase().includes(q))
    );
  });

  const handleApprovePendingRequest = async (u: UserRecord, req: PendingBatchRequest) => {
    setActionUserId(u.id);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: u.id,
          batchId: req.batchId,
          isApproved: true,
        }),
      });
      if (!res.ok) {
        alert('Failed to approve batch request.');
        return;
      }

      const matchedBatch = batches.find((b) => b.id === req.batchId) || req.batch || null;
      const updateUser = (item: UserRecord): UserRecord => {
        const alreadyHasEnrollment = item.enrollments.some(
          (e) => e.isActive !== false && e.batch?.id === req.batchId
        );
        return {
          ...item,
          isApproved: true,
          preferredBatchId: req.batchId,
          preferredBatch: matchedBatch,
          pendingBatchRequests: (item.pendingBatchRequests || []).filter(
            (r) => r.batchId !== req.batchId
          ),
          enrollments:
            matchedBatch && !alreadyHasEnrollment
              ? [
                  ...item.enrollments,
                  { batch: matchedBatch, isActive: true, enrolledAt: new Date().toISOString() },
                ]
              : item.enrollments,
        };
      };
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updateUser(item) : item)));
      setDetailUser((prev) => (prev && prev.id === u.id ? updateUser(prev) : prev));
      router.refresh();
    } catch {
      alert('Network error while approving batch request.');
    } finally {
      setActionUserId(null);
    }
  };

  const handleApproveAllPending = async (u: UserRecord) => {
    const requests = u.pendingBatchRequests || [];
    if (requests.length === 0) return;
    setActionUserId(u.id);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: u.id,
          approveAllPending: true,
          isApproved: true,
        }),
      });
      if (!res.ok) {
        alert('Failed to approve all batch requests.');
        return;
      }

      const updateUser = (item: UserRecord): UserRecord => {
        const existingIds = new Set(
          item.enrollments.filter((e) => e.isActive !== false && e.batch).map((e) => e.batch!.id)
        );
        const addedEnrollments = requests
          .map((r) => batches.find((b) => b.id === r.batchId) || r.batch)
          .filter((b): b is Batch => Boolean(b && !existingIds.has(b.id)))
          .map((b) => ({ batch: b, isActive: true, enrolledAt: new Date().toISOString() }));

        const firstBatch = batches.find((b) => b.id === requests[0].batchId) || requests[0].batch || null;
        return {
          ...item,
          isApproved: true,
          preferredBatchId: requests[0].batchId,
          preferredBatch: firstBatch,
          pendingBatchRequests: [],
          enrollments: [...item.enrollments, ...addedEnrollments],
        };
      };
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updateUser(item) : item)));
      setDetailUser((prev) => (prev && prev.id === u.id ? updateUser(prev) : prev));
      router.refresh();
    } catch {
      alert('Network error while approving batch requests.');
    } finally {
      setActionUserId(null);
    }
  };

  const handleRejectPendingRequest = async (u: UserRecord, req: PendingBatchRequest) => {
    setActionUserId(u.id);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: u.id,
          rejectRequestBatchId: req.batchId,
        }),
      });
      if (!res.ok) {
        alert('Failed to reject batch request.');
        return;
      }

      const updateUser = (item: UserRecord): UserRecord => ({
        ...item,
        pendingBatchRequests: (item.pendingBatchRequests || []).filter(
          (r) => r.batchId !== req.batchId
        ),
      });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updateUser(item) : item)));
      setDetailUser((prev) => (prev && prev.id === u.id ? updateUser(prev) : prev));
      router.refresh();
    } catch {
      alert('Network error while rejecting batch request.');
    } finally {
      setActionUserId(null);
    }
  };

  const openEnrollModal = (u: UserRecord) => {
    const currentBatches = getUserBatches(u);
    const pendingBatch = u.pendingBatchRequests?.[0]?.batch || null;
    setEnrollTarget(u);
    setSelectedBatchId(currentBatches[0]?.id || pendingBatch?.id || batches[0]?.id || '');
  };

  const handleSaveBatch = async () => {
    if (!enrollTarget || !selectedBatchId) return;
    setSavingBatch(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: enrollTarget.id,
          batchId: selectedBatchId,
          isApproved: true,
        }),
      });
      if (!res.ok) {
        alert('Failed to enroll user in batch.');
        return;
      }

      const matchedBatch = batches.find((b) => b.id === selectedBatchId) || null;
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== enrollTarget.id) return u;
          const hasBatch = u.enrollments.some(
            (e) => e.isActive !== false && e.batch?.id === selectedBatchId
          );
          return {
            ...u,
            isApproved: true,
            preferredBatchId: selectedBatchId,
            preferredBatch: matchedBatch,
            pendingBatchRequests: (u.pendingBatchRequests || []).filter(
              (r) => r.batchId !== selectedBatchId
            ),
            enrollments:
              matchedBatch && !hasBatch
                ? [
                    ...u.enrollments,
                    { batch: matchedBatch, isActive: true, enrolledAt: new Date().toISOString() },
                  ]
                : u.enrollments,
          };
        })
      );
      setEnrollTarget(null);
      router.refresh();
    } catch {
      alert('Network error while enrolling user.');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleRemoveBatch = async () => {
    if (!enrollTarget) return;
    setSavingBatch(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: enrollTarget.id,
          batchId: null,
          unenroll: true,
        }),
      });
      if (!res.ok) {
        alert('Failed to remove user from batch.');
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === enrollTarget.id
            ? {
                ...u,
                preferredBatchId: null,
                preferredBatch: null,
                enrollments: [],
              }
            : u
        )
      );
      setEnrollTarget(null);
      router.refresh();
    } catch {
      alert('Network error while removing batch.');
    } finally {
      setSavingBatch(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-7 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl sm:text-3xl font-extrabold text-navy">Registered Users</h1>
          <p className="text-muted-foreground text-xs sm:text-base mt-1">
            Every signed-in &amp; registered user. Enroll a user into a specific batch to add them to the Students list.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3.5 top-3 sm:top-3.5 text-muted-foreground" />
            <Input
              placeholder="Search users by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 w-full sm:w-[290px]"
            />
          </div>
          <Link href="/dashboard/admin/students" prefetch={false}>
            <Button variant="outline" className="w-full sm:w-auto gap-2">
              <Users className="h-4 w-4 text-primary" />
              <span>View Student List ({enrolledCount})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
        <Card className="p-3.5 sm:p-5">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Users
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-heading font-extrabold text-navy tabular-nums">
            {users.length}
          </div>
        </Card>

        <Card className="p-3.5 sm:p-5">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-cyan-light text-navy flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Signed-In Only
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-heading font-extrabold text-navy tabular-nums">
            {signedInOnlyCount}
          </div>
        </Card>

        <Card className="p-3.5 sm:p-5 col-span-2 sm:col-span-1">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Enrolled (Students)
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-heading font-extrabold text-navy tabular-nums">
            {enrolledCount}
          </div>
        </Card>
      </div>

      {/* Filter Pills */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border bg-card/80 p-1.5 shadow-sm">
        {[
          { key: 'ALL' as const, label: `All Users (${users.length})` },
          {
            key: 'PENDING' as const,
            label: `Pending Approvals (${pendingApprovalCount})`,
            hasClock: true,
            highlight: pendingApprovalCount > 0,
          },
          { key: 'NOT_ENROLLED' as const, label: `Not Enrolled (${signedInOnlyCount})` },
          { key: 'ENROLLED' as const, label: `Enrolled in Batch (${enrolledCount})` },
        ].map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors duration-200 active:scale-[0.97] ${
                active
                  ? 'text-white'
                  : tab.highlight
                  ? 'text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
                  : 'text-muted-foreground hover:text-navy hover:bg-background/70'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-users-filter-tab"
                  transition={SLIDING_SPRING}
                  className="absolute inset-0 rounded-xl bg-navy dark:bg-primary shadow-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {tab.hasClock && <Clock className="h-3.5 w-3.5" />}
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Users Table */}
      <AnimatedPanel panelKey={filter}>
        <div className="table-shell">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left p-3 sm:p-4 font-semibold">User</th>
              <th className="text-left p-3 sm:p-4 font-semibold">Email / Phone</th>
              <th className="text-left p-3 sm:p-4 font-semibold">Class / Mode</th>
              <th className="text-left p-3 sm:p-4 font-semibold">Batch Enrollment</th>
              <th className="text-right p-3 sm:p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filteredUsers.map((u) => {
              const enrolledBatches = getUserBatches(u);
              const pendingRequests = u.pendingBatchRequests || [];
              const isBusy = actionUserId === u.id;
              return (
                <tr key={u.id} className="hover:bg-primary-light/30 transition-colors">
                  <td className="p-3 sm:p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-navy flex items-center justify-center text-lime text-xs font-extrabold shrink-0">
                        {u.name
                          ? u.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .toUpperCase()
                              .slice(0, 2)
                          : '?'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-navy truncate">{u.name || 'Unnamed User'}</div>
                        <div className="text-xs text-muted-foreground">
                          Signed up {new Date(u.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 sm:p-4 text-muted-foreground">
                    <div className="text-foreground font-medium">{u.email}</div>
                    <div className="text-xs">{u.phone || 'Profile incomplete / No phone'}</div>
                  </td>
                  <td className="p-3 sm:p-4">
                    {u.academicCategory ? (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-primary-light text-primary border-primary/15">
                        {u.academicCategory.replace(/_/g, ' ')}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-3 sm:p-4">
                    <div className="flex flex-col items-start gap-1.5">
                      {enrolledBatches.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {enrolledBatches.map((batch) => (
                            <span
                              key={batch.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-success-light text-success border-success/20"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>{batch.name}</span>
                            </span>
                          ))}
                        </div>
                      ) : pendingRequests.length === 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-muted text-muted-foreground border-border">
                          Not Enrolled
                        </span>
                      ) : null}

                      {pendingRequests.map((pendingReq) => (
                        <div
                          key={pendingReq.id || pendingReq.batchId}
                          className="flex flex-wrap items-center gap-1.5"
                        >
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>Requested: {pendingReq.batch?.name || 'Batch'}</span>
                          </span>
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleApprovePendingRequest(u, pendingReq)}
                            className="h-7 px-2.5 text-[11px] bg-success hover:bg-success/90 text-white rounded-full"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <UserCheck className="h-3 w-3" />
                            )}
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleRejectPendingRequest(u, pendingReq)}
                            className="h-7 px-2.5 text-[11px] text-destructive border-destructive/30 hover:bg-destructive-light rounded-full"
                          >
                            Reject
                          </Button>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 sm:p-4 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      {pendingRequests.length > 1 && (
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleApproveAllPending(u)}
                          className="text-xs bg-success hover:bg-success/90 text-white"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          Approve All ({pendingRequests.length})
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDetailUser(u)}
                        className="text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                      <Button
                        size="sm"
                        variant={enrolledBatches.length > 0 || pendingRequests.length > 0 ? 'outline' : 'default'}
                        onClick={() => openEnrollModal(u)}
                        className="text-xs"
                      >
                        <GraduationCap className="h-3.5 w-3.5" />
                        {enrolledBatches.length > 0 ? 'Add / Manage Batch' : 'Enroll in Batch'}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-muted-foreground">
                  No users found matching your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </AnimatedPanel>

      {/* Enroll / Assign Batch Modal */}
      <Dialog open={!!enrollTarget} onOpenChange={(open) => !open && setEnrollTarget(null)}>
        <DialogContent className="sm:max-w-[460px]">
          {enrollTarget && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {getUserBatches(enrollTarget).length > 0 ? 'Add / Manage Batch Enrollment' : 'Enroll User into Batch'}
                </DialogTitle>
                <DialogDescription>
                  Assigning a batch adds{' '}
                  <span className="font-semibold text-navy">
                    {enrollTarget.name || enrollTarget.email}
                  </span>{' '}
                  to the Admin Students list and enables batch access.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="user-batch-select">Select Batch</Label>
                  <select
                    id="user-batch-select"
                    className="input"
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                  >
                    <option value="">-- Choose a Batch --</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code}){b.fee != null ? ` — ${formatCurrency(b.fee)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  {getUserBatches(enrollTarget).length > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={savingBatch}
                      onClick={handleRemoveBatch}
                      className="text-destructive border-destructive/30 hover:bg-destructive-light"
                    >
                      Remove All Batches
                    </Button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEnrollTarget(null)}
                      disabled={savingBatch}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={!selectedBatchId || savingBatch}
                      onClick={handleSaveBatch}
                    >
                      {savingBatch ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        'Enroll Student'
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* User Details Modal */}
      <Dialog open={!!detailUser} onOpenChange={(open) => !open && setDetailUser(null)}>
        <DialogContent className="sm:max-w-[580px]">
          {detailUser && (
            <>
              <DialogHeader>
                <DialogTitle>{detailUser.name || 'Unnamed User'}</DialogTitle>
                <DialogDescription>
                  {detailUser.email || '—'} • Signed up {formatDate(detailUser.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <UserDetailItem icon={<Mail className="h-4 w-4" />} label="Email" value={detailUser.email || '—'} />
                <UserDetailItem icon={<Phone className="h-4 w-4" />} label="Phone" value={detailUser.phone || 'Not provided'} />
                <UserDetailItem
                  icon={<GraduationCap className="h-4 w-4" />}
                  label="Academic Category"
                  value={detailUser.academicCategory ? detailUser.academicCategory.replace(/_/g, ' ') : 'Not set'}
                />
                <UserDetailItem
                  icon={<Users className="h-4 w-4" />}
                  label="Enrolled Batch(es)"
                  value={
                    getUserBatches(detailUser).length > 0
                      ? getUserBatches(detailUser).map((b) => b.name).join(', ')
                      : 'Not Enrolled'
                  }
                />
                <UserDetailItem
                  icon={<Calendar className="h-4 w-4" />}
                  label="Date of Birth"
                  value={detailUser.dateOfBirth ? formatDate(detailUser.dateOfBirth) : 'Not set'}
                />
                <UserDetailItem
                  icon={<MapPin className="h-4 w-4" />}
                  label="Address"
                  value={detailUser.address || 'Not provided'}
                />
              </div>

              {(detailUser.pendingBatchRequests?.length || 0) > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Pending Batch Applications ({detailUser.pendingBatchRequests!.length})
                  </p>
                  <div className="space-y-2">
                    {detailUser.pendingBatchRequests!.map((req) => (
                      <div
                        key={req.id || req.batchId}
                        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10"
                      >
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-navy">
                          <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>{req.batch?.name || 'Batch'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            disabled={actionUserId === detailUser.id}
                            onClick={() => handleApprovePendingRequest(detailUser, req)}
                            className="h-7 px-3 text-xs bg-success hover:bg-success/90 text-white"
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actionUserId === detailUser.id}
                            onClick={() => handleRejectPendingRequest(detailUser, req)}
                            className="h-7 px-3 text-xs text-destructive border-destructive/30 hover:bg-destructive-light"
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  onClick={() => {
                    const target = detailUser;
                    setDetailUser(null);
                    openEnrollModal(target);
                  }}
                >
                  <GraduationCap className="h-4 w-4" />
                  {getUserBatches(detailUser).length > 0 ? 'Add / Manage Batch' : 'Enroll in Batch'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDetailUser(null)}>
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UserDetailItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-border/70 bg-background/60">
      <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center text-primary shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="text-xs sm:text-sm font-semibold text-navy break-words mt-0.5">{value}</div>
      </div>
    </div>
  );
}
