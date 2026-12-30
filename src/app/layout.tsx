import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inter, Manrope } from 'next/font/google';
import '@/styles/globals.css';
import { NavigationLoader } from '@/components/ui/navigation-loader';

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

export const metadata: Metadata = {
  metadataBase: new URL('https://biologyhub.in'),
  title: 'BioHub | Premium Biology Learning Management System',
  description:
    'Premium Biology coaching for Classes 9-12 and Competitive Exams Preparation(JENPUS,NEET,CUET), Graduation with Zoology. Online and offline batches.',
  icons: {
    icon: '/images/biohub-logo.jpg?v=2',
    apple: '/images/biohub-logo.jpg?v=2',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable} font-sans`}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Suspense fallback={null}>
          <NavigationLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
