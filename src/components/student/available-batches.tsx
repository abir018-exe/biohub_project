'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, GraduationCap, MapPin, Users, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStudentProfile } from '@/components/student/profile-completion-provider';

export interface JoinableBatchItem {
  id: string;
  name: string;
  code: string;
  category: string;
  mode: string;
  description: string | null;
  location: string | null;
  courseName: string | null;
}

export function AvailableBatches({
  batches,
  joinedBatchIds,
  pendingBatchIds = [],
}: {
  batches: JoinableBatchItem[];
  joinedBatchIds: string[];
  pendingBatchIds?: string[];
}) {
  const router = useRouter();
  const { isProfileComplete, openProfileModal } = useStudentProfile();
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [localPendingIds, setLocalPendingIds] = useState<string[]>(pendingBatchIds);

  useEffect(() => {
    setLocalPendingIds(pendingBatchIds);
  }, [pendingBatchIds]);

  if (batches.length === 0) return null;

  const handleJoinBatch = async (batch: JoinableBatchItem) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isProfileComplete) {
      openProfileModal(
        `Please complete your student profile details before requesting to join "${batch.name}".`
      );
      return;
    }

    setJoiningId(batch.id);
    try {
      const res = await fetch('/api/student/join-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId: batch.id }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data?.code === 'PROFILE_INCOMPLETE') {
          openProfileModal(data.message);
          return;
        }
        setErrorMsg(data.message || 'Could not submit join request. Please try again.');
        return;
      }

      if (data.pendingApproval) {
        setLocalPendingIds((prev) => (prev.includes(batch.id) ? prev : [...prev, batch.id]));
        setSuccessMsg(
          data.message ||
            `Join request sent for "${batch.name}". Waiting for admin approval.`
        );
      }

      router.refresh();
    } catch {
      setErrorMsg('Network error while submitting batch request.');
    } finally {
      setJoiningId(null);
    }
  };

  const activePendingCount = localPendingIds.filter((id) => !joinedBatchIds.includes(id)).length;

  return (
    <div className="space-y-4 pt-2">
      <div>
        <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-navy">
          Available Batches
        </h2>
        <p className="text-muted-foreground text-sm mt-1">
          Request to join a batch below. Once the Admin approves your request, you will automatically be enrolled.
        </p>
      </div>

      {activePendingCount > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs sm:text-sm font-medium flex items-center gap-2.5">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            Your batch request{activePendingCount > 1 ? 's are' : ' is'} waiting for Admin approval. Once approved, you will automatically join the requested batch.
          </span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-success-light border border-success/25 text-success text-sm font-medium">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-destructive-light border border-destructive/25 text-destructive text-sm font-medium">
          {errorMsg}
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {batches.map((batch) => {
          const isJoined = joinedBatchIds.includes(batch.id);
          const isPending = !isJoined && localPendingIds.includes(batch.id);

          return (
            <Card key={batch.id} className="p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-primary-light text-primary border border-primary/15">
                    {batch.category.replace(/_/g, ' ')}
                  </span>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      batch.mode === 'ONLINE'
                        ? 'bg-navy text-lime'
                        : 'bg-accent-light text-navy border border-accent'
                    }`}
                  >
                    {batch.mode}
                  </span>
                </div>

                <h3 className="font-heading font-bold text-navy text-lg">{batch.name}</h3>
                {batch.courseName && (
                  <p className="text-xs font-semibold text-primary mt-0.5">{batch.courseName}</p>
                )}
                {batch.description && (
                  <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                    {batch.description}
                  </p>
                )}

                <div className="mt-4 space-y-2 p-3.5 rounded-xl bg-background border border-border/60 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <Users className="w-4 h-4 text-primary shrink-0" />
                    <span>Code: {batch.code}</span>
                  </div>
                  {batch.location && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4 text-primary shrink-0" />
                      <span>{batch.location}</span>
                    </div>
                  )}
                </div>
              </div>

              {isJoined ? (
                <div className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-success-light text-success text-sm font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  Joined Batch
                </div>
              ) : isPending ? (
                <div className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-sm font-bold">
                  <Clock className="w-4 h-4 shrink-0" />
                  Pending Admin Approval
                </div>
              ) : (
                <Button
                  type="button"
                  onClick={() => handleJoinBatch(batch)}
                  disabled={joiningId === batch.id}
                  className="w-full rounded-xl font-bold"
                >
                  {joiningId === batch.id ? (
                    'Submitting Request...'
                  ) : (
                    <>
                      <GraduationCap className="w-4 h-4" />
                      <span>Join Batch</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
