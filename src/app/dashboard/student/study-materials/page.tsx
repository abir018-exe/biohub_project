import { prisma } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { FileText, Upload, Search, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default async function StudyMaterialsPage() {
  const session = await getServerSession(authOptions);
  const user = (session?.user as any) || {};

  const [ppts, notes] = await Promise.all([
    prisma.ppt.findMany({
      where: {
        isPublished: true,
        OR: [
          { category: user.academicCategory },
          { batchId: user.preferredBatchId },
        ],
      },
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
      take: 20,
    }),
    prisma.note.findMany({
      where: {
        isPublished: true,
        OR: [
          { category: user.academicCategory },
          { batchId: user.preferredBatchId },
        ],
      },
      include: { batch: true, chapter: true },
      orderBy: { uploadDate: 'desc' },
      take: 20,
    }),
  ]);

  const materialItems = [
    ...ppts.map((p) => ({
      id: p.id,
      title: p.title,
      type: 'PPT',
      batch: p.batch?.name || p.category || 'General',
      date: formatDate(p.uploadDate),
      size: p.fileSize ? `${(p.fileSize / (1024 * 1024)).toFixed(1)} MB` : '2.4 MB',
      fileUrl: p.fileUrl,
    })),
    ...notes.map((n) => ({
      id: n.id,
      title: n.title,
      type: 'PDF',
      batch: n.batch?.name || n.category || 'General',
      date: formatDate(n.uploadDate),
      size: n.fileSize ? `${(n.fileSize / (1024 * 1024)).toFixed(1)} MB` : '1.8 MB',
      fileUrl: n.fileUrl,
    })),
  ];

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-navy">Study Materials</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Access PPTs, notes and learning resources
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input placeholder="Search materials..." className="w-full sm:w-[250px]" />
          <Button variant="outline" size="icon" className="shrink-0">
            <Search className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm">All Materials</Button>
        <Button variant="outline" size="sm">PPTs</Button>
        <Button variant="outline" size="sm">Notes</Button>
        <Button variant="outline" size="sm">By Chapter</Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {materialItems.map((item) => (
          <MaterialCard key={item.id} item={item} />
        ))}
        {materialItems.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3 card p-12 text-center text-muted-foreground">
            No study materials available at the moment.
          </div>
        )}
      </div>
    </div>
  );
}

function MaterialCard({ item }: any) {
  const isPpt = item.type === 'PPT';
  return (
    <Card className="p-5 hover:-translate-y-0.5 group flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between mb-4">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              isPpt ? 'bg-primary-light text-primary' : 'bg-cyan-light text-navy'
            }`}
          >
            {isPpt ? <Upload className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
          </div>
          <span
            className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
              isPpt ? 'bg-primary-light text-primary' : 'bg-accent-light text-navy'
            }`}
          >
            {item.type}
          </span>
        </div>
        <h3 className="font-heading font-bold text-navy text-base leading-snug mb-2 group-hover:text-primary transition-colors">
          {item.title}
        </h3>
        <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground">
          <span>{item.batch}</span>
          <span>{item.date}</span>
        </div>
      </div>
      <div className="flex items-center justify-between pt-4 border-t border-border/70 mt-2">
        <span className="text-xs font-medium text-muted-foreground tabular-nums">{item.size}</span>
        <a
          href={item.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <Download className="w-3.5 h-3.5" />
          Download
        </a>
      </div>
    </Card>
  );
}
