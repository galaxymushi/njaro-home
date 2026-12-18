import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User as UserIcon, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';
import supabase from '../lib/supabase';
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
