"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PUBLIC_FORM_MANAGERS = exports.COMPLAINT_MANAGERS = exports.COMPLAINT_WRITERS = exports.SENSITIVE_READERS = exports.SENSITIVE_MAX_DUE_DAYS = exports.DUE_DAYS = exports.STATUSES_REQUIRING_RESPONSE = exports.STATUS_TRANSITIONS = exports.OPEN_STATUSES = exports.COMPLAINT_STATUSES = exports.COMPLAINT_SEVERITIES = exports.COMPLAINT_CHANNELS = exports.COMPLAINT_CATEGORIES = exports.COMPLAINT_TYPES = void 0;
exports.computeDueDate = computeDueDate;
exports.COMPLAINT_TYPES = {
    PLAINTE: 'Plainte',
    RECLAMATION: 'Réclamation',
    FEEDBACK: 'Feedback',
    SUGGESTION: 'Suggestion',
};
exports.COMPLAINT_CATEGORIES = {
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
};
exports.COMPLAINT_CHANNELS = {
    FORMULAIRE_EN_LIGNE: 'Formulaire en ligne',
    TELEPHONE: 'Téléphone',
    EMAIL: 'E-mail',
    EN_PERSONNE: 'En personne',
    COURRIER: 'Courrier',
    REUNION: 'Réunion communautaire',
    BOITE_A_SUGGESTIONS: 'Boîte à suggestions',
    AUTRE: 'Autre',
};
exports.COMPLAINT_SEVERITIES = {
    FAIBLE: 'Faible',
    MOYENNE: 'Moyenne',
    ELEVEE: 'Élevée',
    CRITIQUE: 'Critique',
};
exports.COMPLAINT_STATUSES = {
    RECUE: 'Reçue',
    EN_TRAITEMENT: 'En traitement',
    RESOLUE: 'Résolue',
    REJETEE: 'Rejetée',
    CLOTUREE: 'Clôturée',
};
exports.OPEN_STATUSES = ['RECUE', 'EN_TRAITEMENT'];
exports.STATUS_TRANSITIONS = {
    RECUE: ['EN_TRAITEMENT', 'RESOLUE', 'REJETEE'],
    EN_TRAITEMENT: ['RESOLUE', 'REJETEE'],
    RESOLUE: ['CLOTUREE', 'EN_TRAITEMENT'],
    REJETEE: ['CLOTUREE', 'EN_TRAITEMENT'],
    CLOTUREE: ['EN_TRAITEMENT'],
};
exports.STATUSES_REQUIRING_RESPONSE = ['RESOLUE', 'REJETEE'];
exports.DUE_DAYS = { CRITIQUE: 3, ELEVEE: 7, MOYENNE: 15, FAIBLE: 30 };
exports.SENSITIVE_MAX_DUE_DAYS = 7;
exports.SENSITIVE_READERS = ['Administrateur', 'Coordinateur'];
exports.COMPLAINT_WRITERS = [
    'Administrateur',
    'Coordinateur',
    'Responsable de projet',
    'Chef de service',
    "Responsable d'activité",
];
exports.COMPLAINT_MANAGERS = ['Administrateur', 'Coordinateur', 'Responsable de projet'];
exports.PUBLIC_FORM_MANAGERS = ['Administrateur', 'Coordinateur'];
function computeDueDate(severity, sensitive, from = new Date()) {
    const days = sensitive ? Math.min(exports.DUE_DAYS[severity], exports.SENSITIVE_MAX_DUE_DAYS) : exports.DUE_DAYS[severity];
    return new Date(from.getTime() + days * 24 * 3600 * 1000);
}
//# sourceMappingURL=complaint-constants.js.map