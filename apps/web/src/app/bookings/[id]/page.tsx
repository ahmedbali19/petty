'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { bookingsApi, messagesApi, paymentsApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';
import { getBookingStatusLabel, getBookingStatusColor, formatDate, formatPrice, formatDateTime, getPetSpeciesEmoji } from '@/lib/utils';
import type { Booking, Message } from '@/types';

const PAYMENT_METHODS = [
  { value: 'CARD', label: '💳 Carte bancaire' },
  { value: 'D17', label: '📱 D17' },
  { value: 'FLOUCI', label: '📲 Flouci' },
  { value: 'BANK_TRANSFER', label: '🏦 Virement' },
];

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [declineReason, setDeclineReason] = useState('');

  const loadBooking = async () => {
    try {
      const [bRes, mRes] = await Promise.all([
        bookingsApi.getById(id),
        messagesApi.getByBooking(id),
      ]);
      setBooking(bRes.data);
      setMessages(mRes.data.data || []);
    } catch { router.push('/bookings'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadBooking(); }, [id]);

  if (!user || !booking) return null;

  const isSitter = booking.sitter?.userId === user.id;
  const isOwner = booking.ownerId === user.id;

  const doAction = async (action: () => Promise<any>, label: string) => {
    setActionLoading(label);
    try {
      await action();
      await loadBooking();
      toast.success('Action effectuée avec succès');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur');
    } finally { setActionLoading(''); }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      await messagesApi.send(id, { content: newMessage });
      setNewMessage('');
      const mRes = await messagesApi.getByBooking(id);
      setMessages(mRes.data.data || []);
    } catch { toast.error('Impossible d\'envoyer le message'); }
  };

  const handleInitiatePayment = async () => {
    try {
      const res = await paymentsApi.initiate(id, paymentMethod);
      if (res.data.paymentUrl) window.open(res.data.paymentUrl, '_blank');
      else toast.info(JSON.stringify(res.data.instructions, null, 2));
      setShowPayment(false);
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erreur de paiement'); }
  };

  if (loading) return (
    <>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-20 text-center"><div className="text-4xl animate-pulse">🐾</div></div>
    </>
  );

  return (
    <>
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link href="/bookings" className="text-gray-400 hover:text-gray-600">← Retour</Link>
          <span className={`text-sm px-3 py-1 rounded-full font-semibold ${getBookingStatusColor(booking.status)}`}>
            {getBookingStatusLabel(booking.status)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Booking info */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h1 className="text-xl font-bold text-gray-900 mb-4">Détails de la réservation</h1>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-500">Sitter:</span> <span className="font-medium">{booking.sitter?.user?.fullName}</span></div>
                <div><span className="text-gray-500">Propriétaire:</span> <span className="font-medium">{booking.owner?.fullName}</span></div>
                <div><span className="text-gray-500">Arrivée:</span> <span className="font-medium">{formatDate(booking.startDate)}</span></div>
                <div><span className="text-gray-500">Départ:</span> <span className="font-medium">{formatDate(booking.endDate)}</span></div>
                <div><span className="text-gray-500">Prix total:</span> <span className="font-bold text-orange-500">{formatPrice(booking.totalPrice)}</span></div>
              </div>
              {booking.ownerMessage && (
                <div className="mt-4 bg-gray-50 rounded-xl p-3 text-sm text-gray-700">
                  <span className="font-medium">Message du propriétaire:</span> {booking.ownerMessage}
                </div>
              )}

              {/* Pets */}
              {booking.pets && booking.pets.length > 0 && (
                <div className="mt-4">
                  <h3 className="font-medium text-gray-700 mb-2">Animaux</h3>
                  <div className="flex gap-3 flex-wrap">
                    {booking.pets.map((pet) => (
                      <div key={pet.id} className="flex items-center gap-2 bg-orange-50 rounded-lg px-3 py-2">
                        <span>{getPetSpeciesEmoji(pet.species)}</span>
                        <span className="text-sm font-medium">{pet.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Service photos */}
            {booking.photos && booking.photos.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h3 className="font-bold text-gray-900 mb-4">Photos du service</h3>
                <div className="grid grid-cols-3 gap-3">
                  {booking.photos.map((p) => (
                    <img key={p.id} src={p.url} alt={p.caption || 'Photo'} className="rounded-xl object-cover aspect-square" />
                  ))}
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4">Messages</h3>
              <div className="space-y-3 max-h-80 overflow-y-auto mb-4">
                {messages.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">Aucun message. Démarrez la conversation !</p>
                ) : messages.map((m) => (
                  <div key={m.id} className={`flex ${m.senderId === user.id ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm ${m.senderId === user.id ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-900'}`}>
                      {m.messageType === 'SYSTEM'
                        ? <span className="italic opacity-70">{m.content}</span>
                        : m.content}
                      <div className={`text-xs mt-1 ${m.senderId === user.id ? 'text-orange-200' : 'text-gray-400'}`}>
                        {formatDateTime(m.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {!['CANCELLED', 'REFUNDED'].includes(booking.status) && (
                <div className="flex gap-2">
                  <input value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Écrivez un message..."
                    className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
                  <Button onClick={handleSendMessage} size="sm">Envoyer</Button>
                </div>
              )}
            </div>
          </div>

          {/* Actions sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
              <h3 className="font-bold text-gray-900">Actions</h3>

              {/* Sitter actions */}
              {isSitter && booking.status === 'PENDING' && (
                <>
                  <Button onClick={() => doAction(() => bookingsApi.accept(id), 'accept')}
                    loading={actionLoading === 'accept'} className="w-full">
                    ✓ Accepter la réservation
                  </Button>
                  <div className="space-y-2">
                    <input value={declineReason} onChange={(e) => setDeclineReason(e.target.value)}
                      placeholder="Raison du refus (optionnel)"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                    <Button variant="danger" onClick={() => doAction(() => bookingsApi.decline(id, declineReason), 'decline')}
                      loading={actionLoading === 'decline'} className="w-full">
                      ✗ Refuser
                    </Button>
                  </div>
                </>
              )}

              {isSitter && booking.status === 'CONFIRMED' && (
                <Button onClick={() => doAction(() => bookingsApi.start(id), 'start')}
                  loading={actionLoading === 'start'} className="w-full">
                  ▶ Démarrer le service
                </Button>
              )}

              {isSitter && booking.status === 'IN_PROGRESS' && (
                <Button onClick={() => doAction(() => bookingsApi.complete(id), 'complete')}
                  loading={actionLoading === 'complete'} variant="secondary" className="w-full">
                  ✓ Terminer le service
                </Button>
              )}

              {/* Owner actions */}
              {isOwner && booking.status === 'CONFIRMED' && !booking.payment && (
                <>
                  <Button onClick={() => setShowPayment(true)} className="w-full">
                    💳 Payer maintenant
                  </Button>
                  {showPayment && (
                    <div className="space-y-3 mt-2 p-3 bg-gray-50 rounded-xl">
                      {PAYMENT_METHODS.map((m) => (
                        <label key={m.value} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" value={m.value} checked={paymentMethod === m.value}
                            onChange={() => setPaymentMethod(m.value)} className="accent-orange-500" />
                          <span className="text-sm">{m.label}</span>
                        </label>
                      ))}
                      <Button onClick={handleInitiatePayment} className="w-full" size="sm">
                        Confirmer le paiement
                      </Button>
                    </div>
                  )}
                </>
              )}

              {/* Cancel */}
              {['PENDING', 'CONFIRMED'].includes(booking.status) && (
                <Button variant="ghost" className="w-full text-red-500 hover:text-red-600"
                  onClick={() => doAction(() => bookingsApi.cancel(id, 'Annulé par l\'utilisateur'), 'cancel')}
                  loading={actionLoading === 'cancel'}>
                  Annuler la réservation
                </Button>
              )}
            </div>

            {/* Payment status */}
            {booking.payment && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="font-medium text-gray-700 mb-2">Paiement</h3>
                <div className={`text-sm font-semibold px-3 py-2 rounded-lg ${booking.payment.status === 'CAPTURED' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                  {booking.payment.status === 'CAPTURED' ? '✓ Payé' : '⏳ En attente'}
                </div>
                <div className="text-xl font-bold text-gray-900 mt-2">{formatPrice(booking.payment.amount)}</div>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
