'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LifeBuoy, Package, RotateCcw, ShoppingBag, Users, Wallet } from 'lucide-react';
import { api } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import { Card, ErrorBanner, PageHeader, Spinner } from '@/components/ui';

interface Stats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  pendingRefunds: number;
  openComplaints: number;
  openTickets: number;
  revenue: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Stats>('/api/admin/dashboard')
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load dashboard'));
  }, []);

  if (error) {
    return (
      <div>
        <PageHeader title="Dashboard overview" />
        <ErrorBanner message={error} />
      </div>
    );
  }
  if (!stats) return <Spinner label="Loading dashboard…" />;

  const cards = [
    { label: 'Total users', value: stats.totalUsers, icon: Users, href: undefined },
    { label: 'Active products', value: stats.totalProducts, icon: Package, href: '/admin/products' },
    { label: 'Total orders', value: stats.totalOrders, icon: ShoppingBag, href: '/admin/orders' },
    { label: 'Pending orders', value: stats.pendingOrders, icon: ShoppingBag, href: '/admin/orders?status=PENDING' },
    { label: 'Completed (delivered)', value: stats.completedOrders, icon: ShoppingBag, href: '/admin/orders?status=DELIVERED' },
    { label: 'Pending refunds', value: stats.pendingRefunds, icon: RotateCcw, href: '/admin/refunds?status=REQUESTED' },
    { label: 'Open complaints', value: stats.openComplaints, icon: Users, href: '/admin/complaints?status=OPEN' },
    { label: 'Open support tickets', value: stats.openTickets, icon: LifeBuoy, href: '/admin/support' },
  ];

  return (
    <div>
      <PageHeader title="Dashboard overview" subtitle="Live counts from the database." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, href }) => {
          const inner = (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-3 text-2xl font-bold text-ink">{value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="block rounded-lg border border-gray-200 bg-white p-4 shadow-card hover:border-brand-300">
              {inner}
            </Link>
          ) : (
            <Card key={label} className="p-4">{inner}</Card>
          );
        })}
      </div>
      <Card className="mt-4 flex items-center gap-4 p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <Wallet className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm text-gray-500">Gross order value (all orders)</p>
          <p className="text-xl font-bold text-ink">{formatCurrency(stats.revenue)}</p>
        </div>
      </Card>
    </div>
  );
}
