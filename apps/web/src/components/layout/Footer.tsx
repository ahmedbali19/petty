import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🐾</span>
              <span className="text-xl font-bold text-white">Pet&apos;ty</span>
            </div>
            <p className="text-sm leading-relaxed">
              Le gardien de confiance pour vos animaux en Tunisie.
            </p>
            <div className="flex gap-4 mt-4">
              <a href="#" className="hover:text-white transition-colors text-lg" aria-label="Instagram">📷</a>
              <a href="#" className="hover:text-white transition-colors text-lg" aria-label="Facebook">📘</a>
              <a href="#" className="hover:text-white transition-colors text-lg" aria-label="TikTok">🎵</a>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wide">Plateforme</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/#how-it-works" className="hover:text-white transition-colors">Comment ça marche</Link></li>
              <li><Link href="/profile/sitter" className="hover:text-white transition-colors">Devenir sitter</Link></li>
              <li><Link href="/search" className="hover:text-white transition-colors">Trouver un sitter</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Tarifs</Link></li>
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wide">Villes</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/search?city=Tunis" className="hover:text-white transition-colors">Tunis</Link></li>
              <li><Link href="/search?city=Ariana" className="hover:text-white transition-colors">Ariana</Link></li>
              <li><Link href="/search?city=Sousse" className="hover:text-white transition-colors">Sousse</Link></li>
              <li><Link href="/search?city=Sfax" className="hover:text-white transition-colors">Sfax</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wide">Légal</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="#" className="hover:text-white transition-colors">Conditions d&apos;utilisation</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Politique de confidentialité</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">À propos</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-10 pt-6 text-center text-xs">
          © {new Date().getFullYear()} Pet&apos;ty Tunisia. Tous droits réservés. 🇹🇳
        </div>
      </div>
    </footer>
  );
}
