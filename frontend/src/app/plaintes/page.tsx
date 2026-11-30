'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import {
  AlertTriangle, Check, Clock, Copy, Download, ExternalLink, Inbox, Loader2, Lock, MessageSquarePlus, Search, Timer, TrendingUp,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { InfoTip } from '@/components/ui/info-tip';
import type { GlossaryKey } from '@/lib/glossary';
import {
  COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, COMPLAINT_TYPES, STATUS_STYLES, TYPE_STYLES,
  complaintsApi, daysLeft, formatDay, fullName, isOpen,
  type ComplaintCategory, type ComplaintFilters, type ComplaintListItem,
} from '@/lib/complaints';

const WRITERS = ['Administrateur', 'Coordinateur', 'Responsable de projet', 'Chef de service', "Responsable d'activité"];

type QuickView = 'all' | 'open' | 'overdue' | 'mine';
const QUICK_VIEWS: { key: QuickView; label: string }[] = [
  { key: 'open', label: 'À traiter' },
  { key: 'overdue', label: 'En retard' },
  { key: 'mine', label: 'Qui me sont confiées' },
  { key: 'all', label: 'Toutes' },
];

export default function ComplaintsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const canCreate = !!user?.role?.name && (WRITERS.includes(user.role.name) || user.role.name === 'Super administrateur');

  const [view, setView] = useState<QuickView>('open');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Recherche appliquée après une courte pause de saisie
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filters: ComplaintFilters = useMemo(() => ({
    ...(view === 'open' && !status ? { state: 'open' as const } : {}),
    ...(view === 'overdue' ? { overdue: 'true' as const } : {}),
    ...(view === 'mine' ? { mine: 'true' as const } : {}),
    ...(type ? { type } : {}),
    ...(category ? { category } : {}),
    ...(status ? { status } : {}),
    ...(search ? { search } : {}),
    page,
    limit: 20,
  }), [view, type, category, status, search, page]);

  const list = useQuery({
    queryKey: ['complaints', 'list', filters],
    queryFn: async () => (await complaintsApi.list(filters)).data,
    placeholderData: keepPreviousData,
  });
  const stats = useQuery({
    queryKey: ['complaints', 'stats'],
    queryFn: async () => (await complaintsApi.stats()).data,
  });

  const s = stats.data;
  const rows = list.data?.data ?? [];
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / 20));
  const filtered = !!(type || category || status || search);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-auto">
      <Header
        title="Plaintes et feedbacks"
        subtitle="Réclamations, plaintes et suggestions reçues sur vos projets"
        actions={
          canCreate ? (
            <Button icon={<MessageSquarePlus size={16} />} onClick={() => router.push('/plaintes/nouvelle')}>
              <span className="hidden sm:inline">Enregistrer une plainte</span>
              <span className="sm:hidden">Nouvelle</span>
            </Button>
          ) : undefined
        }
      />

      <main className="flex-1 px-4 md:px-6 py-6 space-y-5">
        {/* Indicateurs */}
        <section aria-label="Indicateurs" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Kpi icon={Inbox} info="complaint.toProcess" label="À traiter" value={s?.open} hint={s ? `${s.total} au total` : undefined} />
          <Kpi
            icon={AlertTriangle}
            label="En retard"
            value={s?.overdue}
            tone={s && s.overdue > 0 ? 'alert' : 'neutral'}
            hint="délai de réponse dépassé"
            onClick={() => { setView('overdue'); setPage(1); }}
          />
          <Kpi icon={Timer} info="complaint.avgDelay" label="Délai moyen" value={s?.avgResolutionDays ?? '—'} unit={s?.avgResolutionDays != null ? 'j' : undefined} hint="de la réception à la réponse" />
          <Kpi icon={TrendingUp} info="complaint.onTime" label="Réponses dans les délais" value={s?.resolvedOnTimeRate ?? '—'} unit={s?.resolvedOnTimeRate != null ? '%' : undefined} hint={s ? `${s.receivedThisMonth} reçue${s.receivedThisMonth > 1 ? 's' : ''} ce mois-ci` : undefined} />
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 items-start">
          {/* Liste */}
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden min-w-0">
            <div className="px-4 md:px-5 pt-4 space-y-3 border-b border-slate-100 pb-4">
              <div role="tablist" aria-label="Vue" className="flex flex-wrap gap-1.5">
                {QUICK_VIEWS.map((v) => (
                  <button
                    key={v.key}
                    role="tab"
                    aria-selected={view === v.key}
                    onClick={() => { setView(v.key); setPage(1); }}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors',
                      view === v.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                    )}
                  >
                    {v.label}
                    {v.key === 'overdue' && s && s.overdue > 0 && <span className="ml-1.5 tabular-nums">{s.overdue}</span>}
                  </button>
                ))}
              </div>
              <div className="flex flex-col md:flex-row gap-2">
                <label className="relative flex-1">
                  <span className="sr-only">Rechercher</span>
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="N° de suivi, objet, plaignant, localité…"
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                  />
                </label>
                <FilterSelect label="Type" value={type} onChange={(v) => { setType(v); setPage(1); }} options={COMPLAINT_TYPES} />
                <FilterSelect label="Catégorie" value={category} onChange={(v) => { setCategory(v); setPage(1); }} options={COMPLAINT_CATEGORIES} />
                <FilterSelect label="Statut" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={COMPLAINT_STATUSES} />
              </div>
            </div>

            {list.isLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-[#2563eb]" aria-label="Chargement" /></div>
            ) : list.isError ? (
              <p className="p-6 text-sm text-red-600" role="alert">{getErrorMessage(list.error, 'Impossible de charger les plaintes.')}</p>
            ) : rows.length === 0 ? (
              <EmptyState view={view} filtered={filtered} canCreate={canCreate} />
            ) : (
              <ul className="divide-y divide-slate-100">
                {rows.map((c) => <ComplaintRow key={c.id} c={c} />)}
              </ul>
            )}

            {pages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 text-xs text-slate-600">
                <span className="tabular-nums">{total} résultat{total > 1 ? 's' : ''}</span>
                <div className="flex gap-2">
                  <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Précédent</button>
                  <span className="px-2 py-1.5 tabular-nums">{page} / {pages}</span>
                  <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40">Suivant</button>
                </div>
              </div>
            )}
          </section>

          {/* Colonne latérale */}
          <aside className="space-y-5">
            <CategoryBreakdown byCategory={s?.byCategory} onPick={(c) => { setCategory(c); setView('all'); setPage(1); }} />
            <PublicFormCard />
          </aside>
        </div>
      </main>
    </div>
  );
}

