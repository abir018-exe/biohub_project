import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export const dynamic = 'force-dynamic';

const AUTH_INTENT_COOKIE = 'biohub_auth_intent';

function getOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost && process.env.NODE_ENV !== 'development') {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

export async function GET(request: NextRequest) {
  const origin = getOrigin(request);
  const { searchParams } = new URL(request.url);
  const intent = searchParams.get('intent') === 'register' ? 'register' : 'login';

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;

  if (!url || !publishableKey) {
    const errTarget = new URL(intent === 'register' ? '/auth/register' : '/auth/login', origin);
    errTarget.searchParams.set('google_error', 'Supabase Auth is not configured.');
    return NextResponse.redirect(errTarget);
  }

  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: Parameters<NextResponse['cookies']['set']>[2];
  }> = [];

  // Start from a clean cookie slate (getAll returns []) so stale Supabase refresh tokens
  // never trigger background refresh errors or overwrite the fresh PKCE code verifier.
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return [];
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({ name, value, options });
        });
      },
    },
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error || !data?.url) {
    const errTarget = new URL(intent === 'register' ? '/auth/register' : '/auth/login', origin);
    if (intent !== 'register') {
      errTarget.searchParams.set('portal', 'student');
    }
    errTarget.searchParams.set('google_error', error?.message || 'Unable to start Google sign-in.');
    return NextResponse.redirect(errTarget);
  }

  const response = NextResponse.redirect(data.url, { status: 303 });
  response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');

  // Expire any stale Supabase auth cookies before applying fresh PKCE verifier cookies
  const freshCookieNames = new Set(pendingCookies.map((c) => c.name));
  for (const existing of request.cookies.getAll()) {
    if (existing.name.startsWith('sb-') && !freshCookieNames.has(existing.name)) {
      response.cookies.set(existing.name, '', { path: '/', maxAge: 0 });
    }
  }

  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  const isSecure =
    origin.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https';

  response.cookies.set(AUTH_INTENT_COOKIE, intent, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    path: '/',
    maxAge: 600,
  });

  return response;
}
