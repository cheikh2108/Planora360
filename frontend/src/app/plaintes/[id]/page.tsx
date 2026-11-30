'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle, ArrowLeft, CalendarClock, CheckCircle2, CircleDot, Loader2, Lock, MessageCircle, Pencil, Send, Trash2, UserRound, XCircle,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { InfoTip } from '@/components/ui/info-tip';
import type { GlossaryKey } from '@/lib/glossary';
import {
  COMPLAINT_CATEGORIES, COMPLAINT_CHANNELS, COMPLAINT_SEVERITIES, COMPLAINT_STATUSES, COMPLAINT_TYPES,
  SEVERITY_STYLES, STATUS_STYLES, STATUS_TRANSITIONS, TYPE_STYLES,
  complaintsApi, daysLeft, formatDay, fullName, isOpen, transitionLabel,
  type ComplaintDetail, type ComplaintEvent, type ComplaintStatus,
} from '@/lib/complaints';

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const key = ['complaints', 'detail', id];

  const detail = useQuery({ queryKey: key, queryFn: async () => (await complaintsApi.get(id)).data, retry: false });
  const c = detail.data;
  const refresh = (data: ComplaintDetail) => {
    queryClient.setQueryData(key, data);
    queryClient.invalidateQueries({ queryKey: ['complaints', 'list'] });
    queryClient.invalidateQueries({ queryKey: ['complaints', 'stats'] });
  };

  const [target, setTarget] = useState<ComplaintStatus | null>(null);

  if (detail.isLoading) {
    return <Shell><div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-[#2563eb]" aria-label="Chargement" /></div></Shell>;
  }
  if (detail.isError || !c) {
    return (
      <Shell>
        <div className="max-w-md mx-auto mt-16 bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="font-semibold text-slate-900">Plainte introuvable</p>
          <p className="text-sm text-slate-600 mt-1">Elle a peut-être été supprimée, ou elle est confidentielle et vous n&apos;y avez pas accès.</p>
          <Link href="/plaintes" className="inline-block mt-5 text-sm font-semibold text-[#2563eb] hover:underline">Retour aux plaintes</Link>
        </div>
      </Shell>
    );
  }

  const st = STATUS_STYLES[c.status];
  const left = daysLeft(c.dueDate);
  const transitions = c.status === 'CLOTUREE' && !c.permissions.manage ? [] : STATUS_TRANSITIONS[c.status];

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-auto">
      <Header
        title={c.reference}
        subtitle={COMPLAINT_TYPES[c.type]}
        actions={<Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => router.push('/plaintes')}>Plaintes</Button>}
      />

      <main className="flex-1 px-4 md:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start max-w-6xl">
          <div className="space-y-5 min-w-0">
            <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset', st.chip)}>
                  <span className={cn('w-1.5 h-1.5 rounded-full', st.dot)} aria-hidden />{COMPLAINT_STATUSES[c.status]}
                </span>
                <span className={cn('px-2 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wide', TYPE_STYLES[c.type])}>{COMPLAINT_TYPES[c.type]}</span>
                {c.sensitive && <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wide"><Lock size={11} aria-hidden />Confidentielle</span>}
                {c.sensitive && <InfoTip term="complaint.sensitive" />}
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 leading-snug">{c.subject}</h1>
              <p className="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">{c.description}</p>

              <dl className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 text-sm border-t border-slate-100 pt-4">
                <Meta label="Catégorie" value={COMPLAINT_CATEGORIES[c.category]} wide />
                <Meta label="Gravité" info="complaint.severity" value={<span className={SEVERITY_STYLES[c.severity]}>{COMPLAINT_SEVERITIES[c.severity]}</span>} />
                <Meta label="Reçue par" info="complaint.channel" value={COMPLAINT_CHANNELS[c.channel]} />
                <Meta label="Reçue le" value={formatDay(c.receivedAt)} />
                <Meta label="Échéance" info="complaint.dueDate" value={formatDay(c.dueDate)} />
                {c.actionPlan && <Meta label="Plan d'action" value={<Link className="text-[#2563eb] hover:underline" href={`/plans/${c.actionPlan.id}`}>{c.actionPlan.title}</Link>} wide />}
                {c.activity && <Meta label="Activité" value={<Link className="text-[#2563eb] hover:underline" href={`/activities/${c.activity.id}`}>{c.activity.title}</Link>} wide />}
              </dl>
            </section>

            {c.resolution && (
              <section className={cn('rounded-2xl border p-5', c.status === 'REJETEE' ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200')}>
                <h2 className="text-[10px] font-semibold uppercase tracking-widest text-slate-700 mb-2">
                  {c.status === 'REJETEE' ? 'Motif du rejet communiqué au plaignant' : 'Réponse communiquée au plaignant'}
                </h2>
                <p className="text-sm text-slate-800 whitespace-pre-line">{c.resolution}</p>
                {c.resolvedAt && <p className="text-xs text-slate-600 mt-2">Le {formatDay(c.resolvedAt)}</p>}
              </section>
            )}

            <Timeline complaint={c} onCommented={refresh} />
          </div>

          <aside className="space-y-5">
            {isOpen(c.status) && (
              <div className={cn('rounded-2xl border p-4 flex items-center gap-3', left < 0 ? 'bg-rose-50 border-rose-200' : left <= 2 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200')}>
                {left < 0 ? <AlertTriangle className="text-rose-600 shrink-0" size={20} aria-hidden /> : <CalendarClock className="text-slate-600 shrink-0" size={20} aria-hidden />}
                <div>
                  <p className={cn('text-sm font-semibold', left < 0 ? 'text-rose-800' : 'text-slate-900')}>
                    {left < 0 ? `${-left} jour${-left > 1 ? 's' : ''} de retard` : left === 0 ? "Réponse attendue aujourd'hui" : `${left} jour${left > 1 ? 's' : ''} pour répondre`}
                  </p>
                  <p className="text-xs text-slate-600">Échéance : {formatDay(c.dueDate)}</p>
                </div>
              </div>
            )}

            {c.permissions.process && transitions.length > 0 && (
              <section className="bg-white rounded-2xl border border-slate-200 p-4">
                <h2 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-600 mb-3">Traitement <InfoTip term="complaint.statuses" /></h2>
                <div className="flex flex-col gap-2">
                  {transitions.map((to) => (
                    <button
                      key={to}
                      onClick={() => setTarget(to)}
                      className={cn(
                        'h-10 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors',
                        to === 'RESOLUE' ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : to === 'REJETEE' ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                          : to === 'CLOTUREE' ? 'bg-slate-900 hover:bg-slate-800 text-white'
                          : 'bg-[#2563eb] hover:bg-[#1d4ed8] text-white',
                      )}
                    >
                      {to === 'RESOLUE' ? <CheckCircle2 size={15} aria-hidden /> : to === 'REJETEE' ? <XCircle size={15} aria-hidden /> : <CircleDot size={15} aria-hidden />}
                      {transitionLabel(c.status, to)}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <AssignCard complaint={c} onChanged={refresh} />
            <ComplainantCard complaint={c} />
            {c.permissions.delete && <DeleteCard id={c.id} reference={c.reference} />}
          </aside>
        </div>
      </main>

      {target && <StatusDialog complaint={c} to={target} onClose={() => setTarget(null)} onDone={(d) => { refresh(d); setTarget(null); }} />}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col flex-1 min-h-0 overflow-auto"><Header title="Plainte" />{children}</div>;
}

function Meta({ label, value, wide, info }: { label: string; value: React.ReactNode; wide?: boolean; info?: GlossaryKey }) {
  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{label}{info && <InfoTip term={info} />}</dt>
      <dd className="text-slate-900 mt-0.5">{value}</dd>
    </div>
  );
}

function eventText(e: ComplaintEvent) {
  switch (e.type) {
    case 'CREATED': return 'a enregistré la plainte';
    case 'ASSIGNED': return e.message?.startsWith('Assignée à') ? `l'a confiée à ${e.message.replace('Assignée à ', '')}` : "a retiré l'assignation";
    case 'STATUS_CHANGED': return e.toStatus ? `l'a passée « ${COMPLAINT_STATUSES[e.toStatus]} »` : 'a changé le statut';
    case 'UPDATED': return 'a modifié les informations';
    default: return 'a ajouté une note';
  }
}

function Timeline({ complaint, onCommented }: { complaint: ComplaintDetail; onCommented: (d: ComplaintDetail) => void }) {
  const [note, setNote] = useState('');
  const comment = useMutation({
    mutationFn: () => complaintsApi.comment(complaint.id, note.trim()),
    onSuccess: (res) => { setNote(''); onCommented(res.data); },
  });
  const events = [...complaint.events].reverse();

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6">
      <h2 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-600 mb-4">Historique et notes internes <InfoTip term="complaint.internalNote" /></h2>

      {complaint.permissions.process && (
        <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) comment.mutate(); }} className="mb-6">
          <label htmlFor="note" className="sr-only">Ajouter une note interne</label>
          <textarea
            id="note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note interne (jamais visible du plaignant)…"
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm resize-y focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
          />
          <div className="flex items-center justify-between mt-2">
            {comment.isError ? <p className="text-xs text-red-600" role="alert">{getErrorMessage(comment.error, 'Note non enregistrée.')}</p> : <span />}
            <Button type="submit" size="sm" isLoading={comment.isPending} disabled={!note.trim()} icon={<Send size={13} />}>Ajouter</Button>
          </div>
        </form>
      )}

      <ol className="relative border-l border-slate-200 ml-2 space-y-5">
        {events.map((e) => (
          <li key={e.id} className="pl-5 relative">
            <span className={cn('absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-4 ring-white', e.type === 'COMMENT' ? 'bg-violet-400' : e.toStatus ? STATUS_STYLES[e.toStatus].dot : 'bg-slate-300')} aria-hidden />
            <p className="text-sm text-slate-800">
              <span className="font-semibold">{e.user ? fullName(e.user) : e.type === 'CREATED' ? 'Formulaire public' : 'Système'}</span>{' '}
              {eventText(e)}
              {e.type === 'COMMENT' && <MessageCircle size={12} className="inline ml-1 text-violet-500" aria-hidden />}
            </p>
            <p className="text-xs text-slate-500">{new Date(e.createdAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
            {e.message && e.type !== 'ASSIGNED' && (
              <p className={cn('mt-1.5 text-sm whitespace-pre-line rounded-lg px-3 py-2', e.type === 'COMMENT' ? 'bg-violet-50 text-slate-800' : 'bg-slate-50 text-slate-700')}>{e.message}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function AssignCard({ complaint, onChanged }: { complaint: ComplaintDetail; onChanged: (d: ComplaintDetail) => void }) {
  const [editing, setEditing] = useState(false);
  const assignees = useQuery({
    queryKey: ['complaints', 'assignees'],
    queryFn: async () => (await complaintsApi.assignees()).data,
    enabled: editing,
  });
  const assign = useMutation({
    mutationFn: (userId: string | null) => complaintsApi.assign(complaint.id, userId),
    onSuccess: (res) => { setEditing(false); onChanged(res.data); },
  });

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">Chargé du traitement</h2>
        {complaint.permissions.manage && !editing && (
          <button onClick={() => setEditing(true)} className="text-xs font-semibold text-[#2563eb] hover:underline inline-flex items-center gap-1"><Pencil size={11} aria-hidden />{complaint.assignedTo ? 'Changer' : 'Assigner'}</button>
        )}
      </div>
      {editing ? (
        <div className="space-y-2">
          <label htmlFor="assign" className="sr-only">Confier à</label>
          <select
            id="assign"
            defaultValue={complaint.assignedTo?.id ?? ''}
            disabled={assign.isPending || assignees.isLoading}
            onChange={(e) => assign.mutate(e.target.value || null)}
            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white"
          >
            <option value="">Personne</option>
            {(assignees.data ?? []).map((u) => <option key={u.id} value={u.id}>{fullName(u)}{u.role?.name ? ` · ${u.role.name}` : ''}</option>)}
          </select>
          {assign.isError && <p className="text-xs text-red-600" role="alert">{getErrorMessage(assign.error, 'Assignation impossible.')}</p>}
          <button onClick={() => setEditing(false)} className="text-xs text-slate-500 hover:text-slate-800">Annuler</button>
        </div>
      ) : complaint.assignedTo ? (
        <p className="flex items-center gap-2 text-sm text-slate-900"><UserRound size={15} className="text-slate-500" aria-hidden />{fullName(complaint.assignedTo)}</p>
      ) : (
        <p className="text-sm text-slate-500">Personne pour l&apos;instant</p>
      )}
    </section>
  );
}

function ComplainantCard({ complaint: c }: { complaint: ComplaintDetail }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4">
      <h2 className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 mb-2">Plaignant</h2>
      {c.isAnonymous ? (
        <p className="text-sm text-slate-700">Anonyme{c.complainantLocality ? ` · ${c.complainantLocality}` : ''}</p>
      ) : (
        <div className="text-sm space-y-1">
          <p className="font-semibold text-slate-900">{c.complainantName || 'Nom non renseigné'}</p>
          {c.complainantPhone && <p><a href={`tel:${c.complainantPhone}`} className="text-[#2563eb] hover:underline">{c.complainantPhone}</a></p>}
          {c.complainantEmail && <p><a href={`mailto:${c.complainantEmail}`} className="text-[#2563eb] hover:underline break-all">{c.complainantEmail}</a></p>}
          {c.complainantLocality && <p className="text-slate-600">{c.complainantLocality}</p>}
        </div>
      )}
      <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
        Numéro de suivi à communiquer : <span className="font-mono font-semibold text-slate-800">{c.reference}</span> <InfoTip term="complaint.reference" />
      </p>
    </section>
  );
}

function DeleteCard({ id, reference }: { id: string; reference: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => complaintsApi.remove(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['complaints'] }); router.push('/plaintes'); },
  });
  return (
    <button
      onClick={() => { if (confirm(`Supprimer la plainte ${reference} ? Elle n'apparaîtra plus dans les listes ni dans les statistiques.`)) remove.mutate(); }}
      disabled={remove.isPending}
      className="w-full h-9 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center justify-center gap-1.5"
    >
      <Trash2 size={13} aria-hidden /> Supprimer la plainte
    </button>
  );
}

function StatusDialog({ complaint, to, onClose, onDone }: { complaint: ComplaintDetail; to: ComplaintStatus; onClose: () => void; onDone: (d: ComplaintDetail) => void }) {
  const needsResponse = to === 'RESOLUE' || to === 'REJETEE';
  const [resolution, setResolution] = useState('');
  const [message, setMessage] = useState('');
  const change = useMutation({
    mutationFn: () => complaintsApi.changeStatus(complaint.id, { status: to, ...(needsResponse ? { resolution: resolution.trim() } : {}), ...(message.trim() ? { message: message.trim() } : {}) }),
    onSuccess: (res) => onDone(res.data),
  });
  const valid = !needsResponse || resolution.trim().length >= 5;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="status-title" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); if (valid) change.mutate(); }}
        className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl"
      >
        <h2 id="status-title" className="text-lg font-bold text-slate-900">{transitionLabel(complaint.status, to)} la plainte {complaint.reference}</h2>
        {needsResponse && (
          <div className="space-y-1.5">
            <label htmlFor="resolution" className="text-sm font-medium text-slate-900">
              {to === 'RESOLUE' ? 'Réponse apportée au plaignant *' : 'Motif du rejet communiqué au plaignant *'}
            </label>
            <textarea
              id="resolution"
              autoFocus
              rows={4}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm resize-y focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            />
            <p className="text-xs text-slate-500">Ce texte est visible du plaignant sur la page de suivi.</p>
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="message" className="text-sm font-medium text-slate-900">Note interne <span className="font-normal text-slate-500">(facultative)</span></label>
          <textarea
            id="message"
            autoFocus={!needsResponse}
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm resize-y focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
          />
        </div>
        {change.isError && <p className="text-sm text-red-600" role="alert">{getErrorMessage(change.error, 'Changement impossible.')}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>Annuler</Button>
          <Button type="submit" isLoading={change.isPending} disabled={!valid}>Confirmer</Button>
        </div>
      </form>
    </div>
  );
}