function Kpi({ icon: Icon, label, info, value, unit, hint, tone = 'neutral', onClick }: {
  icon: React.ElementType; label: string; info?: GlossaryKey; value: number | string | undefined; unit?: string; hint?: string; tone?: 'neutral' | 'alert'; onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={cn(
        'text-left rounded-2xl border p-4 flex flex-col gap-1.5 transition-colors',
        tone === 'alert' ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200',
        onClick && 'hover:border-slate-300',
      )}
    >
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
          {label}
          {/* pas de « i » dans une carte cliquable (bouton dans un bouton) */}
          {info && !onClick && <InfoTip term={info} />}
        </span>
        <Icon size={14} className={tone === 'alert' ? 'text-rose-600' : 'text-slate-500'} aria-hidden />
      </span>
      <span className={cn('text-3xl font-bold tabular-nums leading-none', tone === 'alert' ? 'text-rose-700' : 'text-slate-900')}>
        {value ?? <span className="inline-block w-8 h-7 rounded bg-slate-100 animate-pulse align-middle" />}
        {unit && <span className="text-base font-semibold text-slate-500 ml-0.5">{unit}</span>}
      </span>
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </Tag>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Record<string, string> }) {
  return (
    <label className="md:w-44">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn('w-full h-9 px-2.5 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30', value ? 'border-[#2563eb] text-slate-900' : 'border-slate-200 text-slate-600')}
      >
        <option value="">{label} : tous</option>
        {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </label>
  );
}

