import React, { useState } from 'react';
import { ChefHat, ShieldCheck, User, Mail, Lock, ArrowRight } from 'lucide-react';
import { User as UserType } from '../types';

interface AuthModalProps {
  onLoginSuccess: (user: UserType, token: string) => void;
  onClose?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onLoginSuccess, onClose }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'customer'>('customer');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validateEmail = (emailStr: string): string | null => {
    if (!emailStr || !emailStr.trim()) return 'Email address is required.';
    const trimmed = emailStr.toLowerCase().trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(trimmed)) {
      return 'Please enter a valid email address (e.g. name@domain.com).';
    }

    const parts = trimmed.split('@');
    if (parts.length !== 2) return 'Invalid email structure.';
    const [username, domain] = parts;

    if (username.length < 2) return 'Email username is too short.';
    if (/^(.)\1{4,}/.test(username) || /^(asdf+|qwerty+|zxcvb+|123456+|testtest|fakefake|spamspam)$/i.test(username)) {
      return 'Spam or fake email usernames are not allowed.';
    }

    const DISPOSABLE = new Set([
      'mailinator.com', 'tempmail.com', '10minutemail.com', 'dispostable.com',
      'guerrillamail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com',
      'getairmail.com', 'throwawaymail.com', 'temp-mail.org', 'fakeinbox.com',
      'maildrop.cc', 'test.com', 'asdf.com', 'example.com', 'foo.com',
      'bar.com', 'domain.com', 'sample.com', 'spam.com', 'invalid.com',
      'fake.com', 'dummy.com', 'temp.com', 'qwerty.com', 'junk.com',
      'test.org', 'example.org', 'example.net', 'test.net'
    ]);

    if (DISPOSABLE.has(domain)) {
      return 'Disposable, fake, or spam email domains are blocked. Please use a real active email.';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setLoading(true);

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister ? { name, email, password, role } : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden transition-all">
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-6 text-white text-center relative">
          <div className="inline-flex p-3 bg-white/10 rounded-2xl backdrop-blur-md mb-3 border border-white/20 shadow-inner">
            <ChefHat className="w-8 h-8 text-amber-300" />
          </div>
          <h2 className="text-xl font-bold tracking-tight">Customer Support Agent</h2>
          <p className="text-xs text-indigo-100 mt-1">
            Sign in or register to access customer chat or admin portal
          </p>

          <div className="mt-4 flex bg-white/10 p-1 rounded-xl text-xs font-semibold backdrop-blur-md">
            <button
              onClick={() => { setIsRegister(false); setError(null); }}
              className={`flex-1 py-1.5 rounded-lg transition-all ${
                !isRegister ? 'bg-white text-indigo-900 shadow-xs' : 'text-indigo-100 hover:text-white'
              }`}
            >
              Log In
            </button>
            <button
              onClick={() => { setIsRegister(true); setError(null); }}
              className={`flex-1 py-1.5 rounded-lg transition-all ${
                isRegister ? 'bg-white text-indigo-900 shadow-xs' : 'text-indigo-100 hover:text-white'
              }`}
            >
              Register Account
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select System Role</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      role === 'customer'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" /> Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      role === 'admin'
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin Staff
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>{isRegister ? 'Create Account & Sign In' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {onClose && (
            <div className="text-center pt-1">
              <button
                onClick={onClose}
                className="text-xs text-slate-400 hover:text-slate-600 font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
