import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'materials';

    if (!file) {
      return NextResponse.json({ message: 'No file uploaded' }, { status: 400 });
    }

    // Size limit check (50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ message: 'File exceeds 50MB maximum limit' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Check if Supabase Storage is configured
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

    if (supabaseUrl && supabaseServiceKey) {
      try {
        const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${folder}/${safeName}`;
        const uploadRes = await fetch(uploadEndpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${supabaseServiceKey}`,
            'Content-Type': file.type || 'application/octet-stream',
          },
          body: buffer,
        });

        if (uploadRes.ok) {
          const publicUrl = `${supabaseUrl}/storage/v1/object/public/${folder}/${safeName}`;
          return NextResponse.json({
            url: publicUrl,
            fileKey: safeName,
            fileName: file.name,
            fileSize: file.size,
          });
        }
      } catch (err) {
        console.warn('Supabase storage upload failed, falling back to local:', err);
      }
    }

    // Fallback: Local public uploads directory (only available on writable Node hosts)
    try {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
      await mkdir(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, safeName);
      await writeFile(filePath, buffer);

      const publicUrl = `/uploads/${folder}/${safeName}`;
      return NextResponse.json({
        url: publicUrl,
        fileKey: safeName,
        fileName: file.name,
        fileSize: file.size,
      });
    } catch {
      return NextResponse.json(
        {
          message:
            'File storage is not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment variables.',
        },
        { status: 503 }
      );
    }
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ message: 'Failed to process file upload' }, { status: 500 });
  }
}
