import api from './api';

/** Référentiel du module plaintes (mêmes codes et libellés que backend/src/complaints/complaint-constants.ts). */

export const COMPLAINT_TYPES = {
  PLAINTE: 'Plainte',
  RECLAMATION: 'Réclamation',
  FEEDBACK: 'Feedback',
  SUGGESTION: 'Suggestion',
} as const;

export const COMPLAINT_CATEGORIES = {
  CIBLAGE_BENEFICIAIRES: 'Ciblage / sélection des bénéficiaires',
  QUALITE_SERVICES: 'Qualité des services ou des travaux',
  RETARDS: 'Retards ou non-réalisation',
  COMPORTEMENT_PERSONNEL: 'Comportement du personnel',
  FONCIER_INDEMNISATION: 'Foncier / indemnisation',
  ENVIRONNEMENT_SECURITE: 'Environnement, santé et sécurité',
  PAIEMENTS: 'Paiements / per diem',
  VBG_EAS_HS: 'Violences basées sur le genre, exploitation ou harcèlement sexuels',
  FRAUDE_CORRUPTION: 'Fraude ou corruption',
  AUTRE: 'Autre',
} as const;

/** Catégories automatiquement confidentielles. */
export const SENSITIVE_CATEGORIES: ComplaintCategory[] = ['VBG_EAS_HS', 'FRAUDE_CORRUPTION'];

export const COMPLAINT_CHANNELS = {
  TELEPHONE: 'Téléphone',
  EN_PERSONNE: 'En personne',
  REUNION: 'Réunion communautaire',
  BOITE_A_SUGGESTIONS: 'Boîte à suggestions',
  COURRIER: 'Courrier',
  EMAIL: 'E-mail',
  FORMULAIRE_EN_LIGNE: 'Formulaire en ligne',
  AUTRE: 'Autre',
} as const;

export const COMPLAINT_SEVERITIES = {
  FAIBLE: 'Faible',
  MOYENNE: 'Moyenne',
  ELEVEE: 'Élevée',
  CRITIQUE: 'Critique',
} as const;

export const COMPLAINT_STATUSES = {
  RECUE: 'Reçue',
  EN_TRAITEMENT: 'En traitement',
  RESOLUE: 'Résolue',
  REJETEE: 'Rejetée',
  CLOTUREE: 'Clôturée',
} as const;

export type ComplaintType = keyof typeof COMPLAINT_TYPES;
export type ComplaintCategory = keyof typeof COMPLAINT_CATEGORIES;
export type ComplaintChannel = keyof typeof COMPLAINT_CHANNELS;
export type ComplaintSeverity = keyof typeof COMPLAINT_SEVERITIES;
export type ComplaintStatus = keyof typeof COMPLAINT_STATUSES;

export const STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  RECUE: ['EN_TRAITEMENT', 'RESOLUE', 'REJETEE'],
  EN_TRAITEMENT: ['RESOLUE', 'REJETEE'],
  RESOLUE: ['CLOTUREE', 'EN_TRAITEMENT'],
  REJETEE: ['CLOTUREE', 'EN_TRAITEMENT'],
  CLOTUREE: ['EN_TRAITEMENT'],
};

/** Libellé du bouton pour passer à un statut depuis le statut courant. */
export function transitionLabel(from: ComplaintStatus, to: ComplaintStatus): string {
  if (to === 'EN_TRAITEMENT') return from === 'RECUE' ? 'Prendre en charge' : 'Rouvrir';
  if (to === 'RESOLUE') return 'Résoudre';
  if (to === 'REJETEE') return 'Rejeter';
  return 'Clôturer';
}

