import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GTA VI - Códigos Digitais | Xbox & PS5',
  description: 'Compre códigos de resgate digitais de Grand Theft Auto VI para Xbox e PlayStation 5. Entrega rápida via PIX.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
