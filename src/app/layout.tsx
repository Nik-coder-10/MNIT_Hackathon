import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from '@/components/providers';
import { Footer, Header } from '@/components/layout';
import { ChatbotWidget } from '@/components/chatbot';

export const metadata: Metadata = {
  title: 'Shopverse — Everyday Store',
  description:
    'Open-source e-commerce platform: browse products, place mock-checkout orders, track deliveries, refunds, complaints and support tickets.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          {children}
          <Footer />
          <ChatbotWidget />
        </Providers>
      </body>
    </html>
  );
}
