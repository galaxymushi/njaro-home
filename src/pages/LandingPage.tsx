import { ArrowRight, CalendarDays, FileText, Globe2, HandCoins, PiggyBank, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { useApp } from '../contexts/AppContext';

const copy = {
  sw: {
    features: 'Vipengele', how: 'Jinsi inavyofanya kazi', login: 'Ingia',
    eyebrow: 'VICOBA · VIKUNDI VYA AKIBA · TANZANIA',
    titleA: 'Akiba ya pamoja.', titleB: 'Maendeleo ya kila mmoja.',
    intro: 'Njaro Home inasaidia kikundi chako kurekodi michango, kufuatilia mikopo na kupanga mikutano—kwa taarifa zinazoeleweka na zinazopatikana sehemu moja.',
    primary: 'Ingia kwenye akaunti', explore: 'Gundua mfumo', note: 'Kwa wanachama na viongozi wa kikundi',
    photoTag: 'Tunakua pamoja', photoCaption: 'Kikundi chako. Malengo yenu. Hatua moja mbele.',
    featureKicker: 'KIKUNDI KIMOJA, MUONEKANO WOTE', featureTitle: 'Kazi za kikundi, kwa mpangilio.',
    featureIntro: 'Punguza kutafuta taarifa kwenye daftari nyingi. Angalia shughuli muhimu za kikundi chako sehemu moja.',
    savings: 'Michango na akiba', savingsText: 'Rekodi michango na fuatilia mwenendo wa akiba ya kikundi.',
    loans: 'Mikopo na marejesho', loansText: 'Angalia maombi, mikopo hai na malipo yaliyorekodiwa.',
    meetings: 'Mikutano ya kikundi', meetingsText: 'Panga mikutano na fuatilia mahudhurio ya wanachama.',
    reports: 'Fedha na ripoti', reportsText: 'Pitia miamala na ripoti ili kufanya maamuzi ya kikundi.',
    howKicker: 'HATUA KWA HATUA', howTitle: 'Uwazi unaanza na taarifa zilizo wazi.',
    step1: 'Rekodi shughuli', step1Text: 'Viongozi huingiza michango, mikopo na mikutano ya kikundi.',
    step2: 'Fuatilia maendeleo', step2Text: 'Wanachama huona taarifa zao; viongozi huona picha pana ya kikundi.',
    step3: 'Panga hatua inayofuata', step3Text: 'Tumia taarifa zilizopo kujadili na kupanga pamoja.',
    rolesTitle: 'Kila mwanachama ana nafasi yake.',
    rolesText: 'Njaro Home imeundwa kwa majukumu tofauti ya kikundi—msimamizi, mwenyekiti, mweka hazina, katibu na mwanachama.',
    ctaTitle: 'Kikundi chako kinakua pamoja.',
    ctaText: 'Ingia kuona taarifa za akiba, mikopo na mikutano ya kikundi chako.',
    ctaButton: 'Ingia Njaro Home', footer: 'Jukwaa la kidijitali la vikundi vya akiba na jamii.',
    langLabel: 'Badili lugha kwenda English', heroAlt: 'Wanachama wa kikundi wakikutana',
    skip: 'Ruka hadi kwenye maudhui',
  },
  en: {
    features: 'Features', how: 'How it works', login: 'Sign in',
    eyebrow: 'VICOBA · SAVINGS GROUPS · TANZANIA',
    titleA: 'Save together.', titleB: 'Grow together.',
    intro: 'Njaro Home helps your group record contributions, track loans and plan meetings—with clear information in one place.',
    primary: 'Sign in to your account', explore: 'Explore the platform', note: 'For group members and leaders',
    photoTag: 'Growing together', photoCaption: 'Your group. Your goals. One step forward.',
    featureKicker: 'ONE GROUP, ONE CLEAR VIEW', featureTitle: 'Group business, in good order.',
    featureIntro: 'Spend less time searching through notebooks. See your group’s essential activity in one place.',
    savings: 'Contributions and savings', savingsText: 'Record contributions and follow the group’s savings over time.',
    loans: 'Loans and repayments', loansText: 'Review requests, active loans and recorded payments.',
    meetings: 'Group meetings', meetingsText: 'Plan meetings and keep track of member attendance.',
    reports: 'Finances and reports', reportsText: 'Review transactions and reports to support group decisions.',
    howKicker: 'A SIMPLE FLOW', howTitle: 'Clear information makes progress easier to see.',
    step1: 'Record activity', step1Text: 'Leaders enter group contributions, loans and meetings.',
    step2: 'Follow progress', step2Text: 'Members see their own information; leaders see the group overview.',
    step3: 'Plan what comes next', step3Text: 'Use the information at hand to discuss and plan together.',
    rolesTitle: 'A place for every group role.',
    rolesText: 'Njaro Home supports different group responsibilities: administrator, chairperson, treasurer, secretary and member.',
    ctaTitle: 'Your group grows together.',
    ctaText: 'Sign in to see your group’s savings, loans and meeting information.',
    ctaButton: 'Sign in to Njaro Home', footer: 'A digital platform for savings groups and communities.',
    langLabel: 'Switch language to Kiswahili', heroAlt: 'Members of a savings group meeting together',
    skip: 'Skip to content',
  },
};

export default function LandingPage() {
  const { lang, setLang } = useApp();
  const text = copy[lang];
  const featureCards = [
    { title: text.savings, detail: text.savingsText, Icon: PiggyBank },
    { title: text.loans, detail: text.loansText, Icon: HandCoins },
    { title: text.meetings, detail: text.meetingsText, Icon: CalendarDays },
    { title: text.reports, detail: text.reportsText, Icon: FileText },
  ];
  const steps = [
    { title: text.step1, detail: text.step1Text },
    { title: text.step2, detail: text.step2Text },
    { title: text.step3, detail: text.step3Text },
  ];

  return (
    <main id="main-content" className="min-h-screen overflow-hidden bg-[#f7fbff] text-[#143a58]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:shadow-lg">{text.skip}</a>
      <header className="relative z-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b6aa6]">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#1769aa] text-white shadow-lg shadow-[#1769aa]/15"><Logo className="h-7 w-7" /></span>
            <span><span className="block font-display text-lg font-bold tracking-tight">Njaro Home</span><span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#1f6fae]">Tunakua Pamoja</span></span>
          </Link>
          <nav aria-label={lang === 'sw' ? 'Urambazaji mkuu' : 'Main navigation'} className="hidden items-center gap-8 text-sm font-semibold text-[#536c7f] md:flex">
            <a className="transition hover:text-[#1769aa]" href="#features">{text.features}</a>
            <a className="transition hover:text-[#1769aa]" href="#how-it-works">{text.how}</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" onClick={() => setLang(lang === 'sw' ? 'en' : 'sw')} aria-label={text.langLabel} className="inline-flex h-10 items-center gap-2 rounded-full border border-[#d8e6f2] bg-white/80 px-3 text-xs font-bold text-[#536c7f] transition hover:border-[#91bfdf] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b6aa6]"><Globe2 className="h-4 w-4" />{lang === 'sw' ? 'SW' : 'EN'}</button>
            <Link to="/login" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1769aa] px-4 text-sm font-bold text-white shadow-md shadow-[#1769aa]/15 transition hover:bg-[#135a93] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b6aa6]">{text.login}<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </header>

      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-8 h-80 w-80 rounded-full bg-[#e2f2fc] blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-8 sm:px-8 sm:pb-24 lg:grid-cols-[1.02fr_.98fr] lg:gap-16 lg:px-12 lg:pb-28 lg:pt-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d4e8f6] bg-white/70 px-4 py-2 text-[10px] font-extrabold tracking-[0.17em] text-[#1f6fae] sm:text-xs"><span className="h-2 w-2 rounded-full bg-[#f0a060]" />{text.eyebrow}</p>
            <h1 className="mt-7 max-w-xl font-display text-[clamp(2.8rem,6.2vw,5.6rem)] font-extrabold leading-[0.98] tracking-[-0.055em] text-[#143a58]">{text.titleA}<br /><span className="text-[#1769aa]">{text.titleB}</span></h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#516a7d] sm:text-lg">{text.intro}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/login" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-[#1769aa] px-6 text-sm font-bold text-white shadow-xl shadow-[#1769aa]/20 transition hover:-translate-y-0.5 hover:bg-[#135a93] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b6aa6]">{text.primary}<ArrowRight className="h-5 w-5" /></Link>
              <a href="#features" className="inline-flex min-h-14 items-center justify-center rounded-2xl border border-[#d2e4f2] bg-white/70 px-6 text-sm font-bold text-[#235d87] transition hover:border-[#91bfdf] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b6aa6]">{text.explore}</a>
            </div>
            <div className="mt-7 flex items-center gap-3 text-sm text-[#61798b]"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#e8f4fb] text-[#1f6fae]"><Users className="h-4 w-4" /></span>{text.note}</div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div aria-hidden="true" className="absolute -left-5 top-12 h-28 w-28 rounded-full border border-[#a8cde8]/70 sm:-left-8 sm:h-40 sm:w-40" />
            <div aria-hidden="true" className="absolute -right-3 bottom-8 h-28 w-28 rounded-full bg-[#e1f2fb] sm:-right-6 sm:h-40 sm:w-40" />
            <figure className="relative z-[1] flex h-[340px] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#1769aa] via-[#135a93] to-[#0e3a5d] p-7 text-white shadow-2xl shadow-[#194f79]/20 sm:h-[440px] sm:rounded-[2.5rem] sm:p-9 lg:h-[520px]">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/15" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/5" />
              <div className="relative z-[1] flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold backdrop-blur-md">{text.photoTag}</span>
                <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur"><Logo className="h-8 w-8" /></span>
              </div>
              <figcaption className="relative z-[1]">
                <p className="font-display text-2xl font-extrabold leading-tight sm:text-3xl lg:text-4xl">Njaro Home</p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-white/75 sm:text-base">{text.photoCaption}</p>
                <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                  {featureCards.slice(0, 3).map(({ title, Icon }) => (
                    <div key={title} className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 backdrop-blur">
                      <Icon className="h-4 w-4 text-[#f7c181]" />
                      <p className="mt-2 text-[11px] font-bold leading-4 sm:text-xs">{title}</p>
                    </div>
                  ))}
                </div>
              </figcaption>
            </figure>
            <div className="absolute -bottom-5 left-4 z-[2] rounded-2xl border border-[#d7e6f2] bg-white px-4 py-3 shadow-xl sm:bottom-7 sm:-left-8 sm:px-5 sm:py-4">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e8f4fb] text-[#1f6fae]"><PiggyBank className="h-5 w-5" /></span><span className="text-xs font-semibold leading-5 text-[#50655a]">{lang === 'sw' ? 'Akiba na mikopo' : 'Savings and loans'}<br /><span className="font-bold text-[#143a58]">{lang === 'sw' ? 'Sehemu moja' : 'In one place'}</span></span></div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-8 border-y border-[#d8e6f2] bg-white/70">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="max-w-2xl"><p className="text-xs font-extrabold tracking-[0.18em] text-[#1f6fae]">{text.featureKicker}</p><h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#143a58] sm:text-5xl">{text.featureTitle}</h2><p className="mt-4 max-w-xl leading-7 text-[#5d7485]">{text.featureIntro}</p></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {featureCards.map(({ title, detail, Icon }, index) => (
              <article key={title} className="group rounded-3xl border border-[#dfeaf3] bg-[#ffffff] p-6 transition hover:-translate-y-1 hover:border-[#bfd0be] hover:bg-white hover:shadow-xl hover:shadow-[#194f79]/[0.07]">
                <span className={['grid h-12 w-12 place-items-center rounded-2xl', index % 2 === 0 ? 'bg-[#e8f0e4] text-[#1f6fae]' : 'bg-[#eaf4fb] text-[#1f6fae]'].join(' ')}><Icon className="h-6 w-6" /></span>
                <h3 className="mt-6 font-display text-lg font-bold text-[#143a58]">{title}</h3><p className="mt-2 text-sm leading-6 text-[#5d7485]">{detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[.85fr_1.15fr] lg:px-12 lg:py-28">
          <div><p className="text-xs font-extrabold tracking-[0.18em] text-[#1f6fae]">{text.howKicker}</p><h2 className="mt-4 max-w-lg font-display text-3xl font-extrabold tracking-tight text-[#143a58] sm:text-5xl">{text.howTitle}</h2></div>
          <div className="grid gap-4 sm:grid-cols-3">{steps.map((step, index) => <article key={step.title} className="rounded-3xl border border-[#e1ebf3] bg-white p-6 shadow-sm"><span className="font-display text-4xl font-extrabold text-[#f0a060]/70">0{index + 1}</span><h3 className="mt-7 font-display text-lg font-bold text-[#143a58]">{step.title}</h3><p className="mt-2 text-sm leading-6 text-[#5d7485]">{step.detail}</p></article>)}</div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 lg:px-12 lg:pb-28">
        <div className="mx-auto grid max-w-7xl gap-6 rounded-[2rem] bg-[#1769aa] p-7 text-white shadow-2xl shadow-[#1769aa]/15 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center lg:rounded-[2.5rem] lg:p-14">
          <div className="max-w-2xl"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10"><Users className="h-5 w-5 text-[#f7c181]" /></div><h2 className="mt-5 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">{text.rolesTitle}</h2><p className="mt-3 max-w-xl leading-7 text-white/75">{text.rolesText}</p></div>
          <Link to="/login" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#f7c181] px-5 text-sm font-extrabold text-[#143a58] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{text.login}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <footer className="border-t border-[#dce9f3] bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
          <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#1769aa] text-white"><Logo className="h-5 w-5" /></span><span className="font-display font-bold text-[#143a58]">Njaro Home</span></div>
          <p className="text-sm text-[#5d7485]">{text.footer}</p><Link to="/login" className="inline-flex items-center gap-2 text-sm font-bold text-[#1f6fae] hover:text-[#143a58]">{text.ctaButton}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </footer>
    </main>
  );
}
