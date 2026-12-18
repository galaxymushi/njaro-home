export function formatTZS(amount: number | string | null | undefined): string {
  const n = Number(amount || 0);
  return 'TZS ' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function initials(name: string): string {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
}

export function roleLabel(role: string, lang: 'en' | 'sw' = 'sw'): string {
  const en: Record<string, string> = {
    admin: 'Administrator',
    leader: 'Chairperson',
    treasurer: 'Treasurer',
    secretary: 'Secretary',
    member: 'Member',
  };
  const sw: Record<string, string> = {
    admin: 'Msimamizi',
    leader: 'Mwenyekiti',
    treasurer: 'Mweka Hazina',
    secretary: 'Katibu',
    member: 'Mwanachama',
  };
  const map = lang === 'sw' ? sw : en;
  return map[role] || role;
}

export function genderLabel(gender: string | null | undefined): string {
  if (gender === 'male') return 'Mwanaume';
  if (gender === 'female') return 'Mwanamke';
  return '—';
}

export function receiptNo(prefix: string, id: string): string {
  const clean = String(id || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `${prefix}-${clean.slice(-6).padStart(6, '0')}`;
}

export function roleColor(role: string): string {
  const map: Record<string, string> = {
    admin: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    leader: 'bg-blue-600/15 text-blue-300 border-blue-600/30',
    treasurer: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    secretary: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    member: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  };
  return map[role] || map.member;
}
