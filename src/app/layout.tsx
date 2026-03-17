import type { Metadata } from 'next';
import { Syne, DM_Sans } from 'next/font/google';
import './globals.css';

const syne = Syne({ subsets: ['latin'], variable: '--font-syne', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'PromoteHour — Press Release Monitor',
  description: 'PR Autopilot — Monitor wire services and auto-pitch journalists',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable}`}>
      <body style={{ backgroundColor: '#0a0a0a', color: '#f5f5f0', margin: 0 }}>
        <nav
          className="px-6 py-3 border-b flex items-center justify-between"
          style={{ borderColor: '#262626', backgroundColor: '#0a0a0a' }}
        >
          <div className="flex items-center gap-6">
            <span
              className="text-lg font-bold"
              style={{ color: '#00d4aa', fontFamily: 'Syne, sans-serif' }}
            >
              PromoteHour
            </span>
            <nav className="flex gap-4">
              {[
                { href: '/', label: 'Dashboard' },
                { href: '/journalists', label: 'Journalists' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm hover:opacity-100 transition-opacity"
                  style={{ color: '#888888', fontFamily: 'DM Sans, sans-serif' }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
          <span className="text-xs" style={{ color: '#333333' }}>
            v3.0 · Internal Only
          </span>
        </nav>
        <main className="p-6">{children}</main>
      </body>
    </html>
  );
}
