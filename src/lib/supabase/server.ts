import { createServerClient } from '@supabase/ssr';
import type { NextRequest, NextResponse } from 'next/server';

export function createSupabaseRouteClient(request: NextRequest, response?: NextResponse) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;

  if (!url || !publishableKey) {
    throw new Error('Supabase URL or publishable key is missing.');
  }

  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: Parameters<NextResponse['cookies']['set']>[2];
  }> = [];

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({ name, value, options });
          if (response) {
            response.cookies.set(name, value, options);
          }
        });
      },
    },
  });

  function applyCookies(targetResponse: NextResponse) {
    pendingCookies.forEach(({ name, value, options }) => {
      targetResponse.cookies.set(name, value, options);
    });
    return targetResponse;
  }

  return { supabase, applyCookies };
}
