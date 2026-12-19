import { cache } from 'react';
import { NextAuthOptions, getServerSession } from 'next-auth';
import { decode } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { prisma } from './db';

export const ADMIN_SESSION_COOKIE = 'biohub-admin-session';
export const STUDENT_SESSION_COOKIE = 'biohub-student-session';
export const PORTAL_SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

export type PortalType = 'admin' | 'student';

export interface PortalSessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: string;
  image?: string | null;
  isApproved?: boolean;
}

export interface PortalSession {
  user: PortalSessionUser;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Invalid credentials');
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) {
          throw new Error('Invalid credentials');
        }

        const isPasswordValid = await compare(credentials.password, user.password);

        if (!isPasswordValid) {
          throw new Error('Invalid credentials');
        }

        if (!user.isActive) {
          throw new Error('Account is deactivated. Please contact administration.');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.image,
          isApproved: user.isApproved,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
        token.isApproved = (user as any).isApproved;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).isApproved = token.isApproved;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
    error: '/auth/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

async function readPortalCookie(cookieName: string): Promise<PortalSession | null> {
  try {
    const cookieStore = cookies();
    const rawToken = cookieStore.get(cookieName)?.value;
    if (!rawToken || !process.env.NEXTAUTH_SECRET) return null;

    const decoded = await decode({
      token: rawToken,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!decoded || !decoded.id || !decoded.role) return null;

    return {
      user: {
        id: String(decoded.id),
        name: (decoded.name as string | null) ?? null,
        email: (decoded.email as string | null) ?? null,
        role: String(decoded.role),
        image: (decoded.image as string | null) ?? null,
        isApproved: Boolean(decoded.isApproved),
      },
    };
  } catch {
    return null;
  }
}

function isAdminRole(role?: string) {
  return role === 'ADMIN' || role === 'TEACHER';
}

const resolvePortalSession = cache(async (targetPortal: PortalType | 'auto'): Promise<PortalSession | null> => {
  if (targetPortal === 'admin') {
    const adminCookieSession = await readPortalCookie(ADMIN_SESSION_COOKIE);
    if (adminCookieSession && isAdminRole(adminCookieSession.user.role)) {
      return adminCookieSession;
    }
    const legacy = await getServerSession(authOptions);
    const legacyUser = legacy?.user as PortalSessionUser | undefined;
    if (legacyUser && isAdminRole(legacyUser.role)) {
      return { user: legacyUser };
    }
    return null;
  }

  if (targetPortal === 'student') {
    const studentCookieSession = await readPortalCookie(STUDENT_SESSION_COOKIE);
    if (studentCookieSession && studentCookieSession.user.role === 'STUDENT') {
      return studentCookieSession;
    }
    const legacy = await getServerSession(authOptions);
    const legacyUser = legacy?.user as PortalSessionUser | undefined;
    if (legacyUser && legacyUser.role === 'STUDENT') {
      return { user: legacyUser };
    }
    return null;
  }

  // Fallback for shared endpoints when portal wasn't specified
  const adminSession = await readPortalCookie(ADMIN_SESSION_COOKIE);
  if (adminSession) return adminSession;

  const studentSession = await readPortalCookie(STUDENT_SESSION_COOKIE);
  if (studentSession) return studentSession;

  const legacy = await getServerSession(authOptions);
  if (legacy?.user) {
    return { user: legacy.user as PortalSessionUser };
  }
  return null;
});

/**
 * Reads the isolated session for the requested portal ('admin' or 'student'),
 * or infers it from the `x-biohub-portal` middleware header.
 * Keeps Admin and Student sessions completely separate across browser tabs.
 */
export async function getPortalSession(explicitPortal?: PortalType): Promise<PortalSession | null> {
  let targetPortal: PortalType | 'auto' = explicitPortal ?? 'auto';
  if (targetPortal === 'auto') {
    try {
      const headerPortal = headers().get('x-biohub-portal');
      if (headerPortal === 'admin' || headerPortal === 'student') {
        targetPortal = headerPortal;
      }
    } catch {
      // ignore outside request scope
    }
  }

  return resolvePortalSession(targetPortal);
}

export default authOptions;
