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
    // Check if Supabase is configured
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      setConfigStatus('missing');
      console.error('Supabase config missing:', {
        hasUrl: !!url,
        hasKey: !!key,
        urlPrefix: url?.substring(0, 30)
      });
    } else {
      setConfigStatus('ok');
      console.log('Supabase configured:', {
        url: url.substring(0, 40) + '...',
        keyPrefix: key.substring(0, 20) + '...'
      });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('Attempting sign in for:', email);

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      console.error('Sign in error:', error);
      setError(error.message);
      setLoading(false);
    } else {
      console.log('Magic link sent successfully');
      setSent(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
      {/* Background gradient */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Zap className="w-7 h-7 text-white" />
          </div>
        </div>

        {/* Card */}
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 backdrop-blur-sm">
          {!sent ? (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-zinc-50 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                  Welcome back
                </h1>
                <p className="text-zinc-400">
                  Sign in to your GrowthMaxxing account
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-zinc-400 mb-2">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      required
                      className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg pl-10 pr-4 py-3 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all"
                    />
                  </div>
                </div>

                {configStatus === 'missing' && (
                  <div className="text-yellow-400 text-sm bg-yellow-400/10 border border-yellow-400/20 rounded-lg px-4 py-3 flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong>Configuration Issue:</strong> Supabase environment variables not found. Check Netlify env vars.
                    </div>
                  </div>
                )}

                {error && (
                  <div className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-emerald-500 to-blue-500 text-white font-medium py-3 px-4 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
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

              <p className="text-center text-xs text-zinc-500 mt-6">
                We&apos;ll send you a magic link to sign in instantly.
                <br />No password needed.
              </p>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6">
                <Check className="w-8 h-8 text-emerald-400" />
              </div>
              <h2 className="text-xl font-bold text-zinc-50 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
                Check your email
              </h2>
              <p className="text-zinc-400 mb-4">
                We sent a magic link to
              </p>
              <p className="text-zinc-50 font-mono text-sm bg-zinc-800/50 rounded-lg px-4 py-2 inline-block">
                {email}
              </p>
              <p className="text-zinc-500 text-sm mt-6">
                Click the link in your email to sign in.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-zinc-600 text-xs mt-8">
          Don&apos;t have an account?{' '}
          <a href="https://growthmaxxing.com" className="text-emerald-400 hover:underline">
            Get started
          </a>
        </p>
      </div>
    </div>
  );
}
