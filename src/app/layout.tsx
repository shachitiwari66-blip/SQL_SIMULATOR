import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'SQL Office Simulator', description: 'Practise SQL like it is your first job at NovaMart.' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
