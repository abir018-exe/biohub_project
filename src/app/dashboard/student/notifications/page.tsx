import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Bell } from 'lucide-react';

export default async function StudentNotificationsPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Notifications</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">
          View your announcements and alerts
        </p>
      </div>

      <div className="space-y-3.5">
        {notifications.map((n) => (
          <NotificationCard key={n.id} notification={n} />
        ))}
        {notifications.length === 0 && (
          <div className="card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <Bell className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No notifications</h3>
            <p className="text-muted-foreground text-sm">
              You will receive notifications here from your instructors.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function NotificationCard({ notification }: { notification: any }) {
  return (
    <Card className="p-5 hover:bg-primary-light/30 transition-colors">
      <div className="flex items-start gap-4">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
            !notification.isRead ? 'bg-navy text-lime' : 'bg-primary-light text-primary'
          }`}
        >
          <Bell className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="font-heading font-bold text-navy text-sm sm:text-base">{notification.title}</div>
            {!notification.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
          </div>
          {notification.message && (
            <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{notification.message}</p>
          )}
          <div className="text-xs text-muted-foreground mt-2 font-medium">
            {new Date(notification.createdAt).toLocaleDateString()} • {notification.type}
          </div>
        </div>
      </div>
    </Card>
  );
}
