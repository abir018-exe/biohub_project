'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';

export function MarkReadButton({ id }: { id: string }) {
  const router = useRouter();
  const [done, setDone] = useState(false);

  const handleMark = async () => {
    setDone(true);
    await fetch('/api/student/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  };

  if (done) return null;

  return (
    <Button variant="ghost" size="sm" onClick={handleMark} className="h-7 px-2 text-xs">
      <Check className="h-3.5 w-3.5" />
      Mark Read
    </Button>
  );
}
