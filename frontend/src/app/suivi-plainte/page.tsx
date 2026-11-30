'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search } from 'lucide-react';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { formatDay, publicComplaintsApi, type ComplaintStatus } from '@/lib/complaints';

/** Étapes montrées au plaignant (les statuts internes sont regroupés). */
const STEPS: { label: string; reached: (s: ComplaintStatus) => boolean }[] = [
  { label: 'Reçue', reached: () => true },
  { label: 'En traitement', reached: (s) => s !== 'RECUE' },
  { label: 'Réponse donnée', reached: (s) => ['RESOLUE', 'REJETEE', 'CLOTUREE'].includes(s) },
];

function Tracking() {
  const initial = useSearchParams().get('ref') ?? '';
  const [input, setInput] = useState(initial);
  const [reference, setReference] = useState(initial.trim());

  const track = useQuery({
    queryKey: ['complaint-track', reference],
    queryFn: async () => (await publicComplaintsApi.track(reference)).data,
    enabled: reference.length >= 5,
    retry: false,
  });
  const t = track.data;

  return (
    <div className="min-h-screen bg-[#f4f1ea]">
      <div className="h-1.5 bg-[#2563eb]" />
      <div className="max-w-xl mx-auto px-4 py-6 sm:py-10 space-y-4">
        <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Suivre ma plainte</h1>
          <p className="text-sm text-slate-600 mt-1">Saisissez le numéro de suivi reçu au dépôt (il commence par PL-).</p>
          <form onSubmit={(e) => { e.preventDefault(); setReference(input.trim()); }} className="mt-4 flex gap-2">
            <label htmlFor="ref" className="sr-only">Numéro de suivi</label>
            <input
              id="ref"
              value={input}
              onChange={(e) => setInput(e.target.value.toUpperCase())}
              placeholder="PL-XXXXXXXX"
              autoCapitalize="characters"
              className="flex-1 min-w-0 h-12 px-3 rounded-xl border border-slate-300 font-mono text-lg tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
            <button type="submit" className="h-12 px-4 rounded-xl bg-slate-900 text-white font-semibold flex items-center gap-2" aria-label="Rechercher">
              {track.isFetching ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Search size={18} aria-hidden />}
            </button>
          </form>
          {track.isError && <p className="mt-3 text-sm text-red-700" role="alert">{getErrorMessage(track.error, 'Numéro introuvable.')}</p>}
        </section>

        {t && (
          <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm">
            <p className="text-xs text-slate-500">{t.organizationName} · {t.typeLabel}</p>
            <p className="font-mono text-xl font-bold text-slate-900 mt-1">{t.reference}</p>
            <p className="text-sm text-slate-600 mt-1">Déposée le {formatDay(t.receivedAt)} · mise à jour le {formatDay(t.lastUpdate)}</p>

            <ol className="mt-6 flex items-start" aria-label="Avancement">
              {STEPS.map((step, i) => {
                const reached = step.reached(t.status);
                return (
                  <li key={step.label} className="flex-1 flex flex-col items-center text-center relative">
                    {i > 0 && <span className={cn('absolute top-3 right-1/2 w-full h-0.5', reached ? 'bg-emerald-500' : 'bg-slate-200')} aria-hidden />}
                    <span className={cn('relative z-10 w-6 h-6 rounded-full border-2 flex items-center justify-center', reached ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-slate-300')} aria-hidden>
                      {reached && <span className="w-2 h-2 rounded-full bg-white" />}
                    </span>
                    <span className={cn('mt-2 text-xs', reached ? 'font-semibold text-slate-900' : 'text-slate-500')}>{step.label}</span>
                  </li>
                );
              })}
            </ol>

            {t.response ? (
              <div className={cn('mt-6 rounded-2xl p-4', t.status === 'REJETEE' ? 'bg-rose-50' : 'bg-emerald-50')}>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  {t.status === 'REJETEE' ? 'Décision' : 'Réponse'}{t.respondedAt ? ` du ${formatDay(t.respondedAt)}` : ''}
                </p>
                <p className="text-sm text-slate-900 whitespace-pre-line">{t.response}</p>
              </div>
            ) : (
              <p className="mt-6 text-sm text-slate-600">Statut actuel : <strong>{t.statusLabel}</strong>. La réponse apparaîtra ici dès qu&apos;elle sera donnée.</p>
            )}
          </section>
        )}
        <p className="text-center text-[11px] text-slate-400 pt-6">Mécanisme de gestion des plaintes · PLANORA 360</p>
      </div>
    </div>
  );
}

export default function TrackComplaintPage() {
  return (
    <Suspense>
      <Tracking />
    </Suspense>
  );
}
