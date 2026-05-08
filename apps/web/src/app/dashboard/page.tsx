'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { bookingsApi, notificationsApi } from '@/lib/api';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { getBookingStatusLabel, getBookingStatusColor, formatDate, formatPrice } from '@/lib/utils';
import type { Booking, Notification } from '@/types';

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [ownerBookings, setOwnerBookings] = useState<Booking[]>([]);
  const [sitterBookings, setSitterBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    const load = async () => {
      try {
        const [ownerRes, notifRes] = await Promise.all([
          bookingsApi.getOwnerBookings({ limit: 5 }),
          notificationsApi.getAll({ limit: 5 }),
        ]);
        setOwnerBookings(ownerRes.data.data || []);
        setNotifications(notifRes.data.data || []);

        if (user?.role === 'SITTER' || user?.role === 'BOTH') {
          const sitterRes = await bookingsApi.getSitterBookings({ limit: 5, status: 'PENDING' });
          setSitterBookings(sitterRes.data.data || []);
        }
      } catch {} finally { setLoading(false); }
    };
    load();
  }, [isAuthenticated, user]);

  if (!user) return null;

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Bonjour {user.fullName?.split(' ')[0]} 👋</h1>
          <p className="text-gray-500 mt-1">Bienvenue sur votre tableau de bord Pet&apos;ty</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: '🔍', label: 'Trouver un sitter', href: '/search' },
                { icon: '📅', label: 'Mes réservations', href: '/bookings' },
                { icon: '🐾', label: 'Mes animaux', href: '/profile#pets' },
                { icon: '👤', label: 'Mon profil', href: '/profile' },
              ].map((a) => (
                <Link key={a.href} href={a.href} className="bg-white rounded-xl p-4 border border-gray-100 hover:border-orange-200 hover:shadow-sm transition-all text-center group">
                  <div className="text-2xl mb-2">{a.icon}</div>
                  <div className="text-xs font-semibold text-gray-600 group-hover:text-orange-500">{a.label}</div>
                </Link>
              ))}
            </div>

            {/* Sitter pending requests */}
            {sitterBookings.length > 0 && (
              <div className="bg-orange-50 rounded-2xl p-6 border border-orange-100">
                <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                  {sitterBookings.length} demande{sitterBookings.length > 1 ? 's' : ''} en attente
                </h2>
                <div className="space-y-3">
                  {sitterBookings.map((b) => (
                    <Link key={b.id} href={`/bookings/${b.id}`}
                      className="flex items-center justify-between bg-white rounded-xl px-4 py-3 hover:shadow-sm transition-all">
                      <div>
                        <div className="font-medium text-gray-900 text-sm">{b.owner?.fullName}</div>
                        <div className="text-xs text-gray-500">{formatDate(b.startDate)} → {formatDate(b.endDate)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-orange-500">{formatPrice(b.totalPrice)}</div>
                        <Badge variant="warning">Répondre</Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Recent bookings */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900 text-lg">Réservations récentes</h2>
                <Link href="/bookings" className="text-orange-500 text-sm font-medium hover:underline">Voir tout →</Link>
              </div>
              {loading ? (
                <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="bg-gray-100 h-16 rounded-xl animate-pulse" />)}</div>
              ) : ownerBookings.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
                  <div className="text-3xl mb-2">📅</div>
                  <p className="text-gray-500 text-sm">Aucune réservation pour le moment.</p>
                  <Link href="/search" className="mt-3 inline-block">
                    <Button size="sm">Trouver un sitter</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {ownerBookings.map((b) => (
                    <Link key={b.id} href={`/bookings/${b.id}`}
                      className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-100 hover:border-orange-200 hover:shadow-sm transition-all">
                      <div>
                        <div className="font-medium text-gray-900 text-sm">{b.sitter?.user?.fullName || 'Sitter'}</div>
                        <div className="text-xs text-gray-500">{formatDate(b.startDate)} → {formatDate(b.endDate)}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${getBookingStatusColor(b.status)}`}>
                          {getBookingStatusLabel(b.status)}
                        </span>
                        <span className="font-bold text-gray-900 text-sm">{formatPrice(b.totalPrice)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Profile card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold text-lg">
                  {user.fullName?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <div className="font-semibold text-gray-900">{user.fullName}</div>
                  <div className="text-xs text-gray-500">{user.phone}</div>
                </div>
              </div>
              {!user.isVerified && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800 mb-3">
                  ⚠️ Identité non vérifiée. <Link href="/profile" className="font-medium underline">Vérifier maintenant</Link>
                </div>
              )}
              <Link href="/profile"><Button variant="outline" className="w-full" size="sm">Modifier le profil</Button></Link>
            </div>

            {/* Notifications */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4">Notifications récentes</h3>
              {notifications.length === 0 ? (
                <p className="text-sm text-gray-400">Aucune notification</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div key={n.id} className={`text-sm ${n.isRead ? 'opacity-60' : ''}`}>
                      <div className="font-medium text-gray-900">{n.title}</div>
                      <div className="text-gray-500 text-xs mt-0.5">{n.body}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
