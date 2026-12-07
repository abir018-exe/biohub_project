import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { Upload, Search, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getStudentContentWhere } from '@/lib/media';

export const dynamic = 'force-dynamic';

export default async function StudentPptsPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const whereClause = user.id ? await getStudentContentWhere(user.id) : { isPublished: true };
  const ppts = await prisma.ppt.findMany({
    where: whereClause,
    include: { batch: true, chapter: true },
    orderBy: { uploadDate: 'desc' },
  });

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">PPT Library</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Access chapter-wise PowerPoint presentations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input placeholder="Search PPTs..." className="w-full sm:w-[250px]" />
          <Button variant="outline" size="icon" className="shrink-0">
            <Search className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {ppts.map((p) => (
          <PptCard key={p.id} ppt={p} />
        ))}
        {ppts.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-4">
              <Upload className="h-7 w-7" />
            </div>
            <h3 className="font-heading font-bold text-navy text-lg mb-2">No PPTs available</h3>
            <p className="text-muted-foreground text-sm">
              Presentations will appear here once published by your instructor.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function PptCard({ ppt }: { ppt: any }) {
  return (
    <Card className="p-5 flex flex-col justify-between hover:-translate-y-0.5 group">
      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="w-11 h-11 rounded-xl bg-primary-light flex items-center justify-center text-primary">
            <Upload className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-bold text-primary bg-primary-light px-2.5 py-1 rounded-full uppercase tracking-wider">
            PPT
          </span>
        </div>
        <h3 className="font-heading font-bold text-navy text-base leading-snug mb-2 group-hover:text-primary transition-colors">
          {ppt.title}
        </h3>
        {ppt.description && (
          <p className="text-muted-foreground text-xs mb-4 line-clamp-2 leading-relaxed">{ppt.description}</p>
        )}
      </div>
      <div>
        <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground">
          <span>{ppt.batch?.name || ppt.chapter?.name || 'General'}</span>
          <span>{formatDate(ppt.uploadDate)}</span>
        </div>
        <div className="pt-3.5 border-t border-border/70">
          <a
            href={ppt.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between w-full text-sm font-semibold text-primary hover:underline"
          >
            <span>Open Presentation</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </Card>
  );
}
