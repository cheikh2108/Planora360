'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Copy, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { publicComplaintsApi, SENSITIVE_CATEGORIES, type ComplaintCategory, type ComplaintType } from '@/lib/complaints';

const TYPE_HELP: Record<ComplaintType, string> = {
  PLAINTE: 'Un problème, un tort subi',
  RECLAMATION: 'Une demande non satisfaite',
  FEEDBACK: 'Votre avis sur le projet',
  SUGGESTION: 'Une idée pour améliorer',
};

/**
 * Formulaire public de dépôt de plainte (sans compte). Pensé pour le téléphone : une colonne,
 * gros champs, numéro de suivi bien visible à la fin.
 */
export default function PublicComplaintPage() {
  const { organizationId } = useParams<{ organizationId: string }>();
  const form = useQuery({
    queryKey: ['public-complaint-form', organizationId],
    queryFn: async () => (await publicComplaintsApi.form(organizationId)).data,
    retry: false,
  });

  const [values, setValues] = useState({
    type: 'PLAINTE' as ComplaintType,
    category: '' as ComplaintCategory | '',
    subject: '',
    description: '',
    isAnonymous: false,
    complainantName: '',
    complainantPhone: '',
    complainantEmail: '',
    complainantLocality: '',
    website: '', // champ piège
  });
  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => setValues((s) => ({ ...s, [k]: v }));

  const submit = useMutation({
    mutationFn: async () => {
      const { isAnonymous, complainantName, complainantPhone, complainantEmail, ...rest } = values;
      return (await publicComplaintsApi.submit(organizationId, {
        ...rest,
        isAnonymous,
        ...(isAnonymous ? {} : { complainantName, complainantPhone, complainantEmail }),
      })).data;
    },
  });

  const accent = form.data?.organization.brandColor || '#2563eb';

  if (form.isLoading) {
    return <Page><div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-slate-400" aria-label="Chargement" /></div></Page>;
  }
  if (form.isError || !form.data) {
    return (
      <Page>
        <div className="bg-white rounded-3xl p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-slate-900">Formulaire indisponible</p>
          <p className="text-sm text-slate-600 mt-2">Ce lien n&apos;est pas ou plus actif. Rapprochez-vous de l&apos;équipe du projet pour transmettre votre plainte.</p>
        </div>
      </Page>
    );
  }

  const org = form.data.organization;

  if (submit.isSuccess) {
    return <Page org={org} accent={accent}><Confirmation reference={submit.data.reference} accent={accent} /></Page>;
  }

  const sensitive = !!values.category && SENSITIVE_CATEGORIES.includes(values.category as ComplaintCategory);
  const valid = !!values.category && values.subject.trim().length > 0 && values.description.trim().length >= 10;
  const inputClass = 'w-full h-12 px-3 rounded-xl border border-slate-300 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1';

  return (
    <Page org={org} accent={accent}>
      <form onSubmit={(e) => { e.preventDefault(); if (valid) submit.mutate(); }} className="space-y-4">
        <Card>
          <h1 className="text-2xl font-bold text-slate-900 leading-tight">Déposer une plainte ou un avis</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Votre message est transmis à l&apos;équipe de <strong>{org.name}</strong>. Vous recevrez un numéro pour suivre la réponse. Le dépôt est gratuit et peut être anonyme.
          </p>
        </Card>

        <Card>
          <Step n={1} title="De quoi s'agit-il ?" />
          <div className="grid grid-cols-2 gap-2 mt-3" role="radiogroup" aria-label="Type">
            {(Object.entries(form.data.types) as [ComplaintType, string][]).map(([k, label]) => (
              <label
                key={k}
                className={cn('rounded-2xl border-2 p-3 cursor-pointer transition-colors', values.type === k ? 'bg-slate-50' : 'border-slate-200')}
                style={values.type === k ? { borderColor: accent } : undefined}
              >
                <input type="radio" name="type" value={k} checked={values.type === k} onChange={() => set('type', k)} className="sr-only" />
                <span className="block text-sm font-semibold text-slate-900">{label}</span>
                <span className="block text-xs text-slate-500 mt-0.5">{TYPE_HELP[k]}</span>
              </label>
            ))}
          </div>
          <label htmlFor="category" className="block text-sm font-medium text-slate-900 mt-4 mb-1.5">Sujet *</label>
          <select id="category" required value={values.category} onChange={(e) => set('category', e.target.value as ComplaintCategory)} className={inputClass}>
            <option value="">Choisir…</option>
            {(Object.entries(form.data.categories) as [ComplaintCategory, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {sensitive && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-slate-900 text-white text-sm p-3 leading-relaxed">
              <Lock size={16} className="shrink-0 mt-0.5" aria-hidden />
              Ce sujet est traité de façon confidentielle : seules les personnes responsables y ont accès. Vous pouvez rester anonyme.
            </p>
          )}
        </Card>

        <Card>
          <Step n={2} title="Votre message" />
          <label htmlFor="subject" className="block text-sm font-medium text-slate-900 mt-3 mb-1.5">En quelques mots *</label>
          <input id="subject" required maxLength={200} value={values.subject} onChange={(e) => set('subject', e.target.value)} placeholder="Ex : Mon nom ne figure pas sur la liste" className={inputClass} />
          <label htmlFor="description" className="block text-sm font-medium text-slate-900 mt-4 mb-1.5">Expliquez la situation *</label>
          <textarea
            id="description"
            required
            rows={6}
            maxLength={5000}
            value={values.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Ce qui s'est passé, où, quand, et ce que vous demandez."
            className="w-full px-3 py-3 rounded-xl border border-slate-300 text-base text-slate-900 resize-y focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1"
          />
          <label htmlFor="locality" className="block text-sm font-medium text-slate-900 mt-4 mb-1.5">Commune, village ou quartier</label>
          <input id="locality" maxLength={150} value={values.complainantLocality} onChange={(e) => set('complainantLocality', e.target.value)} className={inputClass} />
        </Card>

        <Card>
          <Step n={3} title="Comment vous recontacter ?" />
          <label className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer">
            <input type="checkbox" checked={values.isAnonymous} onChange={(e) => set('isAnonymous', e.target.checked)} className="w-5 h-5 rounded border-slate-300" />
            <span className="text-sm text-slate-800">Je souhaite rester anonyme</span>
          </label>
          {values.isAnonymous ? (
            <p className="text-xs text-slate-500 mt-2">Gardez bien votre numéro de suivi : c&apos;est le seul moyen de connaître la réponse.</p>
          ) : (
            <div className="space-y-3 mt-3">
              <input aria-label="Votre nom" placeholder="Votre nom" maxLength={150} value={values.complainantName} onChange={(e) => set('complainantName', e.target.value)} className={inputClass} />
              <input aria-label="Téléphone" placeholder="Téléphone" type="tel" maxLength={30} value={values.complainantPhone} onChange={(e) => set('complainantPhone', e.target.value)} className={inputClass} />
              <input aria-label="E-mail (facultatif)" placeholder="E-mail (facultatif)" type="email" maxLength={150} value={values.complainantEmail} onChange={(e) => set('complainantEmail', e.target.value)} className={inputClass} />
            </div>
          )}
          {/* Champ piège invisible pour les robots */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="website">Site web</label>
            <input id="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set('website', e.target.value)} />
          </div>
        </Card>

        {submit.isError && <p className="text-sm text-red-700 bg-red-50 rounded-xl p-3" role="alert">{getErrorMessage(submit.error, "L'envoi a échoué. Réessayez dans un instant.")}</p>}

        <button
          type="submit"
          disabled={!valid || submit.isPending}
          className="w-full h-14 rounded-2xl text-white text-base font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-opacity"
          style={{ backgroundColor: accent }}
        >
          {submit.isPending && <Loader2 size={18} className="animate-spin" aria-hidden />}
          Envoyer
        </button>
        <p className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5"><ShieldCheck size={13} aria-hidden />Vos informations ne servent qu&apos;au traitement de votre plainte.</p>
      </form>
    </Page>
  );
}

function Confirmation({ reference, accent }: { reference: string; accent: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Card>
      <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: `${accent}1a` }}>
        <Check size={28} style={{ color: accent }} aria-hidden />
      </div>
      <h1 className="text-2xl font-bold text-slate-900">Merci, votre message est bien reçu</h1>
      <p className="text-sm text-slate-600 mt-2">Notez votre numéro de suivi. Il vous permet de connaître l&apos;avancement et la réponse.</p>
      <div className="mt-5 rounded-2xl border-2 border-dashed border-slate-300 p-4 flex items-center justify-between gap-3">
        <span className="font-mono text-2xl font-bold tracking-wider text-slate-900">{reference}</span>
        <button
          onClick={() => { navigator.clipboard?.writeText(reference); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
          aria-label="Copier le numéro"
        >
          {copied ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
        </button>
      </div>
      <Link href={`/suivi-plainte?ref=${encodeURIComponent(reference)}`} className="mt-5 block w-full h-12 leading-[3rem] text-center rounded-2xl text-white font-bold" style={{ backgroundColor: accent }}>
        Suivre ma plainte
      </Link>
    </Card>
  );
}

function Page({ children, org, accent = '#2563eb' }: { children: React.ReactNode; org?: { name: string; logoUrl: string | null }; accent?: string }) {
  return (
    <div className="min-h-screen bg-[#f4f1ea]">
      <div className="h-1.5" style={{ backgroundColor: accent }} />
      <div className="max-w-xl mx-auto px-4 py-6 sm:py-10">
        {org && (
          <div className="flex items-center gap-3 mb-6">
            {org.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={org.logoUrl} alt="" className="h-10 w-10 rounded-xl object-contain bg-white" />
            ) : (
              <span className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold" style={{ backgroundColor: accent }}>{org.name.charAt(0).toUpperCase()}</span>
            )}
            <span className="font-semibold text-slate-900">{org.name}</span>
          </div>
        )}
        {children}
        <p className="text-center text-[11px] text-slate-400 mt-10">Mécanisme de gestion des plaintes · PLANORA 360</p>
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm">{children}</section>;
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-base font-semibold text-slate-900">
      <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">{n}</span>
      {title}
    </h2>
  );
}
