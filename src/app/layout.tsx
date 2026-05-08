import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Queue System — Cloud Admin',
  description: 'Panel administrasi cloud untuk Sistem Antrian',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
