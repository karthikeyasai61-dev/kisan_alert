import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Loader2, Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageSelector } from '../components/LanguageSelector';
import { AuthVideoBackground } from '../components/AuthVideoBackground';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

const AUTH_COPY = {
  en: {
    welcomeTitle: 'Welcome Back',
    welcomeSub: 'Sign in to your Kisan Alert workspace.',
    tabPassword: 'Mobile / ID',
    tabOtp: 'Free OTP',
    identifierLabel: 'Mobile Number or 4-Digit Unique ID',
    identifierPlaceholder: '9876543210 or 1001',
    passwordLabel: 'Password',
    forgotLink: 'Forgot password?',
    signInBtn: 'Sign In',
    mobileLabel: '10-Digit Mobile Number',
    mobilePlaceholder: '9876543210',
    sendOtpBtn: 'Send Free OTP',
    resendOtpBtn: 'Resend OTP',
    otpLabel: 'Enter 6-Digit OTP',
    otpSentHint: 'Free OTP generated for verification:',
    verifyOtpBtn: 'Verify OTP & Sign In',
    orContinue: 'Or continue with',
    googleBtn: 'Continue with Google',
    instantTitle: 'Instant Access (No Login Required):',
    enterFarmer: 'Farmer',
    enterOfficer: 'Officer',
    enterAdmin: 'Admin',
    newHere: 'New to Kisan Alert?',
    createAccountLink: 'Create an account',
    loginFailed: 'Login failed',
    googleFailed: 'Google sign-in failed',
    otpFailed: 'OTP verification failed',
    regTitle: 'Create Your Account',
    regSub: 'Register with your mobile number to get your 4-digit Unique Farmer ID.',
    fullName: 'Full Name',
    fullNamePh: 'Srinivas Rao',
    mobileMandatory: 'Mobile Number (Required)',
    emailOptional: 'Email Address (Optional)',
    emailPh: 'Optional',
    languageLabel: 'Preferred Language',
    roleLabel: 'Account Role',
    roleFarmer: 'Farmer',
    roleOfficer: 'Agriculture Officer',
    createAccountBtn: 'Create Account',
    alreadyHave: 'Already have an account?',
    signInLink: 'Sign in',
    regFailed: 'Registration failed',
    mobileInvalid: 'Please enter a valid 10-digit Indian mobile number.',
    forgotTitle: 'Reset Password',
    forgotSub: 'Enter your mobile number or email to generate a reset token.',
    forgotBtn: 'Send Reset Token',
    forgotNewPass: 'New Password',
    forgotConfirmBtn: 'Update Password',
    forgotDone: 'Password updated successfully. You can sign in now.',
    backToLogin: 'Back to Sign In',
  },
  te: {
    welcomeTitle: 'స్వాగతం',
    welcomeSub: 'మీ కిసాన్ అలర్ట్ ఖాతాలోకి లాగిన్ అవ్వండి.',
    tabPassword: 'మొబైల్ / 4-అంకెల ID',
    tabOtp: 'ఉచిత OTP',
    identifierLabel: 'మొబైల్ నంబర్ లేదా 4-అంకెల ప్రత్యేక ID',
    identifierPlaceholder: '9876543210 లేదా 1001',
    passwordLabel: 'పాస్‌వర్డ్',
    forgotLink: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    signInBtn: 'లాగిన్ అవ్వండి',
    mobileLabel: '10-అంకెల మొబైల్ నంబర్',
    mobilePlaceholder: '9876543210',
    sendOtpBtn: 'ఉచిత OTP పంపండి',
    resendOtpBtn: 'మళ్ళీ OTP పంపండి',
    otpLabel: '6-అంకెల OTP నమోదు చేయండి',
    otpSentHint: 'ధృవీకరణ కోసం ఉచిత OTP:',
    verifyOtpBtn: 'OTP ధృవీకరించి లాగిన్ అవ్వండి',
    orContinue: 'లేదా దీనితో కొనసాగండి',
    googleBtn: 'గూగుల్‌తో లాగిన్ అవ్వండి',
    instantTitle: 'తక్షణ ప్రవేశం (లాగిన్ అవసరం లేదు):',
    enterFarmer: 'రైతు',
    enterOfficer: 'అధికారి',
    enterAdmin: 'అడ్మిన్',
    newHere: 'కిసాన్ అలర్ట్‌లో కొత్తవారా?',
    createAccountLink: 'కొత్త ఖాతా తెరవండి',
    loginFailed: 'లాగిన్ విఫలమైంది',
    googleFailed: 'గూగుల్ లాగిన్ విఫలమైంది',
    otpFailed: 'OTP ధృవీకరణ విఫలమైంది',
    regTitle: 'కొత్త ఖాతా తెరవండి',
    regSub: 'మీ మొబైల్ నంబర్‌తో నమోదు చేసుకుని 4-అంకెల ప్రత్యేక రైతు ID పొందండి.',
    fullName: 'పూర్తి పేరు',
    fullNamePh: 'శ్రీనివాస్ రావు',
    mobileMandatory: 'మొబైల్ నంబర్ (తప్పనిసరి)',
    emailOptional: 'ఇమెయిల్ చిరునామా (ఐచ్ఛికం)',
    emailPh: 'ఐచ్ఛికం',
    languageLabel: 'భాషను ఎంచుకోండి',
    roleLabel: 'ఖాతా రకం',
    roleFarmer: 'రైతు',
    roleOfficer: 'వ్యవసాయ అధికారి',
    createAccountBtn: 'ఖాతా సృష్టించండి',
    alreadyHave: 'ఇప్పటికే ఖాతా ఉందా?',
    signInLink: 'లాగిన్ అవ్వండి',
    regFailed: 'నమోదు విఫలమైంది',
    mobileInvalid: 'దయచేసి సరైన 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి.',
    forgotTitle: 'పాస్‌వర్డ్ రీసెట్',
    forgotSub: 'రీసెట్ టోకెన్ పొందడానికి మీ మొబైల్ నంబర్ లేదా ఇమెయిల్ నమోదు చేయండి.',
    forgotBtn: 'రీసెట్ టోకెన్ పంపండి',
    forgotNewPass: 'కొత్త పాస్‌వర్డ్',
    forgotConfirmBtn: 'పాస్‌వర్డ్ మార్చండి',
    forgotDone: 'పాస్‌వర్డ్ విజయవంతంగా మార్చబడింది. ఇప్పుడు లాగిన్ అవ్వండి.',
    backToLogin: 'లాగిన్‌కు తిరిగి వెళ్ళండి',
  },
  hi: {
    welcomeTitle: 'वापसी पर स्वागत है',
    welcomeSub: 'अपने किसान अलर्ट खाते में साइन इन करें।',
    tabPassword: 'मोबाइल / 4-अंक ID',
    tabOtp: 'मुफ्त OTP',
    identifierLabel: 'मोबाइल नंबर या 4-अंकीय विशिष्ट ID',
    identifierPlaceholder: '9876543210 या 1001',
    passwordLabel: 'पासवर्ड',
    forgotLink: 'पासवर्ड भूल गए?',
    signInBtn: 'साइन इन करें',
    mobileLabel: '10-अंकीय मोबाइल नंबर',
    mobilePlaceholder: '9876543210',
    sendOtpBtn: 'मुफ्त OTP भेजें',
    resendOtpBtn: 'OTP दोबारा भेजें',
    otpLabel: '6-अंकीय OTP दर्ज करें',
    otpSentHint: 'सत्यापन के लिए मुफ्त OTP:',
    verifyOtpBtn: 'OTP सत्यापित कर साइन इन करें',
    orContinue: 'या इसके साथ जारी रखें',
    googleBtn: 'Google से साइन इन करें',
    instantTitle: 'त्वरित प्रवेश (लॉगिन की आवश्यकता नहीं):',
    enterFarmer: 'किसान',
    enterOfficer: 'अधिकारी',
    enterAdmin: 'एडमिन',
    newHere: 'किसान अलर्ट पर नए हैं?',
    createAccountLink: 'नया खाता बनाएं',
    loginFailed: 'लॉगिन विफल रहा',
    googleFailed: 'Google साइन-इन विफल रहा',
    otpFailed: 'OTP सत्यापन विफल रहा',
    regTitle: 'नया खाता बनाएं',
    regSub: 'अपना 4-अंकीय विशिष्ट किसान ID पाने के लिए मोबाइल नंबर से पंजीकरण करें।',
    fullName: 'पूरा नाम',
    fullNamePh: 'श्रीनिवास राव',
    mobileMandatory: 'मोबाइल नंबर (अनिवार्य)',
    emailOptional: 'ईमेल पता (वैकल्पिक)',
    emailPh: 'वैकल्पिक',
    languageLabel: 'पसंदीदा भाषा',
    roleLabel: 'खाता भूमिका',
    roleFarmer: 'किसान',
    roleOfficer: 'कृषि अधिकारी',
    createAccountBtn: 'खाता बनाएं',
    alreadyHave: 'पहले से खाता है?',
    signInLink: 'साइन इन करें',
    regFailed: 'पंजीकरण विफल रहा',
    mobileInvalid: 'कृपया सही 10-अंकीय मोबाइल नंबर दर्ज करें।',
    forgotTitle: 'पासवर्ड रीसेट करें',
    forgotSub: 'रीसेट टोकन पाने के लिए अपना मोबाइल नंबर या ईमेल दर्ज करें।',
    forgotBtn: 'रीसेट टोकन भेजें',
    forgotNewPass: 'नया पासवर्ड',
    forgotConfirmBtn: 'पासवर्ड अपडेट करें',
    forgotDone: 'पासवर्ड सफलतापूर्वक बदल गया है। अब आप साइन इन कर सकते हैं।',
    backToLogin: 'साइन इन पर वापस जाएं',
  },
} as const;

