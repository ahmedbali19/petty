'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Navbar } from '@/components/layout/Navbar';
import { formatPrice } from '@/lib/utils';

export default function AdminDashboard() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'ADMIN') { router.push('/'); return; }
    adminApi.getDashboard().then((r) => setStats(r.data)).finally(() => setLoading(false));
  }, [isAuthenticated, user]);

  if (loading) return (
    <>
      <Navbar />
      <div className="flex items-center justify-center h-64"><div className="text-4xl animate-pulse">📊</div></div>
    </>
  );

  if (!stats) return null;

  const cards = [
    { label: 'Utilisateurs total', value: stats.users?.total, icon: '👥', sub: `+${stats.users?.newToday} aujourd'hui`, color: 'blue' },
    { label: 'Réservations', value: stats.bookings?.total, icon: '📅', sub: `${stats.bookings?.PENDING || 0} en attente`, color: 'orange' },
    { label: 'Revenu ce mois', value: formatPrice(stats.revenue?.thisMonth || 0), icon: '💰', sub: `Total: ${formatPrice(stats.revenue?.totalCollected || 0)}`, color: 'green' },
    { label: 'Sitters vérifiés', value: stats.sitters?.verified, icon: '✓', sub: `${stats.sitters?.pending || 0} en attente`, color: 'teal' },
  ];

  const colorMap: any = {
    blue: 'bg-blue-50 border-blue-100', orange: 'bg-orange-50 border-orange-100',
    green: 'bg-green-50 border-green-100', teal: 'bg-teal-50 border-teal-100',
  };

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Administration Pet&apos;ty</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {cards.map((c) => (
            <div key={c.label} className={`${colorMap[c.color]} border rounded-2xl p-5`}>
              <div className="text-2xl mb-2">{c.icon}</div>
              <div className="text-2xl font-bold text-gray-900">{c.value}</div>
              <div className="text-sm font-medium text-gray-600 mt-1">{c.label}</div>
              <div className="text-xs text-gray-400 mt-1">{c.sub}</div>
            </div>
          ))}
        </div>

        {/* Booking breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-4">État des réservations</h3>
            <div className="space-y-3">
              {[
                { key: 'PENDING', label: 'En attente', color: 'bg-yellow-400' },
                { key: 'CONFIRMED', label: 'Confirmées', color: 'bg-blue-400' },
                { key: 'IN_PROGRESS', label: 'En cours', color: 'bg-purple-400' },
                { key: 'COMPLETED', label: 'Terminées', color: 'bg-green-400' },
                { key: 'CANCELLED', label: 'Annulées', color: 'bg-gray-300' },
                { key: 'DISPUTED', label: 'En litige', color: 'bg-red-400' },
              ].map((s) => {
                const count = stats.bookings?.[s.key] || 0;
                const total = stats.bookings?.total || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={s.key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{s.label}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                    <div className="bg-gray-100 rounded-full h-2">
                      <div className={`${s.color} h-2 rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-4">Actions rapides</h3>
            <div className="space-y-2">
              {[
                { href: '/admin/verifications', label: `Vérifications en attente (${stats.sitters?.pending || 0})`, urgent: stats.sitters?.pending > 0 },
                { href: '/admin/users', label: 'Gestion des utilisateurs', urgent: false },
                { href: '/admin/bookings', label: 'Toutes les réservations', urgent: false },
                { href: '/admin/payouts', label: 'Virements en attente', urgent: false },
              ].map((a) => (
                <a key={a.href} href={a.href}
                  className={`block px-4 py-3 rounded-xl text-sm font-medium transition-all ${a.urgent ? 'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'}`}>
                  {a.urgent && <span className="w-2 h-2 bg-orange-500 rounded-full inline-block mr-2" />}
                  {a.label} →
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
