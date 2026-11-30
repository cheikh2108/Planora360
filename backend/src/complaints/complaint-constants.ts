/**
 * Référentiel du module de gestion des plaintes (mécanisme de gestion des plaintes, MGP).
 * Les libellés sont repris tels quels par le frontend (src/lib/complaints.ts).
 */

export const COMPLAINT_TYPES = {
  PLAINTE: 'Plainte',
  RECLAMATION: 'Réclamation',
  FEEDBACK: 'Feedback',
  SUGGESTION: 'Suggestion',
} as const;

/** Catégories ; `sensitive` : la plainte est automatiquement marquée sensible (accès restreint). */
export const COMPLAINT_CATEGORIES = {
  CIBLAGE_BENEFICIAIRES: { label: 'Ciblage / sélection des bénéficiaires', sensitive: false },
  QUALITE_SERVICES: { label: 'Qualité des services ou des travaux', sensitive: false },
  RETARDS: { label: 'Retards ou non-réalisation', sensitive: false },
  COMPORTEMENT_PERSONNEL: { label: 'Comportement du personnel', sensitive: false },
  FONCIER_INDEMNISATION: { label: 'Foncier / indemnisation', sensitive: false },
  ENVIRONNEMENT_SECURITE: { label: 'Environnement, santé et sécurité', sensitive: false },
  PAIEMENTS: { label: 'Paiements / per diem', sensitive: false },
  VBG_EAS_HS: { label: 'Violences basées sur le genre, exploitation ou harcèlement sexuels', sensitive: true },
  FRAUDE_CORRUPTION: { label: 'Fraude ou corruption', sensitive: true },
  AUTRE: { label: 'Autre', sensitive: false },
} as const;

export const COMPLAINT_CHANNELS = {
  FORMULAIRE_EN_LIGNE: 'Formulaire en ligne',
  TELEPHONE: 'Téléphone',
  EMAIL: 'E-mail',
  EN_PERSONNE: 'En personne',
  COURRIER: 'Courrier',
  REUNION: 'Réunion communautaire',
  BOITE_A_SUGGESTIONS: 'Boîte à suggestions',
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

/** Statuts « ouverts » (en attente d'une réponse). */
export const OPEN_STATUSES: ComplaintStatus[] = ['RECUE', 'EN_TRAITEMENT'];

/** Transitions autorisées. Résoudre ou rejeter exige une réponse au plaignant. */
export const STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  RECUE: ['EN_TRAITEMENT', 'RESOLUE', 'REJETEE'],
  EN_TRAITEMENT: ['RESOLUE', 'REJETEE'],
  RESOLUE: ['CLOTUREE', 'EN_TRAITEMENT'],
  REJETEE: ['CLOTUREE', 'EN_TRAITEMENT'],
  CLOTUREE: ['EN_TRAITEMENT'],
};
export const STATUSES_REQUIRING_RESPONSE: ComplaintStatus[] = ['RESOLUE', 'REJETEE'];

/** Délai de traitement par défaut (jours) selon la gravité ; une plainte sensible a au plus 7 jours. */
export const DUE_DAYS: Record<ComplaintSeverity, number> = { CRITIQUE: 3, ELEVEE: 7, MOYENNE: 15, FAIBLE: 30 };
export const SENSITIVE_MAX_DUE_DAYS = 7;

/** Voient les plaintes sensibles (en plus de la personne assignée). */
export const SENSITIVE_READERS = ['Administrateur', 'Coordinateur'];
/** Enregistrent une plainte reçue. */
export const COMPLAINT_WRITERS = [
  'Administrateur',
  'Coordinateur',
  'Responsable de projet',
  'Chef de service',
  "Responsable d'activité",
];
/** Traitent, assignent, modifient (la personne assignée peut aussi changer le statut et commenter). */
export const COMPLAINT_MANAGERS = ['Administrateur', 'Coordinateur', 'Responsable de projet'];
/** Activent le formulaire public. */
export const PUBLIC_FORM_MANAGERS = ['Administrateur', 'Coordinateur'];

export function computeDueDate(severity: ComplaintSeverity, sensitive: boolean, from = new Date()): Date {
  const days = sensitive ? Math.min(DUE_DAYS[severity], SENSITIVE_MAX_DUE_DAYS) : DUE_DAYS[severity];
  return new Date(from.getTime() + days * 24 * 3600 * 1000);
}
