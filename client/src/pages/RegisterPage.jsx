import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import api from '../api/axios';

// ---------- CHANGE THE UNIVERSITY IMAGE HERE ----------
// Option A: file placed in client/public/  ->  '/your-image.webp'
// Option B: file placed in client/src/assets/ -> import campus from '../assets/your-image.webp';
const CAMPUS_IMAGE = '/saculties.webp';
// -------------------------------------------------------

const ICONS = {
  user: (<><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>),
  mail: (<><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>),
  phone: (<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />),
  uni: (<><line x1="3" x2="21" y1="22" y2="22" /><line x1="6" x2="6" y1="18" y2="11" /><line x1="10" x2="10" y1="18" y2="11" /><line x1="14" x2="14" y1="18" y2="11" /><line x1="18" x2="18" y1="18" y2="11" /><polygon points="12 2 20 7 4 7" /></>),
  dept: (<><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>),
  id: (<><rect width="18" height="14" x="3" y="5" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M15 10h2" /><path d="M15 14h2" /><path d="M7 15c.5-1 1.5-1.5 2-1.5s1.5.5 2 1.5" /></>),
  lock: (<><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>),
  shield: (<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>),
  users: (<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  pig: (<><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z" /><path d="M2 9v1c0 1.1.9 2 2 2h1" /><path d="M16 11h.01" /></>),
  bolt: (<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />),
  chevron: (<path d="m6 9 6 6 6-6" />),
  arrow: (<><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>),
  eye: (<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  eyeOff: (<><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.17 4.19" /><path d="M6.61 6.61A17.4 17.4 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></>),
};

const Icon = ({ name, className = 'w-[18px] h-[18px]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {ICONS[name]}
  </svg>
);

const FEATURES = [
  { icon: 'shield', text: 'Verified Students' },
  { icon: 'users', text: 'Trusted Community' },
  { icon: 'pig', text: 'Save Money' },
  { icon: 'bolt', text: 'Smart AI Matching' },
];

const UNIVERSITIES = ['SGT University', 'Delhi University', 'Amity University', 'Other Campus'];
const DEPARTMENTS = [
  'Faculty of Engineering & Technology',
  'Faculty of Dental Sciences',
  'Faculty of Medicine & Health Sciences',
  'Faculty of Commerce & Management',
  'Faculty of Law',
];

const fieldBase =
  'w-full pl-11 pr-4 py-2.5 xl:py-3 bg-[#fbfcfe] border border-[#e2e8f0] rounded-xl text-[14px] text-[#1e293b] placeholder-[#64748b] focus:outline-none focus:border-[#0a4da2] focus:ring-1 focus:ring-[#0a4da2] transition-colors';

const Field = ({ icon, children }) => (
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#1e293b]">
      <Icon name={icon} />
    </div>
    {children}
  </div>
);

const Select = ({ name, icon, placeholder, options, value, onChange }) => (
  <Field icon={icon}>
    <select
      name={name}
      value={value}
      onChange={onChange}
      required
      className={`${fieldBase} pr-10 appearance-none cursor-pointer ${
        value ? 'text-[#1e293b]' : 'text-[#64748b]'
      }`}
    >
      <option value="" disabled>{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
    <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#1e293b]">
      <Icon name="chevron" className="w-4 h-4" />
    </div>
  </Field>
);

const Input = ({ name, icon, type = 'text', placeholder, required = true, value, onChange, autoComplete, minLength, maxLength, inputMode }) => (
  <Field icon={icon}>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      required={required}
      minLength={minLength}
      maxLength={maxLength}
      inputMode={inputMode}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className={fieldBase}
    />
  </Field>
);

const Auth = () => {
  const [isLogin, setIsLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    fullName: '', email: '', phone: '', university: '', department: '', studentId: '', password: '',
  });

  const navigate = useNavigate();
  // const { login } = useAuth();

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isLogin) {
      if (formData.fullName.trim().length < 2 || formData.fullName.trim().length > 50) {
        setError('Full Name must be between 2 and 50 characters.');
        return;
      }
      if (!/^\d{10}$/.test(formData.phone.trim())) {
        setError('Phone Number must be exactly 10 digits.');
        return;
      }
      if (formData.studentId.trim().length < 4 || formData.studentId.trim().length > 20) {
        setError('Student ID must be between 4 and 20 characters.');
        return;
      }
    }
    if (!formData.email.trim() || formData.email.length > 80) {
      setError('Email must be at most 80 characters.');
      return;
    }
    if (formData.password.length < 6 || formData.password.length > 64) {
      setError('Password must be between 6 and 64 characters.');
      return;
    }
    setLoading(true);
    try {
      // const endpoint = isLogin ? '/auth/login' : '/auth/register';
      // const { data } = await api.post(endpoint, formData);
      // login(data.user, data.token);
      const displayName =
        formData.fullName?.trim() || (formData.email ? formData.email.split('@')[0] : 'Priya');
      localStorage.setItem('unishare_auth', 'true');
      localStorage.setItem('unishare_user_name', displayName);
      localStorage.setItem('unishare_user_email', formData.email);
      localStorage.setItem(
        'unishare_user_profile',
        JSON.stringify({
          fullName: displayName,
          email: formData.email,
          phone: formData.phone,
          university: formData.university || 'SGT University',
          department: formData.department,
          studentId: formData.studentId,
        })
      );
      console.log(isLogin ? 'Logging in:' : 'Creating account:', formData);
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    // Whole page is exactly one screen tall: no page scrolling.
    <div
      className="min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-hidden lg:overflow-hidden bg-[#eef3fc] flex items-center justify-center p-0 md:p-4 lg:p-5"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="w-full h-full max-w-[1280px] lg:max-h-[820px] bg-white lg:rounded-[28px] shadow-2xl overflow-hidden flex">

        {/* LEFT: campus image (hidden on phones/tablets so the form always fits) */}
        <div className="relative hidden lg:flex w-[53%] flex-col justify-between p-10 xl:p-14 text-white overflow-hidden">
          <img src={CAMPUS_IMAGE} alt="University Campus"
            className="absolute inset-0 w-full h-full object-cover object-center" />
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(180deg, rgba(15,23,42,.30) 0%, rgba(15,23,42,.15) 45%, rgba(15,23,42,.60) 100%)' }} />

          <div className="relative z-10">
            <div className="flex items-center gap-3.5 mb-6 xl:mb-8">
              <svg className="w-12 h-12 xl:w-14 xl:h-14 text-white shrink-0" viewBox="0 0 64 64" fill="none">
                <path d="M32 10L4 23L32 36L60 23L32 10Z" fill="currentColor" />
                <path d="M14 29.5V41.5C14 45.5 22.0589 49 32 49C41.9411 49 50 45.5 50 41.5V29.5L32 38L14 29.5Z" fill="currentColor" />
                <path d="M8 25V41" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="8" cy="43" r="2.5" fill="currentColor" />
                <path d="M56 25V39" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M56 38L53.5 43.5L56 46L58.5 43.5L56 38Z" fill="currentColor" />
              </svg>
              <span className="text-3xl xl:text-[34px] font-bold tracking-tight drop-shadow">UniShare</span>
            </div>
            <h1 className="text-3xl xl:text-[40px] font-bold leading-[1.18] tracking-tight mb-3 drop-shadow">
              Join Our Campus<br />Sharing Community
            </h1>
            <p className="text-base xl:text-[17px] text-white/95 max-w-md leading-relaxed drop-shadow">
              Borrow, lend and share essentials<br />with fellow students.
            </p>
          </div>

          <div className="relative z-10">
            <ul className="space-y-3 mb-5">
              {FEATURES.map((f) => (
                <li key={f.text} className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 flex items-center justify-center shrink-0">
                    <Icon name={f.icon} className="w-4 h-4" />
                  </div>
                  <span className="text-[15px] font-medium drop-shadow">{f.text}</span>
                </li>
              ))}
            </ul>
            <div className="inline-block pl-6">
              <p className="text-2xl xl:text-[26px] tracking-wide -rotate-3 drop-shadow" style={{ fontFamily: "'Caveat', cursive" }}>
                Access more. Own less.
              </p>
              <svg className="w-36 h-3 text-[#2563eb] -mt-1 ml-16 -rotate-2" viewBox="0 0 140 12" fill="none">
                <path d="M2 9.5C38 3.5 96 2 138 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>

        {/* RIGHT: form. overflow-y-auto is only a safety net for very short screens */}
        <div className="relative w-full lg:w-[47%] bg-white flex flex-col justify-center px-6 sm:px-12 lg:px-10 xl:px-14 py-4 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 rounded-full bg-[#eef4ff] opacity-80" />
          <div className="pointer-events-none absolute -top-10 -right-10 w-52 h-52 rounded-full bg-[#eef4ff] opacity-80" />
          <div className="pointer-events-none absolute -bottom-16 left-8 w-56 h-56 rounded-full bg-[#eef4ff] opacity-70" />
          <div className="pointer-events-none absolute -bottom-12 -right-12 w-48 h-48 rounded-full bg-[#eef4ff] opacity-70" />

          {/* Admin Dashboard button (top-right corner) */}
          <button
            type="button"
            onClick={() => navigate('/admin/login')}
            className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20 flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#f3f6fb] border border-[#dfe6f1] rounded-full text-[12.5px] font-semibold text-[#0648a0] shadow-sm transition-colors cursor-pointer"
          >
            <Icon name="shield" className="w-4 h-4" />
            <span>Admin Dashboard</span>
          </button>

          <div className="relative z-10 w-full max-w-[440px] mx-auto">
            {/* Small brand shown only where the left panel is hidden */}
            <div className="lg:hidden flex items-center gap-2 mb-3 text-[#0648a0]">
              <svg className="w-8 h-8" viewBox="0 0 64 64" fill="none">
                <path d="M32 10L4 23L32 36L60 23L32 10Z" fill="currentColor" />
                <path d="M14 29.5V41.5C14 45.5 22.0589 49 32 49C41.9411 49 50 45.5 50 41.5V29.5L32 38L14 29.5Z" fill="currentColor" />
              </svg>
              <span className="text-xl font-bold">UniShare</span>
            </div>

            <div className="mb-4 xl:mb-6">
              <h2 className="text-2xl xl:text-[30px] font-bold text-[#0b1530] tracking-tight">
                {isLogin ? 'Welcome Back' : 'Create Your Account'}
              </h2>
              <p className="text-[15px] text-[#475569] mt-1">
                {isLogin ? 'Log in to your UniShare campus account' : 'Get started with UniShare today'}
              </p>
            </div>

            {error && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-2.5 xl:space-y-3">
              {!isLogin && (
                <Input
                  name="fullName"
                  icon="user"
                  placeholder="Full Name *"
                  minLength={2}
                  maxLength={50}
                  value={formData.fullName}
                  onChange={handleChange}
                />
              )}
              <Input
                name="email"
                icon="mail"
                type="email"
                placeholder="Email *"
                maxLength={80}
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
              />

              {!isLogin && (
                <>
                  <Input
                    name="phone"
                    icon="phone"
                    type="tel"
                    inputMode="numeric"
                    minLength={10}
                    maxLength={10}
                    placeholder="Phone Number (10 digits) *"
                    value={formData.phone}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData((prev) => ({ ...prev, phone: digits }));
                    }}
                  />
                  <Select
                    name="university"
                    icon="uni"
                    placeholder="Select University"
                    options={UNIVERSITIES}
                    value={formData.university}
                    onChange={handleChange}
                  />
                  <Select
                    name="department"
                    icon="dept"
                    placeholder="Select Department"
                    options={DEPARTMENTS}
                    value={formData.department}
                    onChange={handleChange}
                  />
                  <Input
                    name="studentId"
                    icon="id"
                    minLength={4}
                    maxLength={20}
                    placeholder="Student ID / Enrollment No. *"
                    value={formData.studentId}
                    onChange={handleChange}
                  />
                </>
              )}

              <Field icon="lock">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  maxLength={64}
                  placeholder="Password (6–64 chars) *"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  className={`${fieldBase} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#1e293b] hover:text-[#0648a0] cursor-pointer"
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} />
                </button>
              </Field>

              <div className="pt-1.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 xl:py-3.5 px-6 bg-[#0648a0] hover:bg-[#053b84] active:scale-[0.99] disabled:opacity-70 text-white font-semibold text-[15px] rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>{loading ? 'Please wait...' : isLogin ? 'Log In' : 'Continue'}</span>
                  {!loading && <Icon name="arrow" className="w-4 h-4" />}
                </button>
              </div>
            </form>

            <p className="text-center text-[13.5px] text-[#1f2937] mt-5">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <button type="button"
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="font-semibold text-[#0648a0] hover:underline cursor-pointer">
                {isLogin ? 'Create Account' : 'Log In'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;