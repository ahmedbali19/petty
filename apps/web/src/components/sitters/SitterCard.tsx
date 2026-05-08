import Link from 'next/link';
import { StarRating } from '@/components/ui/StarRating';
import { Badge } from '@/components/ui/Badge';
import { getServiceIcon, getServiceLabel, formatPrice } from '@/lib/utils';
import type { SitterProfile } from '@/types';

interface SitterCardProps {
  sitter: SitterProfile;
}

export function SitterCard({ sitter }: SitterCardProps) {
  const lowestPrice = sitter.services?.length
    ? Math.min(...sitter.services.map((s) => s.pricePerUnit))
    : null;

  const coverImage = sitter.galleryUrls?.[0] || null;

  return (
    <Link href={`/sitters/${sitter.id}`} className="group block">
      <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
        {/* Photo */}
        <div className="relative h-48 bg-gradient-to-br from-orange-100 to-teal-100">
          {coverImage ? (
            <img src={coverImage} alt={sitter.user?.fullName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl">🐾</div>
          )}
          {sitter.verificationStatus === 'VERIFIED' && (
            <div className="absolute top-3 left-3">
              <Badge variant="success">✓ Vérifié</Badge>
            </div>
          )}
          {sitter.instantBookEnabled && (
            <div className="absolute top-3 right-3">
              <Badge variant="blue">⚡ Réservation instantanée</Badge>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <div className="flex items-start justify-between mb-1">
            <h3 className="font-semibold text-gray-900 group-hover:text-orange-500 transition-colors">
              {sitter.user?.fullName}
            </h3>
          </div>

          <p className="text-sm text-gray-500 mb-2">
            📍 {sitter.district}, {sitter.city}
          </p>

          {/* Rating */}
          <div className="flex items-center gap-2 mb-3">
            {sitter.avgRating ? (
              <>
                <StarRating rating={sitter.avgRating} size="sm" />
                <span className="text-sm font-medium text-gray-700">{sitter.avgRating.toFixed(1)}</span>
                <span className="text-xs text-gray-400">({sitter.totalReviews} avis)</span>
              </>
            ) : (
              <span className="text-xs text-gray-400">Nouveau sitter</span>
            )}
          </div>

          {/* Services */}
          <div className="flex flex-wrap gap-1 mb-3">
            {sitter.services?.slice(0, 3).map((s) => (
              <span
                key={s.id}
                className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full"
              >
                {getServiceIcon(s.serviceType)} {getServiceLabel(s.serviceType)}
              </span>
            ))}
            {(sitter.services?.length || 0) > 3 && (
              <span className="text-xs text-gray-400">+{(sitter.services?.length || 0) - 3}</span>
            )}
          </div>

          {/* Price */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-50">
            <div className="text-sm text-gray-500">
              À partir de{' '}
              <span className="font-bold text-gray-900 text-base">
                {lowestPrice !== null ? formatPrice(lowestPrice) : '—'}
              </span>
            </div>
            <span className="text-xs text-orange-500 font-medium group-hover:underline">
              Voir le profil →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
