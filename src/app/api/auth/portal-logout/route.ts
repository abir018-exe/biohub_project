import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, STUDENT_SESSION_COOKIE } from '@/lib/auth';

function clearPortalCookies(res: NextResponse, portal: string | null) {
  if (portal === 'admin') {
    res.cookies.delete(ADMIN_SESSION_COOKIE);
  } else if (portal === 'student') {
    res.cookies.delete(STUDENT_SESSION_COOKIE);
  } else {
    res.cookies.delete(ADMIN_SESSION_COOKIE);
    res.cookies.delete(STUDENT_SESSION_COOKIE);
    res.cookies.delete('next-auth.session-token');
    res.cookies.delete('__Secure-next-auth.session-token');
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const portal = url.searchParams.get('portal');
  const loginTarget = new URL(
    portal === 'admin' ? '/auth/login?portal=admin' : '/auth/login?portal=student',
    url.origin
  );

  const response = NextResponse.redirect(loginTarget);
  clearPortalCookies(response, portal);
  return response;
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const portal = url.searchParams.get('portal');
  const response = NextResponse.json({ success: true });
  clearPortalCookies(response, portal);
  return response;
}
