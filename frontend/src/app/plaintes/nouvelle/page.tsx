'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Lock, Save } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/auth-context';
import { activitiesApi, getErrorMessage, plansApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { InfoTip } from '@/components/ui/info-tip';
import type { GlossaryKey } from '@/lib/glossary';
import {
  COMPLAINT_CATEGORIES, COMPLAINT_CHANNELS, COMPLAINT_SEVERITIES, COMPLAINT_TYPES, SENSITIVE_CATEGORIES,
  complaintsApi, fullName,
  type ComplaintCategory, type ComplaintType,
} from '@/lib/complaints';

const MANAGERS = ['Administrateur', 'Coordinateur', 'Responsable de projet', 'Super administrateur'];
const today = () => new Date().toISOString().slice(0, 10);
type Named = { id: string; title: string };
/** Liste renvoyée telle quelle ou paginée ({ data } / { items }). */
const items = (body: unknown): Named[] => {
  if (Array.isArray(body)) return body as Named[];
  const b = body as { data?: Named[]; items?: Named[] } | null;
  return b?.data ?? b?.items ?? [];
};
const selectClass = 'w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 disabled:bg-slate-50 disabled:text-slate-400';

export default function NewComplaintPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isManager = !!user?.role?.name && MANAGERS.includes(user.role.name);

  const [form, setForm] = useState({
    type: 'PLAINTE' as ComplaintType,
    category: '' as ComplaintCategory | '',
    channel: 'TELEPHONE',
    severity: 'MOYENNE',
    sensitive: false,
    subject: '',
    description: '',
    receivedAt: today(),
    isAnonymous: false,
    complainantName: '',
    complainantPhone: '',
    complainantEmail: '',
    complainantLocality: '',
    actionPlanId: '',
    activityId: '',
    assignedToId: '',
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const [restricted, setRestricted] = useState<string | null>(null);

  const plans = useQuery({ queryKey: ['plans', 'for-complaints'], queryFn: async () => items((await plansApi.list({ limit: 100 })).data) });
  const activities = useQuery({
    queryKey: ['activities', 'for-complaints', form.actionPlanId],
    queryFn: async () => items((await activitiesApi.list({ limit: 100, planId: form.actionPlanId })).data),
    enabled: !!form.actionPlanId,
  });
  const assignees = useQuery({
    queryKey: ['complaints', 'assignees'],
    queryFn: async () => (await complaintsApi.assignees()).data,
    enabled: isManager,
  });

  const autoSensitive = !!form.category && SENSITIVE_CATEGORIES.includes(form.category as ComplaintCategory);

  const create = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        type: form.type,
        category: form.category,
        channel: form.channel,
        severity: form.severity,
        sensitive: autoSensitive || form.sensitive,
        subject: form.subject,
        description: form.description,
        receivedAt: new Date(`${form.receivedAt}T${new Date().toTimeString().slice(0, 8)}`).toISOString(),
        isAnonymous: form.isAnonymous,
        complainantLocality: form.complainantLocality,
      };
      if (!form.isAnonymous) {
        Object.assign(payload, { complainantName: form.complainantName, complainantPhone: form.complainantPhone, complainantEmail: form.complainantEmail });
      }
      if (form.actionPlanId) payload.actionPlanId = form.actionPlanId;
      if (form.activityId) payload.activityId = form.activityId;
      if (form.assignedToId) payload.assignedToId = form.assignedToId;
      return (await complaintsApi.create(payload)).data;
    },
    onSuccess: (data) => {
      if ('restricted' in data) setRestricted(data.reference);
      else router.push(`/plaintes/${data.id}`);
    },
  });

  if (restricted) {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-auto">
        <Header title="Plainte enregistrée" />
        <main className="flex-1 px-4 md:px-6 py-10">
          <div className="max-w-lg bg-white rounded-2xl border border-slate-200 p-8 text-center mx-auto">
            <CheckCircle2 size={36} className="text-emerald-500 mx-auto mb-4" aria-hidden />
            <p className="text-lg font-semibold text-slate-900">Plainte confidentielle enregistrée</p>
            <p className="font-mono text-2xl font-bold text-slate-900 my-3">{restricted}</p>
            <p className="text-sm text-slate-600">Communiquez ce numéro au plaignant pour qu&apos;il suive sa plainte. Le dossier n&apos;est consultable que par l&apos;administrateur, le coordinateur et la personne qui en sera chargée.</p>
            <Link href="/plaintes" className="inline-block mt-6 text-sm font-semibold text-[#2563eb] hover:underline">Retour aux plaintes</Link>
          </div>
        </main>
      </div>
    );
  }

  const canSubmit = !!form.category && form.subject.trim().length > 0 && form.description.trim().length >= 10;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-auto">
      <Header
        title="Enregistrer une plainte"
        subtitle="Plainte, réclamation, feedback ou suggestion reçue par l'équipe"
        actions={<Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => router.back()}>Retour</Button>}
      />

      <main className="flex-1 px-4 md:px-6 py-6">
        <form onSubmit={(e) => { e.preventDefault(); if (canSubmit) create.mutate(); }} className="max-w-3xl space-y-5">
          <Section title="Nature">
            <fieldset>
              <legend className="flex items-center gap-1.5 text-sm font-medium text-slate-900 mb-2">Type * <InfoTip term="complaint.type" /></legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(COMPLAINT_TYPES) as ComplaintType[]).map((t) => (
                  <label key={t} className={cn('flex items-center justify-center h-10 rounded-xl border-2 text-sm font-semibold cursor-pointer transition-colors', form.type === t ? 'border-[#2563eb] bg-blue-50 text-[#1d4ed8]' : 'border-slate-200 text-slate-700 hover:border-slate-300')}>
                    <input type="radio" name="type" value={t} checked={form.type === t} onChange={() => set('type', t)} className="sr-only" />
                    {COMPLAINT_TYPES[t]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Catégorie *" htmlFor="category">
                <select id="category" required value={form.category} onChange={(e) => set('category', e.target.value as ComplaintCategory)} className={selectClass}>
                  <option value="">Choisir…</option>
                  {Object.entries(COMPLAINT_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="Gravité" htmlFor="severity" hint="Fixe le délai de réponse : 3 j (critique), 7 j (élevée), 15 j (moyenne), 30 j (faible).">
                <select id="severity" value={form.severity} onChange={(e) => set('severity', e.target.value)} className={selectClass}>
                  {Object.entries(COMPLAINT_SEVERITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
            </div>

            {autoSensitive ? (
              <p className="flex items-start gap-2 rounded-xl bg-slate-900 text-white text-xs p-3 leading-relaxed">
                <Lock size={14} className="shrink-0 mt-0.5" aria-hidden />
                Catégorie confidentielle : seuls l&apos;administrateur, le coordinateur et la personne assignée verront cette plainte. Délai de réponse : 7 jours maximum.
              </p>
            ) : (
              <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.sensitive} onChange={(e) => set('sensitive', e.target.checked)} className="mt-0.5 rounded border-slate-300" />
                <span>Plainte confidentielle <span className="text-slate-500">(accès réservé à l&apos;administrateur, au coordinateur et à la personne assignée)</span></span>
              </label>
            )}
          </Section>

          <Section title="Contenu">
            <Field label="Objet *" htmlFor="subject">
              <Input id="subject" required maxLength={200} value={form.subject} onChange={(e) => set('subject', e.target.value)} placeholder="Ex : Forage en panne depuis deux semaines" />
            </Field>
            <Field label="Description *" htmlFor="description" hint="Ce qui s'est passé, où, quand, et ce que demande le plaignant (10 caractères minimum).">
              <textarea
                id="description"
                required
                rows={6}
                maxLength={10000}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 resize-y focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              />
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Reçue par" htmlFor="channel" info="complaint.channel">
                <select id="channel" value={form.channel} onChange={(e) => set('channel', e.target.value)} className={selectClass}>
                  {Object.entries(COMPLAINT_CHANNELS).filter(([k]) => k !== 'FORMULAIRE_EN_LIGNE').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="Date de réception" htmlFor="receivedAt">
                <Input id="receivedAt" type="date" max={today()} value={form.receivedAt} onChange={(e) => set('receivedAt', e.target.value)} />
              </Field>
            </div>
          </Section>

          <Section title="Plaignant">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.isAnonymous} onChange={(e) => set('isAnonymous', e.target.checked)} className="rounded border-slate-300" />
              Le plaignant souhaite rester anonyme
            </label>
            {!form.isAnonymous && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field label="Nom" htmlFor="cname"><Input id="cname" maxLength={150} value={form.complainantName} onChange={(e) => set('complainantName', e.target.value)} /></Field>
                <Field label="Téléphone" htmlFor="cphone"><Input id="cphone" type="tel" maxLength={30} value={form.complainantPhone} onChange={(e) => set('complainantPhone', e.target.value)} /></Field>
                <Field label="E-mail" htmlFor="cmail"><Input id="cmail" type="email" maxLength={150} value={form.complainantEmail} onChange={(e) => set('complainantEmail', e.target.value)} /></Field>
              </div>
            )}
            <Field label="Localité" htmlFor="clocality" hint="Commune, village ou quartier : utile même pour une plainte anonyme.">
              <Input id="clocality" maxLength={150} value={form.complainantLocality} onChange={(e) => set('complainantLocality', e.target.value)} />
            </Field>
          </Section>

          <Section title="Rattachement et traitement" info="complaint.attachment">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Plan d'action" htmlFor="plan">
                <select id="plan" value={form.actionPlanId} onChange={(e) => setForm((f) => ({ ...f, actionPlanId: e.target.value, activityId: '' }))} className={selectClass}>
                  <option value="">Aucun</option>
                  {(plans.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </Field>
              <Field label="Activité" htmlFor="activity">
                <select id="activity" value={form.activityId} onChange={(e) => set('activityId', e.target.value)} disabled={!form.actionPlanId} className={selectClass}>
                  <option value="">{form.actionPlanId ? 'Aucune' : "Choisissez d'abord un plan"}</option>
                  {(activities.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                </select>
              </Field>
            </div>
            {isManager && (
              <Field label="Confier à" htmlFor="assignee" hint="La personne est prévenue par e-mail ; la plainte passe « En traitement ».">
                <select id="assignee" value={form.assignedToId} onChange={(e) => set('assignedToId', e.target.value)} className={selectClass}>
                  <option value="">Personne pour l&apos;instant</option>
                  {(assignees.data ?? []).map((u) => <option key={u.id} value={u.id}>{fullName(u)}{u.role?.name ? ` · ${u.role.name}` : ''}</option>)}
                </select>
              </Field>
            )}
          </Section>

          {create.isError && <p className="text-sm text-red-600" role="alert">{getErrorMessage(create.error, "La plainte n'a pas pu être enregistrée.")}</p>}

          <div className="flex gap-3">
            <Button type="submit" isLoading={create.isPending} disabled={!canSubmit}>
              <Save size={14} className="mr-1.5" /> Enregistrer
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>Annuler</Button>
          </div>
        </form>
      </main>
    </div>
  );
}

function Section({ title, info, children }: { title: string; info?: GlossaryKey; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 space-y-4">
      <h2 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-600">{title}{info && <InfoTip term={info} />}</h2>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, hint, info, children }: { label: string; htmlFor: string; hint?: string; info?: GlossaryKey; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label htmlFor={htmlFor} className="text-sm font-medium text-slate-900">{label}</label>
        {info && <InfoTip term={info} />}
      </div>
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
