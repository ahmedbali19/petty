'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi, usersApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [name, setName] = useState('');
  const [role, setRole] = useState<'OWNER' | 'SITTER' | 'BOTH'>('OWNER');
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
      toast.error(err?.response?.data?.message || 'Erreur lors de l\'envoi');
    } finally { setLoading(false); }
  };

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) document.getElementById(`otp-r${index + 1}`)?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) { toast.error('Entrez les 6 chiffres'); return; }
    setLoading(true);
    try {
      const res = await authApi.verifyOtp(fullPhone, code);
      const { accessToken, refreshToken, user } = res.data;
      setAuth(user, accessToken, refreshToken);
      setStep('profile');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Code incorrect');
    } finally { setLoading(false); }
  };

  const handleCompleteProfile = async () => {
    if (!name.trim()) { toast.error('Entrez votre nom complet'); return; }
    setLoading(true);
    try {
      await usersApi.updateMe({ fullName: name, role });
      toast.success('Bienvenue sur Pet\'ty !');
      if (role === 'SITTER' || role === 'BOTH') router.push('/profile/sitter');
      else router.push('/dashboard');
    } catch (err: any) {
      toast.error('Erreur lors de la sauvegarde');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl">🐾</Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-3">
            {step === 'phone' && 'Créer votre compte'}
            {step === 'otp' && 'Vérification'}
            {step === 'profile' && 'Complétez votre profil'}
          </h1>
        </div>

        {step === 'phone' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Numéro de téléphone</label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-600 text-sm font-medium">🇹🇳 +216</span>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="XX XXX XXX" className="flex-1 px-4 py-3 border border-gray-300 rounded-r-xl focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()} />
              </div>
            </div>
            <Button onClick={handleSendOtp} loading={loading} className="w-full" size="lg">Recevoir un code SMS</Button>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-6">
            <div className="flex gap-2 justify-center">
              {otp.map((digit, i) => (
                <input key={i} id={`otp-r${i}`} type="text" inputMode="numeric" maxLength={1} value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, i)}
                  onKeyDown={(e) => { if (e.key === 'Backspace' && !digit && i > 0) document.getElementById(`otp-r${i - 1}`)?.focus(); }}
                  className="w-11 h-12 text-center text-xl font-bold border-2 border-gray-200 rounded-xl focus:outline-none focus:border-orange-400" />
              ))}
            </div>
            <Button onClick={handleVerify} loading={loading} className="w-full" size="lg">Vérifier</Button>
          </div>
        )}

        {step === 'profile' && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nom complet</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Ahmed Ben Ali"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Je suis...</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'OWNER', icon: '🏠', label: 'Propriétaire' },
                  { value: 'SITTER', icon: '🐾', label: 'Sitter' },
                  { value: 'BOTH', icon: '⭐', label: 'Les deux' },
                ].map((r) => (
                  <button key={r.value} onClick={() => setRole(r.value as any)}
                    className={`p-3 rounded-xl border-2 text-center transition-all ${role === r.value ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <div className="text-2xl mb-1">{r.icon}</div>
                    <div className="text-xs font-semibold text-gray-700">{r.label}</div>
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={handleCompleteProfile} loading={loading} className="w-full" size="lg">Créer mon compte</Button>
          </div>
        )}

        <p className="text-center text-sm text-gray-500 mt-6">
          Déjà un compte ?{' '}
          <Link href="/login" className="text-orange-500 font-medium hover:underline">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
