'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { bookingsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { getBookingStatusLabel, getBookingStatusColor, formatDate, formatPrice } from '@/lib/utils';
import type { Booking } from '@/types';

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export default function BookingsPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'owner' | 'sitter'>('owner');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
  }, [isAuthenticated]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = statusFilter ? { status: statusFilter } : {};
        const res = tab === 'owner'
          ? await bookingsApi.getOwnerBookings(params)
          : await bookingsApi.getSitterBookings(params);
        setBookings(res.data.data || []);
      } catch {} finally { setLoading(false); }
    };
    load();
  }, [tab, statusFilter]);

  const isBothOrSitter = user?.role === 'SITTER' || user?.role === 'BOTH';

  return (
    <>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Mes réservations</h1>

        {/* Tabs */}
        {isBothOrSitter && (
          <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
            {[{ value: 'owner', label: 'En tant que propriétaire' }, { value: 'sitter', label: 'En tant que sitter' }].map((t) => (
              <button key={t.value} onClick={() => setTab(t.value as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.value ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Status filter */}
        <div className="flex gap-2 flex-wrap mb-6">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${statusFilter === s ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300'}`}>
              {s ? getBookingStatusLabel(s) : 'Toutes'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-gray-100 h-24 rounded-2xl animate-pulse" />)}</div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-4xl mb-3">📅</div>
            <p className="text-gray-500">Aucune réservation trouvée.</p>
            <Link href="/search" className="mt-4 inline-block text-orange-500 font-medium hover:underline">Chercher un sitter →</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => (
              <Link key={b.id} href={`/bookings/${b.id}`}
                className="block bg-white rounded-2xl border border-gray-100 p-5 hover:border-orange-200 hover:shadow-sm transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${getBookingStatusColor(b.status)}`}>
                        {getBookingStatusLabel(b.status)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-gray-900">
                      {tab === 'owner' ? (b.sitter?.user?.fullName || 'Sitter') : (b.owner?.fullName || 'Propriétaire')}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {formatDate(b.startDate)} → {formatDate(b.endDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-900 text-lg">{formatPrice(b.totalPrice)}</div>
                    <div className="text-xs text-gray-400 mt-1">Voir les détails →</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}
