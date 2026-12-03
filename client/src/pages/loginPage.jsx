import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import api from '../api/axios';

// ---------- CHANGE THE UNIVERSITY IMAGE HERE ----------
// Put your image in client/public/ and use '/your-image.jpg'
// (or import it from src/assets and assign it here).
const CAMPUS_IMAGE = '/saculties.webp';
// -------------------------------------------------------

const SIGNUP_ROUTE = '/register'; // change to your sign-up route
const ADMIN_LOGIN_ROUTE = '/admin/login'; // admin login page route

const ICONS = {
  mail: (<><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>),
  lock: (<><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>),
  eye: (<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  eyeOff: (<><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.17 4.19" /><path d="M6.61 6.61A17.4 17.4 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></>),
  shield: (<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>),
  borrow: (<><rect width="18" height="18" x="3" y="3" rx="3" /><path d="M8 12h8" /><path d="m13 8 4 4-4 4" /></>),
  users: (<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  group: (<><circle cx="12" cy="8" r="3" /><circle cx="5.5" cy="10" r="2.2" /><circle cx="18.5" cy="10" r="2.2" /><path d="M6.5 20v-1.5a4.5 4.5 0 0 1 4.5-4.5h2a4.5 4.5 0 0 1 4.5 4.5V20" /><path d="M2 19v-1a3 3 0 0 1 3-3" /><path d="M22 19v-1a3 3 0 0 0-3-3" /></>),
};

const Icon = ({ name, className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {ICONS[name]}
  </svg>
);

const FEATURES = [
  { icon: 'borrow', text: 'Borrow & Rent Easily' },
  { icon: 'users', text: 'Trusted Student Community' },
  { icon: 'group', text: 'Smart AI Matching' },
];

const Logo = ({ className }) => (
  <svg className={className} viewBox="0 0 64 64" fill="none">
    <path d="M32 10L4 23L32 36L60 23L32 10Z" fill="currentColor" />
    <path d="M14 29.5V41.5C14 45.5 22.0589 49 32 49C41.9411 49 50 45.5 50 41.5V29.5L32 38L14 29.5Z" fill="currentColor" />
    <path d="M8 25V41" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="8" cy="43" r="2.5" fill="currentColor" />
    <path d="M56 25V39" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M56 38L53.5 43.5L56 46L58.5 43.5L56 38Z" fill="currentColor" />
  </svg>
);

const fieldBase =
  'w-full pl-12 pr-4 py-3.5 bg-white border border-[#dfe6f1] rounded-xl text-[14px] text-[#1e293b] placeholder-[#64748b] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#0a4da2] focus:ring-1 focus:ring-[#0a4da2] transition-colors';

const Login = () => {
  const [role, setRole] = useState('student'); // 'student' | 'admin'
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  // const { login } = useAuth();

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // const { data } = await api.post('/auth/login', { ...formData, role, remember });
      // login(data.user, data.token);
      const displayName = formData.email ? formData.email.split('@')[0] : 'Priya';
      localStorage.setItem('unishare_user_name', displayName);
      localStorage.setItem('unishare_user_email', formData.email);
      console.log('Logging in:', { ...formData, role, remember });
      navigate(role === 'admin' ? '/admin' : '/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    // Exactly one screen tall: no page scrolling.
    <div
      className="h-[100dvh] w-full overflow-hidden bg-[#eef3fc] flex items-center justify-center p-0 md:p-4 lg:p-6"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="w-full h-full max-w-[1100px] md:max-h-[640px] bg-white md:rounded-3xl border border-[#e6ecf6] shadow-2xl overflow-hidden flex">

        {/* LEFT: campus image */}
        <div className="relative hidden md:flex w-[45%] flex-col justify-between overflow-hidden text-white">
          <img src={CAMPUS_IMAGE} alt="University Campus"
            className="absolute inset-0 w-full h-full object-cover object-center" />
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(180deg, rgba(15,23,42,.10) 0%, rgba(15,23,42,.10) 50%, rgba(15,23,42,.55) 100%)' }} />

          {/* Logo + tagline */}
          <div className="relative z-10 pt-[18%] flex flex-col items-center text-center px-6">
            <div className="flex items-center gap-3">
              <Logo className="w-12 h-12 lg:w-14 lg:h-14 text-white drop-shadow" />
              <span className="text-3xl lg:text-[34px] font-bold tracking-tight drop-shadow">UniShare</span>
            </div>
            <p className="mt-2 text-lg lg:text-xl font-medium tracking-wide drop-shadow">
              Access more. Own less.
            </p>
          </div>

          {/* Feature list */}
          <ul className="relative z-10 space-y-3 px-8 lg:px-10 pb-8 lg:pb-10">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm border border-white/10 flex items-center justify-center shrink-0">
                  <Icon name={f.icon} className="w-[17px] h-[17px]" />
                </div>
                <span className="text-[14px] font-medium drop-shadow">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* RIGHT: form */}
        <div className="relative w-full md:w-[55%] bg-white flex flex-col justify-center px-6 sm:px-12 lg:px-14 py-4 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Decorative faint circles */}
          <div className="pointer-events-none absolute -top-14 -left-14 w-44 h-44 rounded-full bg-[#eaf1ff] opacity-80" />
          <div className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-[#eef4ff]" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-[#eaf1ff] opacity-80" />
          <div className="pointer-events-none absolute -bottom-10 -right-10 w-40 h-40 rounded-full bg-[#eef4ff] opacity-80" />

          {/* Admin Dashboard button (top-right corner) */}
          <button type="button" onClick={() => navigate(ADMIN_LOGIN_ROUTE)}
            className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20 flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#f3f6fb] border border-[#dfe6f1] rounded-full text-[12.5px] font-semibold text-[#0648a0] shadow-sm transition-colors cursor-pointer">
            <Icon name="shield" className="w-4 h-4" />
            <span>Admin Dashboard</span>
          </button>

          <div className="relative z-10 w-full max-w-[420px] mx-auto">
            {/* Small brand for phones (left panel hidden) */}
            <div className="md:hidden flex items-center gap-2 mb-4 text-[#0648a0]">
              <Logo className="w-8 h-8" />
              <span className="text-xl font-bold">UniShare</span>
            </div>

            <h2 className="text-2xl lg:text-[26px] font-bold text-[#0b1530] tracking-tight">
              Welcome Back <span role="img" aria-label="wave">👋</span>
            </h2>
            <p className="text-[13.5px] text-[#475569] mt-1">Log in to your UniShare account</p>

            {/* Student / Admin tabs */}
            <div className="mt-5 grid grid-cols-2 border-b border-[#e2e8f0]">
              {['student', 'admin'].map((r) => (
                <button key={r} type="button" onClick={() => setRole(r)}
                  className={`pb-2.5 text-[14px] font-semibold capitalize -mb-px border-b-2 transition-colors cursor-pointer ${
                    role === r
                      ? 'text-[#0648a0] border-[#0648a0]'
                      : 'text-[#334155] border-transparent hover:text-[#0648a0]'
                  }`}>
                  {r}
                </button>
              ))}
            </div>

            {error && (
              <div className="mt-4 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {/* Email */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#1e293b]">
                  <Icon name="mail" />
                </div>
                <input type="email" name="email" value={formData.email} onChange={handleChange}
                  required placeholder="Email Address" autoComplete="email" className={fieldBase} />
              </div>

              {/* Password */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#1e293b]">
                  <Icon name="lock" />
                </div>
                <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password}
                  onChange={handleChange} required placeholder="Password" autoComplete="current-password"
                  className={`${fieldBase} pr-12`} />
                <button type="button" onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-[#1e293b] hover:text-[#0648a0] cursor-pointer">
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} />
                </button>
              </div>

              {/* Remember me / Forgot Password */}
              <div className="flex items-center justify-between text-[13px] pt-0.5">
                <label className="flex items-center gap-2.5 text-[#1f2937] cursor-pointer select-none">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 rounded-[4px] border-[#cbd5e1] accent-[#1d4ed8] cursor-pointer" />
                  Remember me
                </label>
                <button type="button" onClick={() => navigate('/forgot-password')}
                  className="font-semibold text-[#1d4ed8] hover:underline cursor-pointer">
                  Forgot Password?
                </button>
              </div>

              {/* Login button */}
              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-[#1148a8] hover:bg-[#0d3c8f] active:scale-[0.99] disabled:opacity-70 text-white font-semibold text-[15px] rounded-xl shadow-sm transition-all cursor-pointer">
                {loading ? 'Please wait...' : 'Login'}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center py-4">
              <div className="flex-grow border-t border-[#e2e8f0]" />
              <span className="mx-3 text-[11.5px] text-[#475569]">or continue with</span>
              <div className="flex-grow border-t border-[#e2e8f0]" />
            </div>

            {/* Social buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => console.log('Google OAuth')}
                className="flex items-center justify-center gap-2.5 py-3 bg-[#f3f6fb] hover:bg-[#eaf0f8] border border-[#e6ecf5] rounded-xl text-[13px] font-medium text-[#1e293b] transition-colors cursor-pointer">
                <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                  <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                  <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                <span>Google</span>
              </button>
              <button type="button" onClick={() => console.log('College Email Auth')}
                className="flex items-center justify-center gap-2.5 py-3 bg-[#f3f6fb] hover:bg-[#eaf0f8] border border-[#e6ecf5] rounded-xl text-[13px] font-medium text-[#1e293b] transition-colors cursor-pointer">
                <Icon name="mail" className="w-[17px] h-[17px] shrink-0" />
                <span>College Email</span>
              </button>
            </div>

            <p className="text-center text-[13px] text-[#1f2937] mt-5">
              Don't have an account?{' '}
              <button type="button" onClick={() => navigate(SIGNUP_ROUTE)}
                className="font-semibold text-[#1d4ed8] hover:underline cursor-pointer">
                Sign Up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;