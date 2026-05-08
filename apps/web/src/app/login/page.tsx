'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);

  const fullPhone = `+216${phone}`;

  const handleSendOtp = async () => {
    if (phone.length < 8) { toast.error('Numéro de téléphone invalide'); return; }
    setLoading(true);
    try {
      await authApi.sendOtp(fullPhone);
      setStep('otp');
      toast.success('Code envoyé par SMS !');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erreur lors de l\'envoi du code');
    } finally { setLoading(false); }
  };

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) { toast.error('Entrez les 6 chiffres du code'); return; }
    setLoading(true);
    try {
      const res = await authApi.verifyOtp(fullPhone, code);
      const { user, accessToken, refreshToken } = res.data;
      setAuth(user, accessToken, refreshToken);
      toast.success(`Bienvenue ${user.fullName || ''} !`);
      if (user.role === 'ADMIN') router.push('/admin');
      else router.push('/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Code incorrect');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl">🐾</Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-3">
            {step === 'phone' ? 'Connexion à Pet\'ty' : 'Vérification'}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {step === 'phone'
              ? 'Entrez votre numéro de téléphone tunisien'
              : `Code envoyé au +216${phone}`}
          </p>
        </div>

        {step === 'phone' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Numéro de téléphone</label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-600 text-sm font-medium">
                  🇹🇳 +216
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="XX XXX XXX"
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-r-xl focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                />
              </div>
            </div>
            <Button onClick={handleSendOtp} loading={loading} className="w-full" size="lg">
              Recevoir un code SMS
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 text-center">Code de vérification</label>
              <div className="flex gap-2 justify-center">
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    id={`otp-${i}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(e.target.value, i)}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !digit && i > 0) {
                        document.getElementById(`otp-${i - 1}`)?.focus();
                      }
                    }}
                    className="w-11 h-12 text-center text-xl font-bold border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                  />
                ))}
              </div>
            </div>
            <Button onClick={handleVerify} loading={loading} className="w-full" size="lg">
              Vérifier et se connecter
            </Button>
            <button
              onClick={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); }}
              className="w-full text-sm text-gray-500 hover:text-orange-500"
            >
              Changer de numéro
            </button>
          </div>
        )}

        <p className="text-center text-sm text-gray-500 mt-6">
          Nouveau sur Pet&apos;ty ?{' '}
          <Link href="/register" className="text-orange-500 font-medium hover:underline">
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
