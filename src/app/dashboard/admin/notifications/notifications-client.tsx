'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Plus, Bell, Trophy, Trash2, Send, Megaphone } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { BatchChatPanel } from '@/components/chat/batch-chat-panel';
import type { ChatMessageDTO, ChatRoomSummary } from '@/lib/chat-cleanup';

interface NotificationItem {
  id: string;
  title: string;
  message: string | null;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
  user: { id: string; name: string | null; email: string | null } | null;
  batch: { id: string; name: string } | null;
}

interface LeaderboardRow {
  id: string;
  rank: number;
  studentName: string;
  batchName: string | null;
  score: number;
  totalMarks: number;
  percentage: number;
  remarks: string | null;
}

interface AnnouncementItem {
  id: string;
  title: string;
  content: string | null;
  batchId: string | null;
  mockTestId: string | null;
  isPublished: boolean;
  createdAt: string;
  batch: { id: string; name: string } | null;
  mockTest: {
    id: string;
    title: string;
    testMode: string;
    totalMarks: number;
    attempts: LeaderboardRow[];
  } | null;
}

interface TestWithAttempts {
  id: string;
  title: string;
  testMode: string;
  totalMarks: number;
  attempts: LeaderboardRow[];
}

export function NotificationsClient({
  initialNotifications,
  initialAnnouncements,
  tests,
  batches,
  students,
  chatRooms,
  initialChatRoomId,
  initialChatMessages,
  currentUserId,
}: {
  initialNotifications: NotificationItem[];
  initialAnnouncements: AnnouncementItem[];
  tests: TestWithAttempts[];
  batches: Array<{ id: string; name: string }>;
  students: Array<{ id: string; name: string | null; email: string | null }>;
  chatRooms: ChatRoomSummary[];
  initialChatRoomId: string;
  initialChatMessages: ChatMessageDTO[];
  currentUserId: string;
}) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(initialAnnouncements);
  const [loading, setLoading] = useState(false);

  // Send Notification modal
  const [notifOpen, setNotifOpen] = useState(false);
  const [targetType, setTargetType] = useState<'ALL' | 'BATCH' | 'STUDENT'>('ALL');
  const [targetBatchId, setTargetBatchId] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifType, setNotifType] = useState<'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR'>('INFO');

  // Publish Result Rank Board modal
  const [boardOpen, setBoardOpen] = useState(false);
  const [selectedTestId, setSelectedTestId] = useState('');
  const [boardTitle, setBoardTitle] = useState('');
  const [boardContent, setBoardContent] = useState('');
  const [boardBatchId, setBoardBatchId] = useState('');

  const selectedTestPreview = useMemo(
    () => tests.find((t) => t.id === selectedTestId) || null,
    [tests, selectedTestId]
  );

  const refreshAll = async () => {
    const res = await fetch('/api/admin/notifications');
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications);
      setAnnouncements(data.announcements);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType,
          batchId: targetType === 'BATCH' ? targetBatchId : null,
          userId: targetType === 'STUDENT' ? targetUserId : null,
          title: notifTitle,
          message: notifMessage,
          type: notifType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to send notification');
        return;
      }
      setNotifOpen(false);
      setNotifTitle('');
      setNotifMessage('');
      await refreshAll();
    } finally {
      setLoading(false);
    }
  };

  const handlePublishLeaderboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'PUBLISH_LEADERBOARD',
          mockTestId: selectedTestId,
          title: boardTitle,
          content: boardContent,
          batchId: boardBatchId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to publish rank board');
        return;
      }
      setBoardOpen(false);
      setSelectedTestId('');
      setBoardTitle('');
      setBoardContent('');
      setBoardBatchId('');
      await refreshAll();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, kind: 'notification' | 'announcement') => {
    if (!confirm(`Delete this ${kind}?`)) return;
    const res = await fetch(`/api/admin/notifications?id=${id}&kind=${kind}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await refreshAll();
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">
            Batch Chat, Notices &amp; Rank Boards
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Post batch-wise notices, chat with students across every batch, and publish rank boards (chats &amp; notifications auto-delete after 24h)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="accent" onClick={() => setBoardOpen(true)}>
            <Trophy className="h-4 w-4" />
            Publish Result Rank Board
          </Button>
          <Button onClick={() => setNotifOpen(true)}>
            <Plus className="h-4 w-4" />
            Send Notification
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <StatCard title="Notifications Sent" value={notifications.length} icon={<Bell className="h-5 w-5" />} />
        <StatCard
          title="Published Rank Boards"
          value={announcements.length}
          icon={<Trophy className="h-5 w-5" />}
        />
        <StatCard
          title="Unread Alerts"
          value={notifications.filter((n) => !n.isRead).length}
          icon={<Megaphone className="h-5 w-5" />}
        />
      </div>

      <Tabs defaultValue="chat" className="space-y-6">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="chat">Batch Chat &amp; Notices ({chatRooms.filter((r) => !r.isGeneral).length} Batches)</TabsTrigger>
          <TabsTrigger value="boards">Rank Board Announcements ({announcements.length})</TabsTrigger>
          <TabsTrigger value="notifications">24h Alerts ({notifications.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="chat">
          <BatchChatPanel
            portal="admin"
            initialRooms={chatRooms}
            initialRoomId={initialChatRoomId}
            initialMessages={initialChatMessages}
            currentUserId={currentUserId}
          />
        </TabsContent>

        <TabsContent value="boards" className="space-y-6">
          {announcements.map((a) => (
            <Card key={a.id} className="overflow-hidden border-primary/20">
              <div className="p-5 bg-navy text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-lime" />
                    <h3 className="font-heading font-bold text-lg">{a.title}</h3>
                  </div>
                  {a.content && <p className="text-sm text-white/80 mt-1">{a.content}</p>}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-white/70">
                    <span>Audience: {a.batch?.name || 'All Students'}</span>
                    <span>• Published {formatDate(a.createdAt)}</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white/80 hover:text-white hover:bg-white/10 self-start sm:self-center"
                  onClick={() => handleDelete(a.id, 'announcement')}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>

              {a.mockTest && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-border bg-primary-light/30 text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="py-3 px-4">Rank</th>
                        <th className="py-3 px-4">Student Name</th>
                        <th className="py-3 px-4">Batch</th>
                        <th className="py-3 px-4">Score</th>
                        <th className="py-3 px-4">Percentage</th>
                        <th className="py-3 px-4">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {a.mockTest.attempts.map((row) => (
                        <tr key={row.id} className="hover:bg-primary-light/15">
                          <td className="py-3 px-4 font-extrabold text-navy tabular-nums">
                            #{row.rank}
                          </td>
                          <td className="py-3 px-4 font-semibold text-navy">{row.studentName}</td>
                          <td className="py-3 px-4 text-muted-foreground">{row.batchName || 'General'}</td>
                          <td className="py-3 px-4 font-bold tabular-nums">
                            {row.score} / {row.totalMarks}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-lime/40 text-navy tabular-nums">
                              {Math.round(row.percentage)}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-foreground">{row.remarks || '—'}</td>
                        </tr>
                      ))}
                      {a.mockTest.attempts.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-muted-foreground">
                            No attempts recorded for this exam yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
          {announcements.length === 0 && (
            <Card className="p-10 text-center text-muted-foreground">
              No Result Rank Boards published yet. Click &quot;Publish Result Rank Board&quot; to share a student leaderboard table!
            </Card>
          )}
        </TabsContent>

        <TabsContent value="notifications">
          <div className="table-shell">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/70 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="text-left p-4 font-semibold">Title & Message</th>
                  <th className="text-left p-4 font-semibold">Recipient</th>
                  <th className="text-left p-4 font-semibold">Type</th>
                  <th className="text-left p-4 font-semibold">Status</th>
                  <th className="text-left p-4 font-semibold">Created</th>
                  <th className="text-right p-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {notifications.map((n) => (
                  <tr key={n.id} className="hover:bg-primary-light/30 transition-colors">
                    <td className="p-3 sm:p-4 max-w-[220px] sm:max-w-md">
                      <div className="font-semibold text-navy">{n.title}</div>
                      {n.message && (
                        <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.message}</div>
                      )}
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {n.user?.name || n.user?.email || n.batch?.name || 'All Students'}
                    </td>
                    <td className="p-4">
                      <Badge variant="outline">{n.type}</Badge>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          n.isRead
                            ? 'bg-success-light text-success border-success/20'
                            : 'bg-primary-light text-primary border-primary/20'
                        }`}
                      >
                        {n.isRead ? 'Read' : 'Active'}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDate(n.createdAt)}
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(n.id, 'notification')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {notifications.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-muted-foreground">
                      No notifications sent yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Send Notification Modal */}
      <Dialog open={notifOpen} onOpenChange={setNotifOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Notification</DialogTitle>
            <DialogDescription>
              Broadcast an announcement to all students, a specific batch, or an individual student.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendNotification} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Audience</Label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="ALL">All Students</option>
                  <option value="BATCH">Specific Batch</option>
                  <option value="STUDENT">Specific Student</option>
                </select>
              </div>
              <div>
                <Label>Alert Type</Label>
                <select
                  value={notifType}
                  onChange={(e) => setNotifType(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="INFO">Info</option>
                  <option value="SUCCESS">Success / Good News</option>
                  <option value="WARNING">Important / Reminder</option>
                  <option value="ERROR">Urgent</option>
                </select>
              </div>
            </div>

            {targetType === 'BATCH' && (
              <div>
                <Label>Select Batch</Label>
                <select
                  required
                  value={targetBatchId}
                  onChange={(e) => setTargetBatchId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">Choose batch...</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === 'STUDENT' && (
              <div>
                <Label>Select Student</Label>
                <select
                  required
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">Choose student...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name || s.email} ({s.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <Label>Title</Label>
              <Input
                required
                placeholder="e.g., Sunday Mock Test Schedule"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
              />
            </div>

            <div>
              <Label>Message</Label>
              <textarea
                rows={4}
                placeholder="Write the notification details..."
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                className="w-full rounded-xl border border-input bg-white p-3 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setNotifOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                <Send className="h-4 w-4" />
                {loading ? 'Sending...' : 'Send Notification'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Publish Result Rank Board Modal */}
      <Dialog open={boardOpen} onOpenChange={setBoardOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Publish Result Rank Board Leaderboard</DialogTitle>
            <DialogDescription>
              Select an exam/mock test to auto-generate a ranked merit leaderboard table visible to all students as an announcement.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePublishLeaderboard} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Select Test / Offline Exam</Label>
                <select
                  required
                  value={selectedTestId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedTestId(id);
                    const found = tests.find((t) => t.id === id);
                    if (found) {
                      setBoardTitle(`Merit Rank Board: ${found.title}`);
                    }
                  }}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">Choose exam...</option>
                  {tests.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.testMode}] {t.title} ({t.attempts.length} students)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Visibility Audience</Label>
                <select
                  value={boardBatchId}
                  onChange={(e) => setBoardBatchId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm mt-1"
                >
                  <option value="">All Students (Public Leaderboard)</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      Batch Only: {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label>Announcement Title</Label>
              <Input
                required
                placeholder="e.g., NEET Grand Test 01 — Toppers & Rank Board"
                value={boardTitle}
                onChange={(e) => setBoardTitle(e.target.value)}
              />
            </div>

            <div>
              <Label>Announcement Note</Label>
              <Input
                placeholder="e.g., Congratulations to all top scorers!"
                value={boardContent}
                onChange={(e) => setBoardContent(e.target.value)}
              />
            </div>

            {selectedTestPreview && (
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-primary-light/50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-navy">
                  Leaderboard Table Preview ({selectedTestPreview.attempts.length} Students)
                </div>
                <div className="max-h-56 overflow-y-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b bg-muted/40 text-xs text-muted-foreground">
                        <th className="py-2 px-3">Rank</th>
                        <th className="py-2 px-3">Student</th>
                        <th className="py-2 px-3">Batch</th>
                        <th className="py-2 px-3">Score</th>
                        <th className="py-2 px-3">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedTestPreview.attempts.map((r, i) => (
                        <tr key={r.id}>
                          <td className="py-2 px-3 font-bold">#{r.rank || i + 1}</td>
                          <td className="py-2 px-3 font-medium">{r.studentName}</td>
                          <td className="py-2 px-3 text-muted-foreground">{r.batchName || 'General'}</td>
                          <td className="py-2 px-3 tabular-nums">
                            {r.score} / {r.totalMarks}
                          </td>
                          <td className="py-2 px-3 tabular-nums">{Math.round(r.percentage)}%</td>
                        </tr>
                      ))}
                      {selectedTestPreview.attempts.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-muted-foreground">
                            No results recorded for this exam yet. Add results first in Results tab.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setBoardOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={loading}>
                <Trophy className="h-4 w-4" />
                {loading ? 'Publishing...' : 'Publish Leaderboard Announcement'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string | number; icon?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
          <div className="text-2xl font-heading font-extrabold text-navy mt-1 tabular-nums">{value}</div>
        </div>
        {icon && (
          <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary shrink-0">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
