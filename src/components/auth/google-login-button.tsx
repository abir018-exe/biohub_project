'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Info, ShieldCheck } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export function GoogleLoginSection({
  disabled = false,
  mode = 'login',
}: {
  disabled?: boolean;
  mode?: 'login' | 'register';
}) {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [alreadyRegisteredEmail, setAlreadyRegisteredEmail] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get('google_status');
    const emailParam = params.get('email');
    const errorParam = params.get('google_error');

    if (statusParam === 'already_registered') {
      setAlreadyRegisteredEmail(emailParam || '');
    } else if (errorParam) {
      setGoogleError(errorParam);
    }
  }, []);

  const handleGoogleSignIn = async () => {
    setGoogleError('');
    setAlreadyRegisteredEmail(null);
    setIsGoogleLoading(true);

    try {
      const secureFlag = window.location.protocol === 'https:' ? '; secure' : '';
      document.cookie = `biohub_auth_intent=${mode}; path=/; max-age=600; samesite=lax${secureFlag}`;

      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setGoogleError(error.message || 'Unable to start Google sign-in.');
        setIsGoogleLoading(false);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to start Google sign-in.';
      setGoogleError(message);
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {alreadyRegisteredEmail !== null && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300/80 p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="font-heading font-bold text-sm text-navy">
                You are already registered
              </p>
              <p className="text-xs sm:text-sm text-navy/80 leading-relaxed">
                {alreadyRegisteredEmail
                  ? `An account with ${alreadyRegisteredEmail} already exists. Please go to Sign In to access your portal.`
                  : 'You have already registered with this Google account. Please go to Sign In to continue.'}
              </p>
            </div>
          </div>
          <div className="pl-11">
            <Link
              href="/auth/login?portal=student"
              prefetch={false}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm"
            >
              <span>Go to Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {googleError && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive-light border border-destructive/25 text-destructive text-sm font-medium leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{googleError}</span>
        </div>
      )}

      <div className="rounded-2xl bg-primary-light/45 border border-primary/15 p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-white border border-primary/15 text-primary flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-heading font-bold text-sm text-navy">
              {mode === 'register' ? '1-Click Google Registration' : 'Google Account Sign-In'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {mode === 'register'
                ? 'Sign up instantly with your Google account. You can complete your admission profile inside the portal.'
                : 'Sign in securely with your Google account—no separate password required.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={disabled || isGoogleLoading}
          className="w-full h-12 rounded-full border border-border bg-white hover:bg-primary-light/30 hover:border-primary/40 text-navy text-sm font-semibold flex items-center justify-center gap-3 transition-all shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <svg
            width="20"
            height="20"
            className="w-5 h-5 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>
            {isGoogleLoading
              ? 'Redirecting to Google...'
              : mode === 'register'
              ? 'Register with Google'
              : 'Continue with Google'}
          </span>
        </button>
      </div>
    </div>
  );
}
