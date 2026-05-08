'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { sittersApi, bookingsApi, reviewsApi, petsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StarRating } from '@/components/ui/StarRating';
import { SitterCard } from '@/components/sitters/SitterCard';
import { toast } from '@/components/ui/Toaster';
import { formatPrice, formatDate, getServiceIcon, getServiceLabel, getPetSpeciesEmoji, calculateNights } from '@/lib/utils';
import type { SitterProfile, Pet, Review } from '@/types';

export default function SitterProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [sitter, setSitter] = useState<SitterProfile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [breakdown, setBreakdown] = useState<any>(null);
  const [myPets, setMyPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);

  // Booking form
  const [selectedService, setSelectedService] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedPets, setSelectedPets] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, rRes, brRes] = await Promise.all([
          sittersApi.getById(id),
          reviewsApi.getSitterReviews(id),
          reviewsApi.getSitterBreakdown(id),
        ]);
        setSitter(sRes.data);
        setReviews(rRes.data.data || []);
        setBreakdown(brRes.data);
        if (sRes.data.services?.length > 0) setSelectedService(sRes.data.services[0].id);

        if (isAuthenticated) {
          const pRes = await petsApi.getAll();
          setMyPets(pRes.data || []);
        }
      } catch { router.push('/search'); }
      finally { setLoading(false); }
    };
    load();
  }, [id, isAuthenticated]);

  const handleBooking = async () => {
    if (!isAuthenticated) { router.push('/login'); return; }
    if (!startDate || !endDate) { toast.error('Sélectionnez les dates'); return; }
    if (selectedPets.length === 0) { toast.error('Sélectionnez au moins un animal'); return; }
    setBookingLoading(true);
    try {
      const res = await bookingsApi.create({
        sitterId: id, serviceId: selectedService,
        startDate, endDate, petIds: selectedPets,
        ownerMessage: message || undefined,
      });
      toast.success('Demande de réservation envoyée !');
      router.push(`/bookings/${res.data.id}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur lors de la réservation');
    } finally { setBookingLoading(false); }
  };

  const service = sitter?.services?.find((s) => s.id === selectedService);
  const nights = startDate && endDate ? calculateNights(startDate, endDate) : 1;
  const totalPrice = service ? service.pricePerUnit * nights + service.additionalPetPrice * Math.max(0, selectedPets.length - 1) * nights : 0;

  if (loading) return (
    <>
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-20 text-center"><div className="text-5xl animate-pulse">🐾</div></div>
    </>
  );
  if (!sitter) return null;

  return (
    <>
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left: Profile */}
          <div className="lg:col-span-2 space-y-8">
            {/* Hero */}
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="h-56 bg-gradient-to-br from-orange-100 to-teal-100 relative">
                {sitter.galleryUrls[0] && (
                  <img src={sitter.galleryUrls[0]} alt={sitter.user?.fullName} className="w-full h-full object-cover" />
                )}
                {sitter.verificationStatus === 'VERIFIED' && (
                  <div className="absolute top-4 left-4"><Badge variant="success">✓ Identité vérifiée</Badge></div>
                )}
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">{sitter.user?.fullName}</h1>
                    <p className="text-gray-500 mt-1">📍 {sitter.district}, {sitter.city}</p>
                  </div>
                  <div className="text-right">
                    {sitter.avgRating ? (
                      <>
                        <div className="flex items-center gap-1 justify-end">
                          <StarRating rating={sitter.avgRating} size="md" />
                          <span className="font-bold text-gray-900">{sitter.avgRating.toFixed(1)}</span>
                        </div>
                        <div className="text-xs text-gray-400">{sitter.totalReviews} avis</div>
                      </>
                    ) : <span className="text-sm text-gray-400">Nouveau sitter</span>}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-4 bg-gray-50 rounded-xl p-4">
                  <div className="text-center"><div className="font-bold text-gray-900">{sitter.yearsExperience} ans</div><div className="text-xs text-gray-500">Expérience</div></div>
                  <div className="text-center"><div className="font-bold text-gray-900">{sitter.responseRate?.toFixed(0) || '—'}%</div><div className="text-xs text-gray-500">Taux de réponse</div></div>
                  <div className="text-center"><div className="font-bold text-gray-900">{sitter.maxPetsSimultaneous}</div><div className="text-xs text-gray-500">Max animaux</div></div>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-2">
                  {sitter.homeType && <Badge variant="gray">🏠 {sitter.homeType === 'HOUSE' ? 'Maison' : sitter.homeType === 'VILLA' ? 'Villa' : 'Appartement'}</Badge>}
                  {sitter.hasEnclosedGarden && <Badge variant="success">🌿 Jardin clôturé</Badge>}
                  {sitter.hasOwnPets && <Badge variant="blue">🐾 A ses propres animaux</Badge>}
                  {sitter.instantBookEnabled && <Badge variant="primary">⚡ Réservation instantanée</Badge>}
                </div>
              </div>
            </div>

            {/* About */}
            {sitter.bioFr && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="font-bold text-gray-900 text-lg mb-3">À propos</h2>
                <p className="text-gray-600 text-sm leading-relaxed">{sitter.bioFr}</p>
              </div>
            )}

            {/* Services */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="font-bold text-gray-900 text-lg mb-4">Services proposés</h2>
              <div className="space-y-3">
                {sitter.services?.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-orange-200 transition-all">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getServiceIcon(s.serviceType)}</span>
                      <div>
                        <div className="font-semibold text-gray-900">{getServiceLabel(s.serviceType)}</div>
                        {s.descriptionFr && <div className="text-xs text-gray-500 mt-0.5">{s.descriptionFr}</div>}
                        {s.additionalPetPrice > 0 && <div className="text-xs text-gray-400">+{formatPrice(s.additionalPetPrice)} par animal supplémentaire</div>}
                      </div>
                    </div>
                    <div className="font-bold text-orange-500 text-lg">{formatPrice(s.pricePerUnit)}<span className="text-xs text-gray-400 font-normal">/{s.unit === 'NIGHT' ? 'nuit' : s.unit === 'VISIT' ? 'visite' : 'jour'}</span></div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gallery */}
            {sitter.galleryUrls.length > 1 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h2 className="font-bold text-gray-900 text-lg mb-4">Photos</h2>
                <div className="grid grid-cols-3 gap-3">
                  {sitter.galleryUrls.slice(0, 6).map((url, i) => (
                    <img key={i} src={url} alt={`Photo ${i + 1}`} className="rounded-xl object-cover aspect-square" />
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="font-bold text-gray-900 text-lg mb-4">
                Avis ({breakdown?.count || 0})
              </h2>
              {breakdown?.count > 0 && (
                <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 rounded-xl p-4">
                  {[
                    { key: 'communication', label: 'Communication' },
                    { key: 'reliability', label: 'Fiabilité' },
                    { key: 'care', label: 'Qualité des soins' },
                    { key: 'value', label: 'Rapport qualité/prix' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{item.label}</span>
                      <div className="flex items-center gap-1">
                        <StarRating rating={breakdown.averages[item.key] || 0} size="sm" />
                        <span className="text-xs font-medium">{(breakdown.averages[item.key] || 0).toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {reviews.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">Aucun avis pour l&apos;instant. Soyez le premier !</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <div key={r.id} className="border-b border-gray-50 pb-4 last:border-0">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold">
                          {r.reviewer?.fullName?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-sm text-gray-900">{r.reviewer?.fullName}</div>
                          <div className="text-xs text-gray-400">{formatDate(r.createdAt)}</div>
                        </div>
                        <StarRating rating={r.overallRating} size="sm" className="ml-auto" />
                      </div>
                      {r.textReview && <p className="text-sm text-gray-600 italic">&ldquo;{r.textReview}&rdquo;</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Booking widget */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-md p-6 space-y-4">
              <div>
                <h3 className="font-bold text-gray-900 text-lg mb-1">Réserver</h3>
                {service && <p className="text-2xl font-bold text-orange-500">{formatPrice(service.pricePerUnit)}<span className="text-sm text-gray-400 font-normal">/{service.unit === 'NIGHT' ? 'nuit' : 'jour'}</span></p>}
              </div>

              {/* Service selector */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Service</label>
                <select value={selectedService} onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-orange-400">
                  {sitter.services?.map((s) => (
                    <option key={s.id} value={s.id}>{getServiceIcon(s.serviceType)} {getServiceLabel(s.serviceType)} — {formatPrice(s.pricePerUnit)}</option>
                  ))}
                </select>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Arrivée</label>
                  <input type="date" value={startDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Départ</label>
                  <input type="date" value={endDate} min={startDate || new Date().toISOString().split('T')[0]} onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
                </div>
              </div>

              {/* Pets */}
              {isAuthenticated && myPets.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase">Mes animaux</label>
                  <div className="space-y-2">
                    {myPets.map((pet) => (
                      <label key={pet.id} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={selectedPets.includes(pet.id)}
                          onChange={(e) => setSelectedPets(e.target.checked ? [...selectedPets, pet.id] : selectedPets.filter((p) => p !== pet.id))}
                          className="accent-orange-500" />
                        <span className="text-sm">{getPetSpeciesEmoji(pet.species)} {pet.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Message */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Message (optionnel)</label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3}
                  placeholder="Informations sur votre animal, besoins particuliers..."
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none" />
              </div>

              {/* Price breakdown */}
              {startDate && endDate && service && (
                <div className="bg-gray-50 rounded-xl p-3 text-sm space-y-1">
                  <div className="flex justify-between text-gray-600">
                    <span>{formatPrice(service.pricePerUnit)} × {nights} nuit{nights > 1 ? 's' : ''}</span>
                    <span>{formatPrice(service.pricePerUnit * nights)}</span>
                  </div>
                  {selectedPets.length > 1 && (
                    <div className="flex justify-between text-gray-600">
                      <span>+{selectedPets.length - 1} animal(s) supp.</span>
                      <span>{formatPrice(service.additionalPetPrice * (selectedPets.length - 1) * nights)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-200">
                    <span>Total</span>
                    <span className="text-orange-500">{formatPrice(totalPrice)}</span>
                  </div>
                </div>
              )}

              <Button onClick={handleBooking} loading={bookingLoading} className="w-full" size="lg">
                {isAuthenticated ? 'Demander une réservation' : 'Se connecter pour réserver'}
              </Button>

              <p className="text-xs text-gray-400 text-center">
                Aucun paiement prélevé avant confirmation
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
