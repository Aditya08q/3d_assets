import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/syne/wght.css';
import '@fontsource-variable/manrope/wght.css';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/700.css';
import '@fontsource/mukta/800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mark studio website',
  description:
    'Mark is a studio for AI agents, drone light shows, outdoor billboard advertising and 3D printing.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'dark' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      {/* `lock` holds scroll while the intro plays; the behaviour module removes it. */}
      <body className="lock">{children}</body>
    </html>
  );
}
