import 'bootstrap/dist/css/bootstrap.min.css';
import 'react-bootstrap-data-grid/styles.css';
import type { ReactNode } from 'react';

export const metadata = { title: 'Bootstrap Data Grid · Next.js' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-bs-theme="light">
      <body>{children}</body>
    </html>
  );
}
