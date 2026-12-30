import { NextRequest, NextResponse } from 'next/server';
import {
  generatePkcePair,
  GOOGLE_OAUTH_STATE_COOKIE,
  signOAuthState,
} from '@/lib/google-oauth';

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
  const intent: 'login' | 'register' =
    searchParams.get('intent') === 'register' ? 'register' : 'login';

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const errTarget = new URL(intent === 'register' ? '/auth/register' : '/auth/login', origin);
    if (intent !== 'register') errTarget.searchParams.set('portal', 'student');
    errTarget.searchParams.set('google_error', 'Google OAuth client ID is not configured.');
    return NextResponse.redirect(errTarget);
  }

  const redirectUri = `${origin}/auth/callback`;
  const { state, codeVerifier, codeChallenge } = generatePkcePair();
  const signedCookie = signOAuthState({
    state,
    codeVerifier,
    intent,
    redirectUri,
    exp: Date.now() + 10 * 60 * 1000,
  });

  if (!signedCookie) {
    const errTarget = new URL(intent === 'register' ? '/auth/register' : '/auth/login', origin);
    if (intent !== 'register') errTarget.searchParams.set('portal', 'student');
    errTarget.searchParams.set('google_error', 'Auth secret is not configured.');
    return NextResponse.redirect(errTarget);
  }

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(authUrl.toString(), { status: 303 });
  response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');

  const isSecure =
    origin.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https';

  // Clean up any legacy Supabase auth cookies so nothing stale lingers
  for (const existing of request.cookies.getAll()) {
    if (existing.name.startsWith('sb-')) {
      response.cookies.set(existing.name, '', { path: '/', maxAge: 0 });
    }
  }

  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, signedCookie, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    path: '/',
    maxAge: 600,
  });

  response.cookies.set(AUTH_INTENT_COOKIE, intent, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    path: '/',
    maxAge: 600,
  });

  return response;
}
