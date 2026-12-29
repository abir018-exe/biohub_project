import { NextRequest, NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { prisma } from '@/lib/db';
import { PORTAL_SESSION_MAX_AGE, STUDENT_SESSION_COOKIE } from '@/lib/auth';
import { createSupabaseRouteClient } from '@/lib/supabase/server';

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
  return response;
}

function redirectAlreadyRegistered(origin: string, email: string): NextResponse {
  const url = new URL('/auth/register', origin);
  url.searchParams.set('google_status', 'already_registered');
  url.searchParams.set('email', email);
  const response = NextResponse.redirect(url);
  response.cookies.delete(AUTH_INTENT_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  const origin = getOrigin(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const flowId = searchParams.get('sb_flow_id');
  const oauthError = searchParams.get('error_description') || searchParams.get('error');
  const authIntent: 'login' | 'register' =
    searchParams.get('intent') === 'register' ||
    request.cookies.get(AUTH_INTENT_COOKIE)?.value === 'register'
      ? 'register'
      : 'login';

  if (oauthError) {
    return redirectWithError(origin, authIntent, oauthError);
  }

  if (!code) {
    return redirectWithError(
      origin,
      authIntent,
      'Google sign-in did not return an authorization code.'
    );
  }

  try {
    const { supabase, applyCookies } = createSupabaseRouteClient(request);

    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined
    );
    if (exchangeError) {
      return applyCookies(
        redirectWithError(origin, authIntent, exchangeError.message || 'Failed to verify Google login.')
      );
    }

    const {
      data: { user: supabaseUser },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !supabaseUser?.email) {
      await supabase.auth.signOut({ scope: 'local' });
      return applyCookies(
        redirectWithError(
          origin,
          authIntent,
          'Unable to read your Google email address. Please try again.'
        )
      );
    }

    const normalizedEmail = supabaseUser.email.trim().toLowerCase();
    const metadata = supabaseUser.user_metadata || {};
    const displayName =
      (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
      (typeof metadata.name === 'string' && metadata.name.trim()) ||
      normalizedEmail.split('@')[0];
    const avatarUrl =
      (typeof metadata.avatar_url === 'string' && metadata.avatar_url) ||
      (typeof metadata.picture === 'string' && metadata.picture) ||
      null;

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
        await supabase.auth.signOut({ scope: 'local' });
        return applyCookies(
          redirectWithError(
            origin,
            authIntent,
            'This email belongs to an Admin or Teacher account. Please use Admin Login.'
          )
        );
      }

      if (authIntent === 'register') {
        await supabase.auth.signOut({ scope: 'local' });
        return applyCookies(redirectAlreadyRegistered(origin, normalizedEmail));
      }

      if (!dbUser.isActive) {
        await supabase.auth.signOut({ scope: 'local' });
        return applyCookies(
          redirectWithError(
            origin,
            authIntent,
            'Your account has been deactivated. Please contact admin.'
          )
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

    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      await supabase.auth.signOut({ scope: 'local' });
      return applyCookies(
        redirectWithError(origin, authIntent, 'Auth secret is not configured.')
      );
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

    await supabase.auth.signOut({ scope: 'local' });

    const response = NextResponse.redirect(new URL('/dashboard/student', origin));
    applyCookies(response);
    response.cookies.delete(AUTH_INTENT_COOKIE);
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
