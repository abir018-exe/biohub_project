'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, BellRing, CheckCircle2, ExternalLink, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export const BIOHUB_NOTIF_SUMMARY_EVENT = 'biohub:notifications-summary';
export const BIOHUB_NOTIF_PERMISSION_EVENT = 'biohub:notif-permission-change';

interface LiveAlertItem {
  id: string;
  kind: 'notification' | 'announcement';
  title: string;
  message: string;
  link: string;
  createdAt: string;
}

const POLL_INTERVAL_MS = 15_000;

export function StudentLiveNotifications({ userId }: { userId: string }) {
  const router = useRouter();
  const [promptOpen, setPromptOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [toasts, setToasts] = useState<LiveAlertItem[]>([]);

  const seenIdsRef = useRef<Set<string> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isFetchingRef = useRef(false);

  const promptKey = `biohub:notif-prompt:${userId}`;
  const seenKey = `biohub:notif-seen:${userId}`;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showLiveAlert = useCallback(
    (item: LiveAlertItem) => {
      setToasts((prev) => {
        if (prev.some((t) => t.id === item.id)) return prev;
        return [item, ...prev].slice(0, 3);
      });

      setTimeout(() => {
        dismissToast(item.id);
      }, 8000);

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          const nativeNotif = new Notification(item.title, {
            body: item.message || 'New update on BioHub Student Portal',
            icon: '/images/biohub-logo.jpg?v=2',
            tag: `biohub-${item.kind}-${item.id}`,
          });
          nativeNotif.onclick = () => {
            try {
              window.focus();
            } catch {
              // ignore focus error
            }
            router.push(item.link || '/dashboard/student/notifications');
            nativeNotif.close();
          };
        } catch {
          // Ignore environments where window.Notification constructor throws
        }
      }
    },
    [dismissToast, router]
  );

  // First-time permission dialog check
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'default') {
      const alreadyPrompted = window.localStorage.getItem(promptKey);
      if (!alreadyPrompted) {
        const t = setTimeout(() => setPromptOpen(true), 500);
        return () => clearTimeout(t);
      }
    }
  }, [promptKey]);

  const handleAllowNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPromptOpen(false);
      return;
    }

    setRequesting(true);
    try {
      const result = await Notification.requestPermission();
      window.localStorage.setItem(promptKey, result);
      window.dispatchEvent(new CustomEvent(BIOHUB_NOTIF_PERMISSION_EVENT, { detail: result }));

      if (result === 'granted') {
        try {
          new Notification('BioHub Live Notifications Enabled', {
            body: 'You will now receive instant alerts for live classes, study materials, mock tests, and rank boards.',
            icon: '/images/biohub-logo.jpg?v=2',
            tag: 'biohub-welcome',
          });
        } catch {
          // ignore
        }
      }
      setPromptOpen(false);
    } finally {
      setRequesting(false);
    }
  };

  const handleDismissPrompt = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(promptKey, 'dismissed');
    }
    setPromptOpen(false);
  };

  const pollNotifications = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if (document.visibilityState !== 'visible') return;
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    try {
      const res = await fetch('/api/student/notifications?summary=1', {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();

      const notifications: any[] = Array.isArray(data.notifications) ? data.notifications : [];
      const announcements: any[] = Array.isArray(data.announcements) ? data.announcements : [];

      const incoming: LiveAlertItem[] = [
        ...notifications.map((n) => ({
          id: `n:${n.id}`,
          kind: 'notification' as const,
          title: n.title || 'New Alert',
          message: n.message || '',
          link: n.link || '/dashboard/student/notifications',
          createdAt: n.createdAt,
        })),
        ...announcements.map((a) => ({
          id: `a:${a.id}`,
          kind: 'announcement' as const,
          title: a.title || 'New Rank Board Announcement',
          message: a.content || 'A new result rank board announcement has been published.',
          link: '/dashboard/student/notifications',
          createdAt: a.createdAt,
        })),
      ];

      if (seenIdsRef.current === null) {
        const storedRaw = window.localStorage.getItem(seenKey);
        if (storedRaw) {
          try {
            seenIdsRef.current = new Set<string>(JSON.parse(storedRaw));
          } catch {
            seenIdsRef.current = new Set<string>(incoming.map((i) => i.id));
          }
        } else {
          // First session baseline: seed existing items without replaying old history
          seenIdsRef.current = new Set<string>(incoming.map((i) => i.id));
          window.localStorage.setItem(
            seenKey,
            JSON.stringify(Array.from(seenIdsRef.current).slice(0, 150))
          );
          window.dispatchEvent(new CustomEvent(BIOHUB_NOTIF_SUMMARY_EVENT, { detail: data }));
          return;
        }
      }

      const seen = seenIdsRef.current;
      const freshItems = incoming.filter((item) => !seen.has(item.id));

      if (freshItems.length > 0) {
        for (const item of freshItems) {
          seen.add(item.id);
        }
        window.localStorage.setItem(seenKey, JSON.stringify(Array.from(seen).slice(-150)));

        // Show newest alerts (cap to 2 native popups per cycle)
        for (const item of freshItems.slice(0, 2)) {
          showLiveAlert(item);
        }
      }

      window.dispatchEvent(new CustomEvent(BIOHUB_NOTIF_SUMMARY_EVENT, { detail: data }));
    } catch {
      // ignore transient network errors during background polling
    } finally {
      isFetchingRef.current = false;
    }
  }, [seenKey, showLiveAlert]);

  useEffect(() => {
    pollNotifications();

    timerRef.current = setInterval(() => {
      pollNotifications();
    }, POLL_INTERVAL_MS);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        pollNotifications();
      }
    };

    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [pollNotifications]);

  return (
    <>
      {/* First-Time Student Dashboard Permission Prompt */}
      <Dialog
        open={promptOpen}
        onOpenChange={(open) => {
          if (!open) handleDismissPrompt();
        }}
      >
        <DialogContent className="sm:max-w-md border-primary/20">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-navy text-lime flex items-center justify-center mb-3 shadow-sm">
              <BellRing className="h-6 w-6" />
            </div>
            <DialogTitle className="font-heading text-xl text-navy">
              Turn On Live Notifications
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed pt-1">
              Allow browser notifications so you never miss live class links, new chapter notes, mock test releases, fee updates, or result rank boards.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-2xl bg-primary-light/60 border border-primary/15 p-3.5 space-y-2 text-xs text-navy">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Instant alerts even when studying in another tab</span>
            </div>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
              <span>You can change this preference anytime from your browser settings</span>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleDismissPrompt}
              disabled={requesting}
              className="w-full sm:w-auto"
            >
              Not Now
            </Button>
            <Button
              type="button"
              onClick={handleAllowNotifications}
              disabled={requesting}
              className="w-full sm:w-auto"
            >
              <Bell className="h-4 w-4" />
              {requesting ? 'Requesting...' : 'Allow Notifications'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* In-App Floating Live Notification Stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2.5 pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto rounded-2xl bg-navy text-white border border-white/15 shadow-elevated p-4 flex items-start gap-3 animate-in"
            >
              <div className="w-9 h-9 rounded-xl bg-lime text-navy flex items-center justify-center shrink-0 mt-0.5">
                <BellRing className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-heading font-bold text-sm text-white leading-snug">
                    {toast.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    className="text-white/60 hover:text-white p-0.5 rounded-md transition-colors shrink-0"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {toast.message && (
                  <p className="text-xs text-white/75 mt-1 line-clamp-2 leading-relaxed">
                    {toast.message}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    dismissToast(toast.id);
                    router.push(toast.link || '/dashboard/student/notifications');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-lime hover:underline mt-2"
                >
                  <span>View in Notifications</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
