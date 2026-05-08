'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { sittersApi } from '@/lib/api';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SitterCard } from '@/components/sitters/SitterCard';
import { Button } from '@/components/ui/Button';
import type { SitterProfile, PaginatedResponse } from '@/types';

const CITIES = ['Tunis', 'Ariana', 'Sousse', 'Sfax', 'La Marsa', 'Carthage'];
const SERVICES = [
  { value: 'BOARDING', label: '🏠 Pension' },
  { value: 'HOME_VISIT', label: '🚪 Visite domicile' },
  { value: 'DOG_WALKING', label: '🦮 Promenade' },
  { value: 'DAYCARE', label: '☀️ Garderie' },
  { value: 'OVERNIGHT', label: '🌙 Nuit sur place' },
];

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [sitters, setSitters] = useState<SitterProfile[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [city, setCity] = useState(searchParams.get('city') || 'Tunis');
  const [serviceType, setServiceType] = useState(searchParams.get('serviceType') || '');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') || '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') || '');
  const [page, setPage] = useState(1);

  const fetchSitters = async (params: any) => {
    setLoading(true);
    try {
      const res = await sittersApi.search({ ...params, limit: 12 });
      setSitters(res.data.data || []);
      setMeta(res.data.meta || { total: 0, page: 1, totalPages: 1 });
    } catch {
      setSitters([]);
    } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchSitters({ city, serviceType: serviceType || undefined, startDate: startDate || undefined, endDate: endDate || undefined, page });
  }, [city, serviceType, startDate, endDate, page]);

  const handleSearch = () => { setPage(1); };

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search bar */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <select value={city} onChange={(e) => setCity(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400">
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400">
              <option value="">Tous les services</option>
              {SERVICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400" />
            <input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400" />
            <Button onClick={handleSearch} className="w-full">Rechercher</Button>
          </div>
        </div>

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            {loading ? 'Recherche...' : `${meta.total} sitter${meta.total !== 1 ? 's' : ''} trouvé${meta.total !== 1 ? 's' : ''} à ${city}`}
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-gray-100 rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : sitters.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucun sitter trouvé</h3>
            <p className="text-gray-500 mb-6">Essayez de modifier vos critères de recherche ou choisissez une autre ville.</p>
            <Button onClick={() => { setServiceType(''); setStartDate(''); setEndDate(''); }}>
              Effacer les filtres
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sitters.map((sitter) => <SitterCard key={sitter.id} sitter={sitter} />)}
            </div>

            {meta.totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-10">
                <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)} size="sm">← Précédent</Button>
                <span className="px-4 py-2 text-sm text-gray-600">Page {page} / {meta.totalPages}</span>
                <Button variant="outline" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)} size="sm">Suivant →</Button>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="text-4xl animate-pulse">🐾</div></div>}>
      <SearchContent />
    </Suspense>
  );
}
