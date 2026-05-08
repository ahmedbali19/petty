import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { HeroSearch } from '@/components/home/HeroSearch';
import { TopSitters } from '@/components/home/TopSitters';

const SERVICES = [
  { icon: '🏠', label: 'Pension', key: 'BOARDING', desc: 'Votre animal reste chez le sitter dans un cadre chaleureux.' },
  { icon: '🚪', label: 'Visite à domicile', key: 'HOME_VISIT', desc: 'Le sitter vient chez vous pour nourrir et promener votre animal.' },
  { icon: '🦮', label: 'Promenade', key: 'DOG_WALKING', desc: 'Des promenades quotidiennes avec un professionnel passionné.' },
  { icon: '☀️', label: 'Garderie', key: 'DAYCARE', desc: 'Journée de garde pendant vos heures de travail.' },
  { icon: '🌙', label: 'Nuit sur place', key: 'OVERNIGHT', desc: 'Le sitter dort chez vous pour un confort maximum.' },
];

const CITIES = ['Tunis', 'Ariana', 'Sousse', 'Sfax'];

const STEPS = [
  { num: '1', icon: '🔍', title: 'Cherchez', desc: 'Trouvez des sitters vérifiés dans votre ville avec les filtres qui vous conviennent.' },
  { num: '2', icon: '📅', title: 'Réservez', desc: 'Envoyez une demande de réservation et payez en toute sécurité sur la plateforme.' },
  { num: '3', icon: '🐾', title: 'Profitez', desc: 'Recevez des mises à jour en temps réel. Votre animal est entre de bonnes mains.' },
];

const TESTIMONIALS = [
  { name: 'Sana B.', city: 'Tunis, Les Berges du Lac', text: "J'ai enfin trouvé quelqu'un de confiance pour Caramel ! Les photos pendant la garde m'ont vraiment rassurée.", rating: 5 },
  { name: 'Mehdi K.', city: 'Sousse', text: "Service impeccable. Notre chatte Mia était comme chez elle. Le sitter était très professionnel.", rating: 5 },
  { name: 'Emilie D.', city: 'Tunis (Expatriée)', text: "En tant qu'expatriée, Pet'ty m'a sauvée lors de mes voyages professionnels. Enfin une solution fiable.", rating: 5 },
];

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="bg-gradient-to-br from-orange-50 via-white to-teal-50 pt-16 pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
                🇹🇳 La première plateforme en Tunisie
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-5 leading-tight">
                Trouvez un gardien de confiance pour votre animal
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                Sitters vérifiés, avis réels, paiement sécurisé. Disponible à Tunis, Ariana, Sousse et Sfax.
              </p>
              <HeroSearch />
              <div className="flex flex-wrap justify-center gap-6 mt-8 text-sm text-gray-600">
                {['✓ Sitters vérifiés par ID', '✓ Paiement sécurisé', '✓ Support 7j/7', '✓ Remboursement garanti'].map((s) => (
                  <span key={s} className="font-medium">{s}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">Comment ça marche</h2>
              <p className="text-gray-500">Trois étapes simples pour la tranquillité de vos animaux</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {STEPS.map((step) => (
                <div key={step.num} className="text-center p-6 rounded-2xl border border-gray-100 hover:border-orange-200 hover:shadow-md transition-all">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-2xl mx-auto mb-4">{step.icon}</div>
                  <div className="text-orange-500 font-bold text-sm mb-1">Étape {step.num}</div>
                  <h3 className="font-bold text-gray-900 text-lg mb-2">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Services */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">Nos services</h2>
              <p className="text-gray-500">Tout ce dont votre animal a besoin</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {SERVICES.map((s) => (
                <Link key={s.key} href={`/search?serviceType=${s.key}`}
                  className="bg-white p-5 rounded-2xl border border-gray-100 hover:border-orange-200 hover:shadow-md transition-all text-center group">
                  <div className="text-3xl mb-3">{s.icon}</div>
                  <h3 className="font-semibold text-gray-900 text-sm mb-1 group-hover:text-orange-500">{s.label}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed hidden md:block">{s.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Top Sitters */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-1">Nos meilleurs sitters</h2>
                <p className="text-gray-500">Les sitters les mieux notés à Tunis</p>
              </div>
              <Link href="/search" className="text-orange-500 font-semibold hover:underline text-sm hidden md:block">Voir tous →</Link>
            </div>
            <TopSitters city="Tunis" />
          </div>
        </section>

        {/* Cities */}
        <section className="py-16 bg-orange-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Disponible dans vos villes</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {CITIES.map((city) => (
                <Link key={city} href={`/search?city=${city}`}
                  className="bg-white rounded-2xl p-6 text-center border border-orange-100 hover:border-orange-300 hover:shadow-md transition-all group">
                  <div className="text-3xl mb-2">📍</div>
                  <div className="font-bold text-gray-900 group-hover:text-orange-500">{city}</div>
                  <div className="text-xs text-gray-500 mt-1">Sitters disponibles</div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Ce que disent nos utilisateurs</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((t) => (
                <div key={t.name} className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                  <div className="flex gap-1 mb-3">{Array.from({ length: t.rating }).map((_, i) => <span key={i} className="text-orange-400 text-lg">★</span>)}</div>
                  <p className="text-gray-700 text-sm mb-4 leading-relaxed italic">&ldquo;{t.text}&rdquo;</p>
                  <div>
                    <div className="font-semibold text-gray-900 text-sm">{t.name}</div>
                    <div className="text-xs text-gray-500">{t.city}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 bg-gradient-to-r from-orange-500 to-teal-500 text-white">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-4">Devenez sitter Pet&apos;ty</h2>
            <p className="text-lg opacity-90 mb-8">Gagnez de l&apos;argent en faisant ce que vous aimez. Rejoignez notre réseau de sitters vérifiés.</p>
            <Link href="/register" className="bg-white text-orange-500 font-bold px-8 py-3 rounded-xl hover:shadow-lg transition-all inline-block">
              Commencer gratuitement
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