/** Pastilles : fond + texte + point, par statut. */
export const STATUS_STYLES: Record<ComplaintStatus, { chip: string; dot: string }> = {
  RECUE: { chip: 'bg-sky-50 text-sky-800 ring-sky-200', dot: 'bg-sky-500' },
  EN_TRAITEMENT: { chip: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  RESOLUE: { chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500' },
  REJETEE: { chip: 'bg-rose-50 text-rose-800 ring-rose-200', dot: 'bg-rose-500' },
  CLOTUREE: { chip: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-400' },
};

export const SEVERITY_STYLES: Record<ComplaintSeverity, string> = {
  FAIBLE: 'text-slate-600',
  MOYENNE: 'text-sky-700',
  ELEVEE: 'text-amber-700',
  CRITIQUE: 'text-rose-700 font-semibold',
};

export const TYPE_STYLES: Record<ComplaintType, string> = {
  PLAINTE: 'bg-rose-50 text-rose-700',
  RECLAMATION: 'bg-orange-50 text-orange-700',
  FEEDBACK: 'bg-violet-50 text-violet-700',
  SUGGESTION: 'bg-teal-50 text-teal-700',
};

export interface UserSummary {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ComplaintListItem {
  id: string;
  reference: string;
  type: ComplaintType;
  category: ComplaintCategory;
  channel: ComplaintChannel;
  severity: ComplaintSeverity;
  sensitive: boolean;
  subject: string;
  status: ComplaintStatus;
  isAnonymous: boolean;
  complainantName: string | null;
  receivedAt: string;
  dueDate: string;
  resolvedAt: string | null;
  assignedTo: UserSummary | null;
  actionPlan: { id: string; title: string } | null;
  activity: { id: string; title: string } | null;
}

export interface ComplaintEvent {
  id: string;
  type: 'CREATED' | 'STATUS_CHANGED' | 'ASSIGNED' | 'COMMENT' | 'UPDATED';
  fromStatus: ComplaintStatus | null;
  toStatus: ComplaintStatus | null;
  message: string | null;
  user: UserSummary | null;
  createdAt: string;
}

export interface ComplaintDetail extends ComplaintListItem {
  description: string;
  complainantPhone: string | null;
  complainantEmail: string | null;
  complainantLocality: string | null;
  resolution: string | null;
  closedAt: string | null;
  createdBy: UserSummary | null;
  events: ComplaintEvent[];
  permissions: { process: boolean; manage: boolean; delete: boolean };
}

export interface ComplaintStats {
  total: number;
  open: number;
  overdue: number;
  receivedThisMonth: number;
  avgResolutionDays: number | null;
  resolvedOnTimeRate: number | null;
  byStatus: Partial<Record<ComplaintStatus, number>>;
  byType: Partial<Record<ComplaintType, number>>;
  byCategory: Partial<Record<ComplaintCategory, number>>;
  byChannel: Partial<Record<ComplaintChannel, number>>;
}

export interface ComplaintFilters {
  status?: string;
  state?: 'open';
  type?: string;
  category?: string;
  overdue?: 'true';
  mine?: 'true';
  search?: string;
  page?: number;
  limit?: number;
}

export const complaintsApi = {
  list: (params: ComplaintFilters) =>
    api.get<{ data: ComplaintListItem[]; total: number; page: number; limit: number }>('/complaints', { params }),
  stats: () => api.get<ComplaintStats>('/complaints/stats'),
  get: (id: string) => api.get<ComplaintDetail>(`/complaints/${id}`),
  create: (data: Record<string, unknown>) =>
    api.post<ComplaintDetail | { id: string; reference: string; restricted: true }>('/complaints', data),
  update: (id: string, data: Record<string, unknown>) => api.patch<ComplaintDetail>(`/complaints/${id}`, data),
  changeStatus: (id: string, data: { status: ComplaintStatus; resolution?: string; message?: string }) =>
    api.post<ComplaintDetail>(`/complaints/${id}/status`, data),
  assign: (id: string, assignedToId: string | null) => api.post<ComplaintDetail>(`/complaints/${id}/assign`, { assignedToId }),
  comment: (id: string, message: string) => api.post<ComplaintDetail>(`/complaints/${id}/comments`, { message }),
  remove: (id: string) => api.delete(`/complaints/${id}`),
  assignees: () => api.get<Array<UserSummary & { role: { name: string } | null }>>('/complaints/assignees'),
  publicFormSettings: () =>
    api.get<{ organizationId: string; enabled: boolean; canManage: boolean }>('/complaints/public-form'),
  togglePublicForm: (enabled: boolean) =>
    api.patch<{ organizationId: string; enabled: boolean; canManage: boolean }>('/complaints/public-form', { enabled }),
};

/** API publique (formulaire et suivi, sans compte). */
export const publicComplaintsApi = {
  form: (organizationId: string) =>
    api.get<{
      organization: { name: string; logoUrl: string | null; brandColor: string | null };
      types: Record<ComplaintType, string>;
      categories: Record<ComplaintCategory, string>;
    }>(`/public/complaints/${encodeURIComponent(organizationId)}`),
  submit: (organizationId: string, data: Record<string, unknown>) =>
    api.post<{ reference: string; organizationName: string }>(`/public/complaints/${encodeURIComponent(organizationId)}`, data),
  track: (reference: string) =>
    api.get<{
      reference: string;
      organizationName: string;
      typeLabel: string;
      status: ComplaintStatus;
      statusLabel: string;
      receivedAt: string;
      lastUpdate: string;
      response: string | null;
      respondedAt: string | null;
    }>(`/public/complaints/suivi/${encodeURIComponent(reference.trim())}`),
};

export function formatDay(value: string | null | undefined, withYear = true) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}

/** Jours restants avant l'échéance (négatif si dépassée). */
export function daysLeft(dueDate: string) {
  return Math.ceil((new Date(dueDate).getTime() - Date.now()) / 86_400_000);
}

export function isOpen(status: ComplaintStatus) {
  return status === 'RECUE' || status === 'EN_TRAITEMENT';
}

export function fullName(u: UserSummary | null | undefined) {
  return u ? `${u.firstName} ${u.lastName}`.trim() : '';
}
