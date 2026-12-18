import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User as UserIcon, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  // Redirect automatically once a session exists (covers Google sign-in,
  // which completes via postMessage/localStorage sync rather than this
  // page's own form submit).
  useEffect(() => {
    if (!authLoading && user) {
      navigate('/', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const handleGoogleClick = () => {
    setError('');
    setGoogleLoading(true);
    signInWithGoogle('Njaro Home');
    // Safety timeout: stop the spinner if the popup is closed/blocked
    // without completing sign-in.
    setTimeout(() => setGoogleLoading(false), 20000);
  };

  const authErrorText = (message: string) => {
    const m = (message || '').toLowerCase();
    if (m.includes('invalid login credentials')) return 'Barua pepe au nenosiri si sahihi.';
    if (m.includes('email not confirmed')) return 'Barua pepe yako haijathibitishwa. Bofya link iliyotumwa kwenye barua pepe yako.';
    if (m.includes('already registered') || m.includes('already been registered')) return 'Barua pepe hii imeshasajiliwa. Jaribu kuingia.';
    if (m.includes('rate limit')) return 'Majaribio mengi mno. Subiri dakika chache kisha jaribu tena.';
    return message || 'Hitilafu imetokea, tafadhali jaribu tena';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email || !password) { setError('Tafadhali jaza sehemu zote'); return; }
    if (password.length < 6) { setError('Nenosiri linapaswa kuwa na herufi angalau 6'); return; }
    if (isSignUp && !inviteCode.trim()) { setError('Weka nambari ya mwaliko uliyopewa na kiongozi.'); return; }
    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName || email.split('@')[0],
              invite_code: inviteCode.trim().toUpperCase(),
            },
          },
        });
        if (error) throw error;
        if (data.session) {
          navigate('/');
        } else {
          setNotice('Akaunti imeundwa. Angalia barua pepe yako, bofya link ya kuthibitisha, kisha ingia.');
          setIsSignUp(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/');
      }
    } catch (err: any) {
      setError(authErrorText(err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700">
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-white/5" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[-6rem] left-1/4 h-64 w-64 rounded-full border border-white/10" />
        <div className="relative z-10 flex h-full w-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
              <Logo className="w-7 h-7" />
            </div>
            <div>
              <p className="font-display font-extrabold text-xl leading-tight">Njaro Home</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">Tunakua Pamoja</p>
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-display font-extrabold mb-4 leading-tight">Akiba ya pamoja.<br /><span className="text-blue-200">Maendeleo ya kila mmoja.</span></h1>
            <p className="text-blue-100/80 max-w-md leading-relaxed">
              Nyumbani kidijitali kwa VICOBA, Vikoba, Vikundi vya Vijana na Jamii. Simamia akiba, mikopo,
              mikutano na wanachama — yote katika jukwaa moja salama na la kisasa.
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 relative">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_30%_20%,rgba(20,86,201,0.12),transparent_50%)]" />
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-dim)] hover:text-blue-500 mb-4">
            ← Nyumbani
          </Link>
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <Logo className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl">Njaro Home</h1>
              <p className="text-xs text-[var(--gold)] font-semibold uppercase tracking-wide">Tunakua Pamoja</p>
            </div>
          </div>

          <div className="glass rounded-3xl p-8">
            <h2 className="text-2xl font-display font-bold mb-1">{isSignUp ? 'Fungua akaunti yako' : 'Karibu tena'}</h2>
            <p className="text-sm text-[var(--text-dim)] mb-6">{isSignUp ? 'Jiunge na kikundi chako cha akiba leo' : 'Ingia ili kuendelea na kikundi chako'}</p>

            {error && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>
            )}
            {notice && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-600 text-sm">{notice}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <>
                  <div className="relative">
                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--text-dim)]" />
                    <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Jina Kamili" className="w-full pl-11 pr-4 py-3 rounded-2xl glass-solid outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                  </div>
                  <label className="block text-xs font-semibold text-[var(--text-dim)]">
                    Nambari ya mwaliko
                    <input required value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} placeholder="Weka nambari uliyopewa na kiongozi" className="mt-1 w-full rounded-2xl glass-solid px-4 py-3 text-sm text-[var(--text)] outline-none focus:ring-2 focus:ring-blue-500" />
                  </label>
                </>
              )}
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--text-dim)]" />
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Barua Pepe" className="w-full pl-11 pr-4 py-3 rounded-2xl glass-solid outline-none focus:ring-2 focus:ring-blue-500 text-sm" required />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--text-dim)]" />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Nenosiri" className="w-full pl-11 pr-4 py-3 rounded-2xl glass-solid outline-none focus:ring-2 focus:ring-blue-500 text-sm" required />
              </div>

              <button type="submit" disabled={loading} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-900/30 hover:shadow-blue-900/50 transition-shadow flex items-center justify-center gap-2 disabled:opacity-60">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSignUp ? 'Jisajili' : 'Ingia'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="flex-1 h-px bg-[var(--border)]" />
              <span className="text-xs text-[var(--text-dim)] font-medium">au</span>
              <div className="flex-1 h-px bg-[var(--border)]" />
            </div>

            <button onClick={handleGoogleClick} disabled={googleLoading} className="w-full py-3.5 rounded-2xl glass-solid font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[var(--border)] transition-colors disabled:opacity-60">
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              )}
              {googleLoading ? 'Inasubiri Google...' : 'Ingia na Google'}
            </button>

            <p className="text-center text-sm text-[var(--text-dim)] mt-6">
              {isSignUp ? 'Una akaunti tayari?' : 'Huna akaunti?'}{' '}
              <button onClick={() => setIsSignUp(!isSignUp)} className="text-blue-500 font-semibold hover:underline">
                {isSignUp ? 'Ingia' : 'Jisajili'}
              </button>
            </p>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