function StatusChip({ status }: { status: ComplaintListItem['status'] }) {
  const st = STATUS_STYLES[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap', st.chip)}>
      <span className={cn('w-1.5 h-1.5 rounded-full', st.dot)} aria-hidden />
      {COMPLAINT_STATUSES[status]}
    </span>
  );
}

function DueBadge({ c }: { c: ComplaintListItem }) {
  if (!isOpen(c.status)) return <span className="text-xs text-slate-500">Répondue le {formatDay(c.resolvedAt, false)}</span>;
  const d = daysLeft(c.dueDate);
  if (d < 0) return <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700"><AlertTriangle size={12} aria-hidden />{-d} j de retard</span>;
  return <span className={cn('inline-flex items-center gap-1 text-xs', d <= 2 ? 'text-amber-700 font-semibold' : 'text-slate-600')}><Clock size={12} aria-hidden />{d === 0 ? "Échéance aujourd'hui" : `${d} j restant${d > 1 ? 's' : ''}`}</span>;
}

function ComplaintRow({ c }: { c: ComplaintListItem }) {
  return (
    <li>
      <Link href={`/plaintes/${c.id}`} className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 px-4 md:px-5 py-3.5 hover:bg-slate-50 transition-colors">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-[11px] text-slate-500">{c.reference}</span>
            <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide', TYPE_STYLES[c.type])}>{COMPLAINT_TYPES[c.type]}</span>
            {c.sensitive && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold uppercase tracking-wide"><Lock size={10} aria-hidden />Confidentielle</span>}
            {c.severity === 'CRITIQUE' && <span className="text-[10px] font-bold uppercase tracking-wide text-rose-700">Critique</span>}
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate">{c.subject}</p>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {COMPLAINT_CATEGORIES[c.category]}
            {' · '}{c.isAnonymous ? 'Anonyme' : c.complainantName || 'Plaignant non renseigné'}
            {c.activity && <> · {c.activity.title}</>}
          </p>
        </div>
        <div className="flex md:flex-col md:items-end items-center gap-2 md:gap-1 shrink-0 flex-wrap">
          <StatusChip status={c.status} />
          <DueBadge c={c} />
        </div>
        <div className="hidden lg:block w-36 shrink-0 text-xs text-slate-600 truncate">
          {c.assignedTo ? fullName(c.assignedTo) : <span className="text-slate-400">Non assignée</span>}
        </div>
      </Link>
    </li>
  );
}

function EmptyState({ view, filtered, canCreate }: { view: QuickView; filtered: boolean; canCreate: boolean }) {
  const text = filtered
    ? 'Aucune plainte ne correspond à ces filtres.'
    : view === 'open' ? 'Aucune plainte en attente de réponse.'
    : view === 'overdue' ? 'Aucune plainte en retard.'
    : view === 'mine' ? 'Aucune plainte ne vous est confiée.'
    : 'Aucune plainte enregistrée pour le moment.';
  return (
    <div className="px-6 py-14 text-center">
      <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center"><Check className="text-emerald-600" size={22} aria-hidden /></div>
      <p className="text-sm font-medium text-slate-800">{text}</p>
      {canCreate && !filtered && view === 'all' && (
        <p className="text-xs text-slate-500 mt-1">Enregistrez les plaintes reçues sur le terrain, ou activez le formulaire public pour que les bénéficiaires les déposent eux-mêmes.</p>
      )}
    </div>
  );
}

function CategoryBreakdown({ byCategory, onPick }: { byCategory?: Partial<Record<ComplaintCategory, number>>; onPick: (c: string) => void }) {
  const entries = Object.entries(byCategory ?? {}).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)) as [ComplaintCategory, number][];
  const max = entries[0]?.[1] ?? 0;
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4">
      <h2 className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 mb-3">Par catégorie</h2>
      {entries.length === 0 ? (
        <p className="text-xs text-slate-500">Les catégories apparaîtront ici dès les premières plaintes.</p>
      ) : (
        <ul className="space-y-2.5">
          {entries.map(([cat, n]) => (
            <li key={cat}>
              <button onClick={() => onPick(cat)} className="w-full text-left group">
                <span className="flex justify-between gap-2 text-xs mb-1">
                  <span className="text-slate-700 group-hover:text-slate-900 line-clamp-1">{COMPLAINT_CATEGORIES[cat] ?? cat}</span>
                  <span className="font-semibold tabular-nums text-slate-900">{n}</span>
                </span>
                <span className="block h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${max ? (n / max) * 100 : 0}%` }} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PublicFormCard() {
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: ['complaints', 'public-form'],
    queryFn: async () => (await complaintsApi.publicFormSettings()).data,
  });
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => complaintsApi.togglePublicForm(enabled),
    onSuccess: (res) => queryClient.setQueryData(['complaints', 'public-form'], res.data),
  });
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const link = settings.data ? `${origin}/deposer-une-plainte/${settings.data.organizationId}` : '';
  const enabled = !!settings.data?.enabled;

  useEffect(() => {
    if (!enabled || !link) return;
    QRCode.toDataURL(link, { width: 480, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(''));
  }, [enabled, link]);

  if (!settings.data) return null;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">Formulaire public <InfoTip term="complaint.publicForm" /></h2>
          <p className="text-xs text-slate-600 mt-0.5 leading-snug">
            Les bénéficiaires déposent une plainte sans compte et reçoivent un numéro de suivi.
          </p>
        </div>
        {settings.data.canManage && (
          <label className="relative inline-flex items-center shrink-0 cursor-pointer mt-0.5">
            <input
              type="checkbox"
              role="switch"
              aria-label="Activer le formulaire public"
              className="sr-only peer"
              checked={enabled}
              disabled={toggle.isPending}
              onChange={(e) => toggle.mutate(e.target.checked)}
            />
            <span aria-hidden className="block w-9 h-5 bg-slate-200 rounded-full peer-checked:bg-[#2563eb] peer-focus-visible:ring-2 peer-focus-visible:ring-[#2563eb]/40 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
          </label>
        )}
      </div>

      {toggle.isError && <p className="text-xs text-red-600 mt-2" role="alert">{getErrorMessage(toggle.error, 'Modification impossible.')}</p>}

      {enabled ? (
        <div className="mt-4 space-y-3">
          {qr && (
            <div className="flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR code du formulaire de plainte" className="w-36 h-36 rounded-lg border border-slate-200" />
            </div>
          )}
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
            <span className="text-[11px] font-mono text-slate-700 truncate flex-1">{link}</span>
            <button
              onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className="p-1 rounded hover:bg-slate-200 text-slate-600"
              aria-label="Copier le lien"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a href={link} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 h-8 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <ExternalLink size={13} aria-hidden /> Ouvrir
            </a>
            {qr && (
              <a href={qr} download="qr-code-plaintes.png" className="flex items-center justify-center gap-1.5 h-8 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Download size={13} aria-hidden /> QR code
              </a>
            )}
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">Imprimez le QR code sur les affiches et dans les lieux d&apos;activité. Le suivi se fait sur {origin}/suivi-plainte.</p>
        </div>
      ) : (
        <p className="text-xs text-slate-500 mt-3">
          {settings.data.canManage ? 'Désactivé. Activez-le pour obtenir le lien et le QR code à diffuser.' : "Désactivé. L'administrateur ou le coordinateur peut l'activer."}
        </p>
      )}
    </section>
  );
}
