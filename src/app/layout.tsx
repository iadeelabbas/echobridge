import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'EchoBridge: live accessibility co-pilot',
  description: 'Real-time captions and AI concept cards for lectures and meetings.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="aurora" aria-hidden="true"><i className="orb o1" /><i className="orb o2" /><i className="orb o3" /><i className="grid" /></div>
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
