import type { Metadata } from 'next';
import { Unbounded, DM_Sans } from 'next/font/google';
import './globals.css';

const display = Unbounded({
  subsets: ['latin'],
  weight: ['500', '700', '900'],
  variable: '--font-display',
  display: 'swap',
});

const body = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-body',
  display: 'swap',
});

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
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
