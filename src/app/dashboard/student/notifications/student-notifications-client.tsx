'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Medal,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import {
  BIOHUB_NOTIF_PERMISSION_EVENT,
  BIOHUB_NOTIF_SUMMARY_EVENT,
} from '@/components/student/live-notifications';
import { BatchChatPanel } from '@/components/chat/batch-chat-panel';
import type { ChatMessageDTO, ChatRoomSummary } from '@/lib/chat-cleanup';

export interface SerializedNotification {
  id: string;
  title: string;
  message: string | null;
  type: string;
  userId: string | null;
  batchId: string | null;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export interface SerializedAnnouncementAttempt {
  id: string;
  userId: string;
  rank: number;
  studentName: string;
  batchName: string | null;
  score: number;
  totalMarks: number;
  percentage: number;
  remarks: string | null;
}

export interface SerializedAnnouncement {
  id: string;
  title: string;
  content: string | null;
  batchId: string | null;
  createdAt: string;
  batchName: string | null;
  mockTest: {
    id: string;
    title: string;
    testMode: string;
    totalMarks: number;
    attempts: SerializedAnnouncementAttempt[];
  } | null;
}

export function MarkReadButton({
  id,
  onMarked,
}: {
  id: string;
  onMarked?: (id: string) => void;
}) {
  const [done, setDone] = useState(false);

  const handleMark = async () => {
    setDone(true);
    onMarked?.(id);
    await fetch('/api/student/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  };

  if (done) return null;

  return (
    <Button variant="ghost" size="sm" onClick={handleMark} className="h-7 px-2 text-xs">
      <Check className="h-3.5 w-3.5" />
      Mark Read
    </Button>
  );
}

export function StudentNotificationsLiveView({
  initialNotifications,
  initialAnnouncements,
  userId,
  chatRooms,
  initialChatRoomId,
  initialChatMessages,
}: {
  initialNotifications: SerializedNotification[];
  initialAnnouncements: SerializedAnnouncement[];
  userId: string;
  chatRooms: ChatRoomSummary[];
  initialChatRoomId: string;
  initialChatMessages: ChatMessageDTO[];
}) {
  const [notifications, setNotifications] = useState<SerializedNotification[]>(initialNotifications);
  const [announcements, setAnnouncements] = useState<SerializedAnnouncement[]>(initialAnnouncements);
  const [refreshing, setRefreshing] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const syncFromServer = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch('/api/student/notifications', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
      if (Array.isArray(data.announcements)) {
        setAnnouncements(data.announcements);
      }
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      // ignore transient network errors
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
    } else {
      setPermission(Notification.permission);
    }
    setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

    const handlePermissionEvent = () => {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPermission(Notification.permission);
      }
    };

    const handleSummaryEvent = () => {
      syncFromServer(false);
    };

    window.addEventListener(BIOHUB_NOTIF_PERMISSION_EVENT, handlePermissionEvent);
    window.addEventListener(BIOHUB_NOTIF_SUMMARY_EVENT, handleSummaryEvent);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromServer(false);
      }
    }, 10_000);

    return () => {
      clearInterval(interval);
      window.removeEventListener(BIOHUB_NOTIF_PERMISSION_EVENT, handlePermissionEvent);
      window.removeEventListener(BIOHUB_NOTIF_SUMMARY_EVENT, handleSummaryEvent);
    };
  }, [syncFromServer]);

  const handleEnableBrowserAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    setRequestingPermission(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      window.localStorage.setItem(`biohub:notif-prompt:${userId}`, result);
      window.dispatchEvent(new CustomEvent(BIOHUB_NOTIF_PERMISSION_EVENT, { detail: result }));
      if (result === 'granted') {
        try {
          new Notification('BioHub Live Notifications Enabled', {
            body: 'You will now receive instant alerts for live classes, notes, mock tests, and rank boards.',
            icon: '/images/biohub-logo.jpg?v=2',
            tag: 'biohub-welcome',
          });
        } catch {
          // ignore
        }
      }
    } finally {
      setRequestingPermission(false);
    }
  };

  const handleMarkedRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Batch Chat, Notices &amp; Rank Board
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Chat and reply inside your batch room, view Admin notices, and check rank boards (messages &amp; alerts auto-delete after 24h)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-border/80 text-xs font-semibold text-navy shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
            </span>
            <span>Live</span>
            {lastSyncedAt && (
              <span className="text-muted-foreground font-normal tabular-nums">
                · {lastSyncedAt}
              </span>
            )}
          </div>

          {permission === 'default' && (
            <Button
              size="sm"
              onClick={handleEnableBrowserAlerts}
              disabled={requestingPermission}
            >
              <BellRing className="h-4 w-4" />
              {requestingPermission ? 'Requesting...' : 'Enable Browser Alerts'}
            </Button>
          )}

          {permission === 'granted' && (
            <Badge className="bg-success-light text-success border-success/20 py-1.5 px-3 gap-1.5">
              <BellRing className="h-3.5 w-3.5" />
              Browser Alerts On
            </Badge>
          )}

          {permission === 'denied' && (
            <Badge variant="outline" className="py-1.5 px-3 gap-1.5 text-muted-foreground">
              <BellOff className="h-3.5 w-3.5" />
              Browser Alerts Blocked (Enable in Site Settings)
            </Badge>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => syncFromServer(true)}
            disabled={refreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Separated Batch Chat & Notices Section */}
      <BatchChatPanel
        portal="student"
        initialRooms={chatRooms}
        initialRoomId={initialChatRoomId}
        initialMessages={initialChatMessages}
        currentUserId={userId}
      />

      {/* Published Result Rank Boards & Announcements */}
      {announcements.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-xl font-bold text-navy">
              Result Rank Board &amp; Merit Leaderboard
            </h2>
          </div>

          {announcements.map((a) => (
            <Card key={a.id} className="overflow-hidden border-primary/25 shadow-sm">
              <div className="p-4 sm:p-5 bg-navy text-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base sm:text-lg">{a.title}</h3>
                      {a.content && (
                        <p className="text-xs sm:text-sm text-white/80 mt-0.5">{a.content}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-white/15 text-white border-white/20">
                      {a.batchName || 'All Students'}
                    </Badge>
                    <span className="text-xs text-white/70">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {a.mockTest && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-primary-light/40 text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="py-3 px-4">Rank</th>
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4">Batch</th>
                        <th className="py-3 px-4">Score</th>
                        <th className="py-3 px-4">Percentage</th>
                        <th className="py-3 px-4">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {a.mockTest.attempts.map((att, idx) => {
                        const displayRank = att.rank ?? idx + 1;
                        const isMe = att.userId === userId;
                        const pct = Math.round(Number(att.percentage || 0));
                        return (
                          <tr
                            key={att.id}
                            className={
                              isMe
                                ? 'bg-lime/25 font-semibold'
                                : 'hover:bg-primary-light/20 transition-colors'
                            }
                          >
                            <td className="py-3 px-4 font-extrabold text-navy tabular-nums">
                              <span className="inline-flex items-center gap-1.5">
                                {displayRank <= 3 && (
                                  <Medal
                                    className={`h-4 w-4 ${
                                      displayRank === 1
                                        ? 'text-amber-500'
                                        : displayRank === 2
                                        ? 'text-slate-400'
                                        : 'text-amber-700'
                                    }`}
                                  />
                                )}
                                #{displayRank}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-navy font-semibold">
                              {att.studentName || 'Student'}
                              {isMe && (
                                <span className="ml-2 text-[11px] font-bold px-2 py-0.5 rounded-full bg-navy text-lime">
                                  You
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {att.batchName || 'General'}
                            </td>
                            <td className="py-3 px-4 font-bold text-navy tabular-nums">
                              {att.score} / {att.totalMarks}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                                  pct >= 60
                                    ? 'bg-success-light text-success'
                                    : 'bg-destructive/10 text-destructive'
                                }`}
                              >
                                {pct}%
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-muted-foreground">
                              {att.remarks || '—'}
                            </td>
                          </tr>
                        );
                      })}
                      {a.mockTest.attempts.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            No scores published in this rank board yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Individual & Broadcast Notifications (Last 24h) */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-bold text-navy">Recent Alerts (Last 24h)</h2>
          <span className="text-xs text-muted-foreground">Auto-clears after 24 hours</span>
        </div>
        {notifications.map((n) => (
          <Card key={n.id} className="p-4 sm:p-5 hover:bg-primary-light/30 transition-colors">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                  !n.isRead ? 'bg-navy text-lime' : 'bg-primary-light text-primary'
                }`}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="font-heading font-bold text-navy text-sm sm:text-base">
                      {n.title}
                    </div>
                    {!n.isRead && n.userId === userId && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                    )}
                    {!n.userId && (
                      <Badge variant="outline" className="text-[10px]">
                        {n.batchId ? 'Batch Alert' : 'Announcement'}
                      </Badge>
                    )}
                  </div>
                  {!n.isRead && n.userId === userId && (
                    <MarkReadButton id={n.id} onMarked={handleMarkedRead} />
                  )}
                </div>
                {n.message && (
                  <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{n.message}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-2 font-medium">
                  <span>
                    {new Date(n.createdAt).toLocaleDateString()} • {n.type}
                  </span>
                  {n.link && (
                    <Link
                      href={n.link}
                      prefetch={false}
                      className="text-primary font-semibold hover:underline"
                    >
                      Open Link →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}

        {notifications.length === 0 && announcements.length === 0 && (
          <div className="card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <Bell className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No notifications</h3>
            <p className="text-muted-foreground text-sm">
              You will receive notifications and merit rank boards here from your instructors.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
