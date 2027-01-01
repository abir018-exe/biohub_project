import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { Inter, Manrope } from 'next/font/google';
import '@/styles/globals.css';
import { NavigationLoader } from '@/components/ui/navigation-loader';
import { ThemeProvider, THEME_INIT_SCRIPT } from '@/components/theme/theme-provider';
import { PwaInstallProvider, PWA_INIT_SCRIPT } from '@/components/pwa/pwa-install-provider';
import { MotionProvider } from '@/components/ui/motion-primitives';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-heading',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#101C36',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://biologyhub.in'),
  title: 'BioHub | Premium Biology Learning Management System',
  description:
    'Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology. Online and offline batches.',
  appleWebApp: {
    capable: true,
    title: 'BioHub',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/icon-192.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${manrope.variable} font-sans`}
    >
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PWA_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <MotionProvider>
          <ThemeProvider>
            <PwaInstallProvider>
              <Suspense fallback={null}>
                <NavigationLoader />
              </Suspense>
              {children}
            </PwaInstallProvider>
          </ThemeProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
