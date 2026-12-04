import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'EchoBridge: live accessibility co-pilot',
  description: 'Real-time captions and AI concept cards for lectures and meetings.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
