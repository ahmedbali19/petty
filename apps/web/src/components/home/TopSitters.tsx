'use client';
import { useEffect, useState } from 'react';
import { sittersApi } from '@/lib/api';
import { SitterCard } from '@/components/sitters/SitterCard';
import type { SitterProfile } from '@/types';

export function TopSitters({ city }: { city: string }) {
  const [sitters, setSitters] = useState<SitterProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sittersApi.getTop(city)
      .then((r) => setSitters(r.data))
      .catch(() => setSitters([]))
      .finally(() => setLoading(false));
  }, [city]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-gray-100 rounded-2xl h-64 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!sitters.length) {
    return (
      <div className="text-center py-16 text-gray-400">
        <div className="text-4xl mb-3">🐾</div>
        <p>Aucun sitter trouvé pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {sitters.map((sitter) => <SitterCard key={sitter.id} sitter={sitter} />)}
    </div>
  );
}
