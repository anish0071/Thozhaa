import React, { useState } from 'react';
import { User, Lock, ArrowRight, Sparkles, UserCheck, ShieldAlert } from 'lucide-react';
import { User as UserType } from '../types';

interface AuthViewProps {
  onAuthSuccess: (user: UserType) => void;
}

export default function AuthView({ onAuthSuccess }: AuthViewProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'neutral'>('neutral');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    
    setError(null);
    setLoading(true);

    const endpoint = isLogin ? '/api/login' : '/api/register';
    const body = isLogin 
      ? { username: username.trim(), password }
      : { username: username.trim(), password, gender };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (data.success && data.user) {
        onAuthSuccess(data.user);
      }
    } catch (err: any) {
      setError(err.message || 'Connection failed. Please check if server is running.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setUsername('');
    setPassword('');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden" 
         style={{ background: 'radial-gradient(circle at center, #F5EBE0 0%, #E3D5CA 100%)' }}>
      
      {/* Decorative blurred background shapes */}
      <div className="absolute w-80 h-80 rounded-full bg-orange-200/40 blur-3xl -top-10 -left-10 animate-pulse" />
      <div className="absolute w-96 h-96 rounded-full bg-stone-300/30 blur-3xl -bottom-10 -right-10" />

      {/* Main card */}
      <div className="w-full max-w-md bg-white/70 backdrop-blur-md border border-stone-200/80 shadow-2xl rounded-3xl p-8 transition-all duration-300 hover:shadow-stone-400/20">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-stone-800 text-white mb-4 shadow-md">
            <Sparkles className="w-6 h-6 text-orange-200" />
          </div>
          <h2 className="text-3xl font-extrabold text-stone-850 tracking-tight">
            {isLogin ? 'Vanakkam!' : 'Pudhu Account!'}
          </h2>
          <p className="text-sm text-stone-500 mt-2">
            {isLogin ? 'Log in to chat with your friend Thozhaa' : 'Sign up and tell Thozhaa about yourself'}
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-center gap-3 animate-headshake">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        {/* Auth form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-2">Username</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-stone-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. karthik"
                disabled={loading}
                className="w-full bg-white/80 border border-stone-300/60 rounded-2xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-stone-650 focus:border-transparent transition-all placeholder-stone-400 text-stone-800 shadow-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider mb-2">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-stone-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading}
                className="w-full bg-white/80 border border-stone-300/60 rounded-2xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-stone-650 focus:border-transparent transition-all placeholder-stone-400 text-stone-800 shadow-sm"
              />
            </div>
          </div>

          {/* Gender Selector (Register-only) */}
          {!isLogin && (
            <div className="space-y-2 animate-fadein">
              <label className="block text-xs font-semibold text-stone-600 uppercase tracking-wider">Your Gender (Chat Preference)</label>
              <p className="text-[11px] text-stone-400">This helps Thozhaa address you correctly ('da/nanba' vs 'di/nanbi')</p>
              <div className="grid grid-cols-3 gap-3 pt-1">
                {[
                  { value: 'male', label: 'Male', emoji: '👦', labelDesc: 'da / nanba' },
                  { value: 'female', label: 'Female', emoji: '👧', labelDesc: 'di / nanbi' },
                  { value: 'neutral', label: 'Neutral', emoji: '👤', labelDesc: 'da / nanba' }
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setGender(opt.value as any)}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all ${
                      gender === opt.value
                        ? 'bg-stone-800 text-white border-transparent shadow-md scale-105'
                        : 'bg-white/80 text-stone-600 border-stone-350/50 hover:bg-stone-50'
                    }`}
                  >
                    <span className="text-lg mb-1">{opt.emoji}</span>
                    <span className="text-xs font-bold">{opt.label}</span>
                    <span className="text-[9px] opacity-70 mt-0.5">{opt.labelDesc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-stone-800 hover:bg-stone-700 disabled:opacity-60 text-white py-3.5 rounded-2xl text-sm font-semibold transition-all shadow-md cursor-pointer mt-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>{isLogin ? 'Login to Thozhaa' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Mode Toggle Link */}
        <div className="text-center mt-6 pt-6 border-t border-stone-200/50">
          <button
            onClick={toggleMode}
            disabled={loading}
            className="text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors"
          >
            {isLogin ? (
              <span>Don't have an account? <strong className="text-stone-800 underline">Register here</strong></span>
            ) : (
              <span>Already have an account? <strong className="text-stone-800 underline">Login here</strong></span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
