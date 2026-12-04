import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../components/Navbar';

interface AdminLoginPageProps {
  navigate: (next: AppRoute) => void;
}

export function AdminLoginPage({ navigate }: AdminLoginPageProps) {
  const { isAuthenticated, admin, loginSuccess, logout } = useAuth();
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [mode, setMode] = useState<'login' | 'register' | 'setup'>('login');
  const [showPassword, setShowPassword] = useState(false);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Setup / Register fields (defaulted to baqin for first-run admin)
  const [username, setUsername] = useState('baqin');
  const [fullName, setFullName] = useState('baqin');
  const [email, setEmail] = useState('');
  const [accountPassword, setAccountPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && admin?.role === 'admin') {
      navigate({ page: 'admin', tab: 'dashboard' });
      return;
    }
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data) => {
        const exists = Boolean(data.hasAdmin);
        setHasAdmin(exists);
        if (!exists) {
          setMode('setup');
          setUsername('baqin');
          setFullName('baqin');
        } else {
          setMode('login');
        }
      })
      .catch(() => {
        setHasAdmin(true);
        setMode('login');
      })
      .finally(() => setCheckingStatus(false));
  }, [isAuthenticated, admin, navigate]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login gagal.');
      }
      loginSuccess(data.token, data.admin);
      if (data.admin.role === 'admin') {
        navigate({ page: 'admin', tab: 'dashboard' });
      } else {
        navigate({ page: 'admin', tab: 'places' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          fullName,
          email,
          password: accountPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat akun admin.');
      }
      loginSuccess(data.token, data.admin);
      navigate({ page: 'admin', tab: 'dashboard' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterUser = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          fullName,
          email,
          password: accountPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat akun baru.');
      }
      loginSuccess(data.token, data.admin);
      navigate({ page: 'admin', tab: 'places' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftarkan akun.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Memeriksa status autentikasi akun...
      </div>
    );
  }

  if (isAuthenticated && admin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white border border-slate-200 rounded-xl p-7 shadow-sm space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0F2440]">
            Akun Terhubung: {admin.fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Username: <strong className="text-[#0F2440]">{admin.username}</strong> · Email:{' '}
            {admin.email} · Peran: <strong className="text-orange-700">{admin.role}</strong>
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'admin', tab: 'places' })}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg cursor-pointer"
            >
              Kelola Lokasi & Foto
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="py-2.5 px-4 text-sm font-semibold text-[#0F2440] bg-slate-100 rounded-lg cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={logout}
              className="py-2.5 px-4 text-sm font-semibold text-red-700 bg-red-50 rounded-lg cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-white border border-slate-200 rounded-xl p-7 sm:p-8 shadow-sm">
        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
          {!hasAdmin && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode('setup');
              }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'setup'
                  ? 'bg-white text-[#0F2440] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F2440]'
              }`}
            >
              Admin Pertama
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode('login');
            }}
            className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#0F2440] shadow-sm'
                : 'text-slate-600 hover:text-[#0F2440]'
            }`}
          >
            Masuk Akun
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setUsername('');
              setFullName('');
              setMode('register');
            }}
            className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#0F2440] shadow-sm'
                : 'text-slate-600 hover:text-[#0F2440]'
            }`}
          >
            Buat Akun
          </button>
        </div>

        <div className="w-12 h-12 rounded-xl bg-[#0F2440] text-white flex items-center justify-center mb-5">
          {mode === 'login' ? (
            <Lock className="w-5 h-5 text-orange-400" aria-hidden="true" />
          ) : (
            <UserPlus className="w-5 h-5 text-orange-400" aria-hidden="true" />
          )}
        </div>

        {mode === 'login' && (
          <>
            <h1 className="font-display text-2xl font-bold text-[#0F2440]">
              Masuk Akun
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Masuk menggunakan akun admin untuk mengelola data seblak, atau akun pengguna.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Username atau Email
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="baqin atau email@contoh.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#0F2440] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F2440] hover:bg-[#163358] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Memverifikasi...' : 'Masuk Sekarang'}
              </button>
            </form>
          </>
        )}

        {mode === 'setup' && !hasAdmin && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-orange-700 mb-2">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Konfigurasi Awal Pengelola</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0F2440]">
              Buat Akun Admin (baqin)
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Tetapkan password untuk akun admin utama agar Anda bisa masuk ke Dashboard dan
              mengelola lokasi seblak.
            </p>

            <form onSubmit={handleSetupAdmin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap Pengelola
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="baqin"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="baqin@contoh.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password (minimal 6 karakter)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={accountPassword}
                    onChange={(e) => setAccountPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#0F2440] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : 'Simpan & Masuk Dashboard Admin'}
              </button>
            </form>
          </>
        )}

        {mode === 'register' && (
          <>
            <h1 className="font-display text-2xl font-bold text-[#0F2440]">
              Buat Akun Pengguna
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Daftarkan akun baru untuk pengguna aplikasi Sistem Informasi Seblak Pangkalpinang.
            </p>

            <form onSubmit={handleRegisterUser} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password (minimal 6 karakter)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={accountPassword}
                    onChange={(e) => setAccountPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#0F2440] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Mendaftarkan...' : 'Daftar Akun'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
