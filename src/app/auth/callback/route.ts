import { NextRequest, NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { prisma } from '@/lib/db';
import { PORTAL_SESSION_MAX_AGE, STUDENT_SESSION_COOKIE } from '@/lib/auth';
import { GOOGLE_OAUTH_STATE_COOKIE, verifyOAuthState } from '@/lib/google-oauth';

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

function redirectWithError(
  origin: string,
  intent: 'login' | 'register',
  message: string
): NextResponse {
  const url = new URL(intent === 'register' ? '/auth/register' : '/auth/login', origin);
  if (intent !== 'register') {
    url.searchParams.set('portal', 'student');
  }
  url.searchParams.set('google_error', message);
  const response = NextResponse.redirect(url);
  response.cookies.delete(AUTH_INTENT_COOKIE);
  response.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
  return response;
}

function redirectAlreadyRegistered(origin: string, email: string): NextResponse {
  const url = new URL('/auth/register', origin);
  url.searchParams.set('google_status', 'already_registered');
  url.searchParams.set('email', email);
  const response = NextResponse.redirect(url);
  response.cookies.delete(AUTH_INTENT_COOKIE);
  response.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  const origin = getOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const returnedState = searchParams.get('state');
  const oauthError = searchParams.get('error_description') || searchParams.get('error');

  const storedState = verifyOAuthState(request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value);
  const authIntent: 'login' | 'register' =
    storedState?.intent === 'register' ||
    searchParams.get('intent') === 'register' ||
    request.cookies.get(AUTH_INTENT_COOKIE)?.value === 'register'
      ? 'register'
      : 'login';

  if (oauthError) {
    return redirectWithError(origin, authIntent, oauthError);
  }

  if (!code || !returnedState || !storedState || returnedState !== storedState.state) {
    return redirectWithError(
      origin,
      authIntent,
      'Your Google sign-in session expired or was invalid. Please try again.'
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const secret = process.env.NEXTAUTH_SECRET;

  if (!clientId || !clientSecret || !secret) {
    return redirectWithError(origin, authIntent, 'Google authentication is not configured.');
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: storedState.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: storedState.codeVerifier,
      }),
    });

    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData?.access_token) {
      return redirectWithError(
        origin,
        authIntent,
        tokenData?.error_description || 'Failed to verify Google login. Please try again.'
      );
    }

    const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await userInfoRes.json().catch(() => ({}));

    if (!userInfoRes.ok || !profile?.email || profile.email_verified === false) {
      return redirectWithError(
        origin,
        authIntent,
        'Unable to verify your Google email address. Please try again.'
      );
    }

    const normalizedEmail = String(profile.email).trim().toLowerCase();
    const displayName =
      (typeof profile.name === 'string' && profile.name.trim()) ||
      normalizedEmail.split('@')[0];
    const avatarUrl = typeof profile.picture === 'string' && profile.picture ? profile.picture : null;

    let dbUser = await prisma.user.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });

    if (dbUser) {
      if (dbUser.role === 'ADMIN' || dbUser.role === 'TEACHER') {
        return redirectWithError(
          origin,
          authIntent,
          'This email belongs to an Admin or Teacher account. Please use Admin Login.'
        );
      }

      if (authIntent === 'register') {
        return redirectAlreadyRegistered(origin, normalizedEmail);
      }

      if (!dbUser.isActive) {
        return redirectWithError(
          origin,
          authIntent,
          'Your account has been deactivated. Please contact admin.'
        );
      }

      if (!dbUser.image && avatarUrl) {
        dbUser = await prisma.user.update({
          where: { id: dbUser.id },
          data: {
            image: avatarUrl,
            ...(!dbUser.isApproved && !dbUser.password ? { isApproved: true } : {}),
          },
        });
      } else if (!dbUser.isApproved && !dbUser.password) {
        dbUser = await prisma.user.update({
          where: { id: dbUser.id },
          data: { isApproved: true },
        });
      }
    } else {
      dbUser = await prisma.user.create({
        data: {
          name: displayName,
          email: normalizedEmail,
          image: avatarUrl,
          role: 'STUDENT',
          isApproved: true,
          isActive: true,
        },
      });
    }

    const jwt = await encode({
      secret,
      maxAge: PORTAL_SESSION_MAX_AGE,
      token: {
        sub: dbUser.id,
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        image: dbUser.image,
        isApproved: dbUser.isApproved,
      },
    });

    const response = NextResponse.redirect(new URL('/dashboard/student', origin));
    response.cookies.delete(AUTH_INTENT_COOKIE);
    response.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
    for (const existing of request.cookies.getAll()) {
      if (existing.name.startsWith('sb-')) {
        response.cookies.set(existing.name, '', { path: '/', maxAge: 0 });
      }
    }

    const isSecure =
      origin.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https';

    response.cookies.set(STUDENT_SESSION_COOKIE, jwt, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecure,
      path: '/',
      maxAge: PORTAL_SESSION_MAX_AGE,
      expires: new Date(Date.now() + PORTAL_SESSION_MAX_AGE * 1000),
    });

    return response;
  } catch (err) {
    console.error('Google auth callback error:', err);
    return redirectWithError(
      origin,
      authIntent,
      'Something went wrong during Google sign-in.'
    );
  }
}