function routeAfterAuth(user: { role: string; onboarding_completed: boolean }, navigate: ReturnType<typeof useNavigate>) {
  if (user.role === 'admin') navigate('/admin/dashboard');
  else if (user.role === 'officer') navigate('/officer/dashboard');
  else if (!user.onboarding_completed) navigate('/farmer/onboarding');
  else navigate('/farmer/dashboard');
}

export function LoginPage() {
  const { login, loginWithGoogle, sendOtp, verifyOtp, enterDemo } = useAuth();
  const { i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const copy = AUTH_COPY[lang];
  const navigate = useNavigate();

  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpMobile, setOtpMobile] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpShown, setDemoOtpShown] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(identifier, password);
      routeAfterAuth(user, navigate);
    } catch (err: any) {
      setError(err.message || copy.loginFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await sendOtp(otpMobile);
      setOtpSent(true);
      setDemoOtpShown(res.demo_otp || '');
    } catch (err: any) {
      setError(err.message || copy.otpFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await verifyOtp({ mobile: otpMobile, otp: otpCode, language: lang });
      routeAfterAuth(user, navigate);
    } catch (err: any) {
      setError(err.message || copy.otpFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginWithGoogle(lang);
      routeAfterAuth(user, navigate);
    } catch (err: any) {
      setError(err.message || copy.googleFailed);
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
      setError(err.message || copy.loginFailed);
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
            <h1 className="text-2xl font-bold text-[#1F2937]">{copy.welcomeTitle}</h1>
            <p className="text-sm text-[#64748B] mt-1">{copy.welcomeSub}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F7F8F3] border border-slate-200">
            <button
              type="button"
              onClick={() => { setMode('password'); setError(''); }}
              className={`min-h-[38px] rounded-lg text-xs font-bold ka-transition ${
                mode === 'password' ? 'bg-[#176B45] text-white' : 'text-[#1F2937]'
              }`}
            >
              {copy.tabPassword}
            </button>
            <button
              type="button"
              onClick={() => { setMode('otp'); setError(''); }}
              className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ka-transition ${
                mode === 'otp' ? 'bg-[#176B45] text-white' : 'text-[#1F2937]'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{copy.tabOtp}</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          {mode === 'password' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-identifier" className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  {copy.identifierLabel}
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={copy.identifierPlaceholder}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:border-[#176B45]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="text-sm font-medium text-[#1F2937]">
                    {copy.passwordLabel}
                  </label>
                  <Link to="/forgot-password" className="text-xs font-medium text-[#176B45] hover:underline">
                    {copy.forgotLink}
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
                <span>{copy.signInBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="otp-mobile" className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  {copy.mobileLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="otp-mobile"
                    type="tel"
                    required
                    value={otpMobile}
                    onChange={(e) => setOtpMobile(e.target.value)}
                    placeholder={copy.mobilePlaceholder}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:border-[#176B45]"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || !otpMobile.trim()}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#E8F5E9] text-[#176B45] text-xs font-bold hover:bg-emerald-100 disabled:opacity-60"
                  >
                    {otpSent ? copy.resendOtpBtn : copy.sendOtpBtn}
                  </button>
                </div>
              </div>

              {demoOtpShown && (
                <div className="rounded-xl bg-[#E8F5E9] border border-[#2E8B57]/30 px-3.5 py-2.5 text-xs text-[#176B45] flex items-center justify-between">
                  <span>{copy.otpSentHint}</span>
                  <span className="font-extrabold text-sm tracking-widest">{demoOtpShown}</span>
                </div>
              )}

              {otpSent && (
                <>
                  <div>
                    <label htmlFor="otp-code" className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      {copy.otpLabel}
                    </label>
                    <input
                      id="otp-code"
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm tracking-widest font-bold focus:border-[#176B45]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[46px] rounded-xl bg-[#176B45] hover:bg-[#135838] text-white font-semibold text-sm flex items-center justify-center gap-2 ka-transition disabled:opacity-60"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    <span>{copy.verifyOtpBtn}</span>
                  </button>
                </>
              )}
            </form>
          )}

          <div className="space-y-2.5">
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 text-xs text-[#64748B]">{copy.orContinue}</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#1F2937] font-semibold text-sm flex items-center justify-center gap-2.5 ka-transition disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
              </svg>
              <span>{copy.googleBtn}</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-[#64748B]">{copy.instantTitle}</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickEnter('farmer')}
                className="min-h-[38px] rounded-lg bg-[#E8F5E9] text-[#176B45] text-xs font-semibold hover:bg-emerald-100"
              >
                {copy.enterFarmer}
              </button>
              <button
                type="button"
                onClick={() => quickEnter('officer')}
                className="min-h-[38px] rounded-lg bg-slate-100 text-[#1F2937] text-xs font-semibold hover:bg-slate-200"
              >
                {copy.enterOfficer}
              </button>
              <button
                type="button"
                onClick={() => quickEnter('admin')}
                className="min-h-[38px] rounded-lg bg-slate-100 text-[#1F2937] text-xs font-semibold hover:bg-slate-200"
              >
                {copy.enterAdmin}
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-[#64748B]">
            {copy.newHere}{' '}
            <Link to="/register" className="font-semibold text-[#176B45] hover:underline">
              {copy.createAccountLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const { i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const copy = AUTH_COPY[lang];
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    password: '',
    language: lang,
    role: 'farmer' as 'farmer' | 'officer',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = form.mobile.replace(/\D/g, '');
    const valid10 = digits.length === 10 || (digits.length === 12 && digits.startsWith('91'));
    if (!valid10) {
      setError(copy.mobileInvalid);
      return;
    }
    setLoading(true);
    try {
      const user = await register({
        ...form,
        language: lang,
      });
      if (user.role === 'officer') navigate('/officer/dashboard');
      else navigate('/farmer/onboarding');
    } catch (err: any) {
      setError(err.message || copy.regFailed);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginWithGoogle(lang);
      routeAfterAuth(user, navigate);
    } catch (err: any) {
      setError(err.message || copy.googleFailed);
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
            <h1 className="text-2xl font-bold text-[#1F2937]">{copy.regTitle}</h1>
            <p className="text-sm text-[#64748B] mt-1">{copy.regSub}</p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#1F2937] mb-1">{copy.fullName}</label>
              <input
                id="reg-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={copy.fullNamePh}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="reg-mobile" className="block text-sm font-medium text-[#1F2937] mb-1">{copy.mobileMandatory}</label>
              <input
                id="reg-mobile"
                type="tel"
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder={copy.mobilePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-[#1F2937] mb-1">{copy.emailOptional}</label>
                <input
                  id="reg-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={copy.emailPh}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reg-role" className="block text-sm font-medium text-[#1F2937] mb-1">{copy.roleLabel}</label>
                <select
                  id="reg-role"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as 'farmer' | 'officer' })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="farmer">{copy.roleFarmer}</option>
                  <option value="officer">{copy.roleOfficer}</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#1F2937] mb-1">{copy.passwordLabel}</label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[#176B45] hover:bg-[#135838] text-white font-semibold text-sm flex items-center justify-center gap-2 ka-transition disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{copy.createAccountBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#1F2937] font-semibold text-sm flex items-center justify-center gap-2.5 ka-transition disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
            </svg>
            <span>{copy.googleBtn}</span>
          </button>

          <p className="text-center text-sm text-[#64748B]">
            {copy.alreadyHave}{' '}
            <Link to="/login" className="font-semibold text-[#176B45] hover:underline">
              {copy.signInLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { i18n } = useTranslation();
  const lang = (['en', 'te', 'hi'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'te' | 'hi';
  const copy = AUTH_COPY[lang];
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const res = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setToken(res.reset_token || '');
      setMsg(res.message);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const confirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: newPassword }),
      });
      setMsg(copy.forgotDone);
    } catch (err: any) {
      setError(err.message);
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
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#176B45]" />
            <h1 className="text-xl font-bold text-[#1F2937]">{copy.forgotTitle}</h1>
          </div>
          <p className="text-sm text-[#64748B]">{copy.forgotSub}</p>

          {error && <div className="p-3 rounded-xl bg-red-50 text-sm text-[#DC2626]">{error}</div>}
          {msg && <div className="p-3 rounded-xl bg-[#E8F5E9] text-sm text-[#176B45]">{msg}</div>}

          {!token ? (
            <form onSubmit={requestReset} className="space-y-4">
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.identifierPlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#176B45] text-white font-semibold text-sm">
                {copy.forgotBtn}
              </button>
            </form>
          ) : (
            <form onSubmit={confirmReset} className="space-y-4">
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={copy.forgotNewPass}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
              />
              <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#176B45] text-white font-semibold text-sm">
                {copy.forgotConfirmBtn}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-[#64748B]">
            <Link to="/login" className="font-semibold text-[#176B45] hover:underline">
              {copy.backToLogin}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
