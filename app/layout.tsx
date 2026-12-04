import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GTA VI - Códigos Digitais | Xbox & PS5',
  description:
    'Compre códigos de resgate digitais de Grand Theft Auto VI para Xbox e PlayStation 5. Entrega rápida via PIX.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Unbounded:wght@500;700;900&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
