'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import { Zap, Mail, ArrowRight, Loader2, Check, AlertTriangle } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [configStatus, setConfigStatus] = useState<'checking' | 'ok' | 'missing'>('checking');
  const supabase = createClient();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      setConfigStatus('missing');
      console.error('Supabase config missing:', { hasUrl: !!url, hasKey: !!key });
    } else {
      setConfigStatus('ok');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSent(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#1A7F44] flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-[#1A1A1A]">GrowthMaxxing</span>
        </div>

        {/* Card */}
        <div className="bg-white border border-[#E5E4E0] rounded-2xl p-8 shadow-sm">
          {!sent ? (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-[#1A1A1A] mb-2">
                  Welcome back
                </h1>
                <p className="text-[#555555]">
                  Sign in to your account
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-[#1A1A1A] mb-2">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#999999]" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      required
                      className="w-full bg-white border border-[#E5E4E0] rounded-xl pl-10 pr-4 py-3 text-[#1A1A1A] placeholder-[#999999] focus:outline-none focus:ring-2 focus:ring-[#1A7F44]/20 focus:border-[#1A7F44] transition-all"
                    />
                  </div>
                </div>

                {configStatus === 'missing' && (
                  <div className="text-amber-700 text-sm bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong>Configuration Issue:</strong> Supabase environment variables not found.
                    </div>
                  </div>
                )}

                {error && (
                  <div className="text-red-700 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1A7F44] text-white font-semibold py-3 px-4 rounded-xl hover:bg-[#166639] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      Continue with magic link
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="text-center text-sm text-[#999999] mt-6">
                We&apos;ll send you a magic link to sign in instantly.
                <br />No password needed.
              </p>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-[#E8F5ED] flex items-center justify-center mx-auto mb-6">
                <Check className="w-8 h-8 text-[#1A7F44]" />
              </div>
              <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">
                Check your email
              </h2>
              <p className="text-[#555555] mb-4">
                We sent a magic link to
              </p>
              <p className="text-[#1A1A1A] font-mono text-sm bg-[#F3F2EE] rounded-xl px-4 py-2 inline-block">
                {email}
              </p>
              <p className="text-[#999999] text-sm mt-6">
                Click the link in your email to sign in.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-[#999999] text-sm mt-8">
          Don&apos;t have an account?{' '}
          <a href="https://growthmaxxing.com/pricing" className="text-[#1A7F44] font-medium hover:underline">
            Get started
          </a>
        </p>
      </div>
    </div>
  );
}
