'use client';

import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export function GoogleLoginSection({ disabled = false }: { disabled?: boolean }) {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get('google_error');
    if (errorParam) {
      setGoogleError(errorParam);
    }
  }, []);

  const handleGoogleSignIn = async () => {
    setGoogleError('');
    setIsGoogleLoading(true);

    try {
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
    <div className="mt-5">
      <div className="relative flex items-center justify-center my-4">
        <div className="border-t border-border/80 w-full" />
        <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
          Or continue with
        </span>
        <div className="border-t border-border/80 w-full" />
      </div>

      {googleError && (
        <div className="flex items-start gap-2.5 p-3 mb-3 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-xs leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{googleError}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={disabled || isGoogleLoading}
        className="w-full h-11 rounded-full border border-border/90 bg-white hover:bg-surface-muted/70 text-navy text-sm font-semibold flex items-center justify-center gap-2.5 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
        <span>{isGoogleLoading ? 'Redirecting to Google...' : 'Continue with Google'}</span>
      </button>
    </div>
  );
}
