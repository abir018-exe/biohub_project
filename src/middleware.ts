import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const requestHeaders = new Headers(req.headers);

  if (pathname.startsWith('/dashboard/admin') || pathname.startsWith('/api/admin')) {
    requestHeaders.set('x-biohub-portal', 'admin');
  } else if (
    pathname.startsWith('/dashboard/student') ||
    pathname.startsWith('/api/student') ||
    pathname.startsWith('/api/payments')
  ) {
    requestHeaders.set('x-biohub-portal', 'student');
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ['/dashboard/:path*', '/api/:path*'],
};
