import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Loader2 } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageSelector } from '../components/LanguageSelector';
import { AuthVideoBackground } from '../components/AuthVideoBackground';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function LoginPage() {
  const { login, enterDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') navigate('/admin/dashboard');
      else if (user.role === 'officer') navigate('/officer/dashboard');
      else if (!user.onboarding_completed) navigate('/farmer/onboarding');
      else navigate('/farmer/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickEnter = async (role: 'farmer' | 'officer' | 'admin') => {
    setError('');
    setLoading(true);
    try {
      await enterDemo(role);
      if (role === 'admin') navigate('/admin/dashboard');
      else if (role === 'officer') navigate('/officer/dashboard');
      else navigate('/farmer/dashboard');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6">
      <AuthVideoBackground />
      <div className="relative z-10 max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white/90 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-sm">
          <Link to="/"><BrandLogo /></Link>
          <LanguageSelector />
        </div>

        <div className="bg-white/95 backdrop-blur-md rounded-3xl ka-card p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#1F2937]">Welcome Back</h1>
            <p className="text-sm text-[#64748B] mt-1">Sign in to your Kisan Alert workspace.</p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#1F2937] mb-1.5">
                Email Address or 4-Digit Farmer ID
              </label>
              <input
                id="login-email"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="1001 or farmer@kisanalert.in"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:border-[#176B45]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="text-sm font-medium text-[#1F2937]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#176B45] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:border-[#176B45]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[#176B45] hover:bg-[#135838] text-white font-semibold text-sm flex items-center justify-center gap-2 ka-transition disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-[#64748B]">Instant Access (No Login Required):</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickEnter('farmer')}
                className="min-h-[38px] rounded-lg bg-[#E8F5E9] text-[#176B45] text-xs font-semibold hover:bg-emerald-100"
              >
                Enter Farmer
              </button>
              <button
                type="button"
                onClick={() => quickEnter('officer')}
                className="min-h-[38px] rounded-lg bg-slate-100 text-[#1F2937] text-xs font-semibold hover:bg-slate-200"
              >
                Enter Officer
              </button>
              <button
                type="button"
                onClick={() => quickEnter('admin')}
                className="min-h-[38px] rounded-lg bg-slate-100 text-[#1F2937] text-xs font-semibold hover:bg-slate-200"
              >
                Enter Admin
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-[#64748B]">
            New to Kisan Alert?{' '}
            <Link to="/register" className="font-semibold text-[#176B45] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    language: 'en' as 'en' | 'te' | 'hi',
    role: 'farmer' as 'farmer' | 'officer',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      if (user.role === 'officer') navigate('/officer/dashboard');
      else navigate('/farmer/onboarding');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6">
      <AuthVideoBackground />
      <div className="relative z-10 max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white/90 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-sm">
          <Link to="/"><BrandLogo /></Link>
          <LanguageSelector />
        </div>

        <div className="bg-white/95 backdrop-blur-md rounded-3xl ka-card p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#1F2937]">Create Your Account</h1>
            <p className="text-sm text-[#64748B] mt-1">Start your smart farming journey with Kisan Alert.</p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#1F2937] mb-1">Full Name</label>
              <input
                id="reg-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Srinivas Rao"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#1F2937] mb-1">Email Address</label>
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-mobile" className="block text-sm font-medium text-[#1F2937] mb-1">Mobile (Optional)</label>
                <input
                  id="reg-mobile"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="+919876543210"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reg-lang" className="block text-sm font-medium text-[#1F2937] mb-1">Language</label>
                <select
                  id="reg-lang"
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value as 'en' | 'te' | 'hi' })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिंदी</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-role" className="block text-sm font-medium text-[#1F2937] mb-1">Account Role</label>
              <select
                id="reg-role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as 'farmer' | 'officer' })}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="farmer">Farmer</option>
                <option value="officer">Agriculture Officer</option>
              </select>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#1F2937] mb-1">Password (min 6 chars)</label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[#2E8B57] hover:bg-[#176B45] text-white font-semibold text-sm flex items-center justify-center gap-2 ka-transition disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>Create Account</span>
            </button>
          </form>

          <p className="text-center text-sm text-[#64748B]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#176B45] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ message: string; demo_reset_token?: string } | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  const [err, setErr] = useState('');

  const requestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      const data = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setResult(data);
      if (data.demo_reset_token) setResetToken(data.demo_reset_token);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      const data = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, new_password: newPassword }),
      });
      setDoneMsg(data.message);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 px-4">
      <AuthVideoBackground />
      <div className="relative z-10 max-w-md w-full mx-auto bg-white/95 backdrop-blur-md rounded-3xl ka-card p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-[#176B45]">
          <KeyRound className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[#1F2937]">Reset Password</h1>
        </div>
        {err && <div className="p-3 rounded-xl bg-red-50 text-sm text-[#DC2626]">{err}</div>}
        {doneMsg && (
          <div className="p-3 rounded-xl bg-[#E8F5E9] text-sm text-[#176B45]">
            {doneMsg} <Link to="/login" className="font-bold underline">Login now</Link>
          </div>
        )}

        <form onSubmit={requestToken} className="space-y-3">
          <label className="block text-sm font-medium">Registered Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
          />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#176B45] text-white text-sm font-semibold">
            Generate Reset Token
          </button>
        </form>

        {result && (
          <form onSubmit={submitReset} className="space-y-3 pt-4 border-t border-slate-100">
            <p className="text-xs text-[#64748B]">{result.message}</p>
            <input
              placeholder="Reset Token"
              required
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              placeholder="New Password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#2E8B57] text-white text-sm font-semibold">
              Confirm Password Reset
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
