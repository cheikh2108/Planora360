export declare const COMPLAINT_TYPES: {
    readonly PLAINTE: "Plainte";
    readonly RECLAMATION: "Réclamation";
    readonly FEEDBACK: "Feedback";
    readonly SUGGESTION: "Suggestion";
};
export declare const COMPLAINT_CATEGORIES: {
    readonly CIBLAGE_BENEFICIAIRES: {
        readonly label: "Ciblage / sélection des bénéficiaires";
        readonly sensitive: false;
    };
    readonly QUALITE_SERVICES: {
        readonly label: "Qualité des services ou des travaux";
        readonly sensitive: false;
    };
    readonly RETARDS: {
        readonly label: "Retards ou non-réalisation";
        readonly sensitive: false;
    };
    readonly COMPORTEMENT_PERSONNEL: {
        readonly label: "Comportement du personnel";
        readonly sensitive: false;
    };
    readonly FONCIER_INDEMNISATION: {
        readonly label: "Foncier / indemnisation";
        readonly sensitive: false;
    };
    readonly ENVIRONNEMENT_SECURITE: {
        readonly label: "Environnement, santé et sécurité";
        readonly sensitive: false;
    };
    readonly PAIEMENTS: {
        readonly label: "Paiements / per diem";
        readonly sensitive: false;
    };
    readonly VBG_EAS_HS: {
        readonly label: "Violences basées sur le genre, exploitation ou harcèlement sexuels";
        readonly sensitive: true;
    };
    readonly FRAUDE_CORRUPTION: {
        readonly label: "Fraude ou corruption";
        readonly sensitive: true;
    };
    readonly AUTRE: {
        readonly label: "Autre";
        readonly sensitive: false;
    };
};
export declare const COMPLAINT_CHANNELS: {
    readonly FORMULAIRE_EN_LIGNE: "Formulaire en ligne";
    readonly TELEPHONE: "Téléphone";
    readonly EMAIL: "E-mail";
    readonly EN_PERSONNE: "En personne";
    readonly COURRIER: "Courrier";
    readonly REUNION: "Réunion communautaire";
    readonly BOITE_A_SUGGESTIONS: "Boîte à suggestions";
    readonly AUTRE: "Autre";
};
export declare const COMPLAINT_SEVERITIES: {
    readonly FAIBLE: "Faible";
    readonly MOYENNE: "Moyenne";
    readonly ELEVEE: "Élevée";
    readonly CRITIQUE: "Critique";
};
export declare const COMPLAINT_STATUSES: {
    readonly RECUE: "Reçue";
    readonly EN_TRAITEMENT: "En traitement";
    readonly RESOLUE: "Résolue";
    readonly REJETEE: "Rejetée";
    readonly CLOTUREE: "Clôturée";
};
export type ComplaintType = keyof typeof COMPLAINT_TYPES;
export type ComplaintCategory = keyof typeof COMPLAINT_CATEGORIES;
export type ComplaintChannel = keyof typeof COMPLAINT_CHANNELS;
export type ComplaintSeverity = keyof typeof COMPLAINT_SEVERITIES;
export type ComplaintStatus = keyof typeof COMPLAINT_STATUSES;
export declare const OPEN_STATUSES: ComplaintStatus[];
export declare const STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]>;
export declare const STATUSES_REQUIRING_RESPONSE: ComplaintStatus[];
export declare const DUE_DAYS: Record<ComplaintSeverity, number>;
export declare const SENSITIVE_MAX_DUE_DAYS = 7;
export declare const SENSITIVE_READERS: string[];
export declare const COMPLAINT_WRITERS: string[];
export declare const COMPLAINT_MANAGERS: string[];
export declare const PUBLIC_FORM_MANAGERS: string[];
export declare function computeDueDate(severity: ComplaintSeverity, sensitive: boolean, from?: Date): Date;
