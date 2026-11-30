/**
 * Explications courtes affichées par les petits « i » (composant InfoTip).
 * Une phrase ou deux, en langage simple : on explique à quoi sert la notion
 * et comment elle se calcule, pas la théorie.
 */

export interface GlossaryEntry {
  title: string;
  text: string;
}

export const GLOSSARY = {
  /* ── Modules (à côté du titre de la page) ─────────────────────────── */
  'module.dashboard': {
    title: 'Tableau de bord',
    text: "La photo de l'organisation en un écran : avancement des activités, budget, validations en attente et points d'alerte.",
  },
  'module.plans': {
    title: "Plans d'action",
    text: "Un plan d'action regroupe tout ce que vous prévoyez de faire sur une période. Il se découpe en axes, et chaque axe contient des activités.",
  },
  'module.activities': {
    title: 'Activités',
    text: "Les actions concrètes à mener (atelier, formation, travaux…). Chacune a un responsable, des dates, une checklist de tâches et un budget.",
  },
  'module.validations': {
    title: 'Validations',
    text: "Les activités terminées qu'on vous demande de vérifier. Chaque activité passe par plusieurs étapes d'approbation avant d'être clôturée.",
  },
  'module.recommendations': {
    title: 'Recommandations',
    text: "Les actions demandées après un audit, une mission de supervision ou une évaluation. On suit qui doit les appliquer et si c'est fait.",
  },
  'module.indicators': {
    title: 'Indicateurs',
    text: "Des chiffres qui montrent si le projet atteint ses objectifs (ex. nombre de femmes formées). On compare ce qui est réalisé à la cible.",
  },
  'module.participants': {
    title: 'Participants',
    text: "La liste des personnes présentes à chaque activité : leur fonction, leur structure et d'où elles viennent.",
  },
  'module.plaintes': {
    title: 'Plaintes et feedbacks',
    text: "Le mécanisme de gestion des plaintes : on enregistre les réclamations, avis et suggestions des bénéficiaires, on les traite et on leur répond dans les délais.",
  },
  'module.capitalisation': {
    title: 'Capitalisation',
    text: "Garder une trace de ce qui a marché (ou pas) pour que d'autres équipes puissent s'en servir : bonnes pratiques, récits de changement, guides.",
  },
  'module.planification': {
    title: 'Planification',
    text: "Le PTA (Plan de Travail Annuel) fixe les objectifs de l'année, les résultats attendus et les indicateurs pour les mesurer.",
  },
  'module.documents': {
    title: 'Documents',
    text: 'Tous les fichiers du projet au même endroit : rapports, listes de présence, photos, pièces justificatives.',
  },
  'module.passation': {
    title: 'Passation de marchés',
    text: "Tout le parcours d'un achat public : on le prévoit (PPM), on choisit un fournisseur (procédure), puis on suit le contrat jusqu'au paiement.",
  },
  'module.budgets': {
    title: 'Suivi budgétaire',
    text: "Combien était prévu, combien est réservé (engagé) et combien est réellement payé (exécuté), pour chaque plan et chaque activité.",
  },
  'module.reports': {
    title: 'Rapports',
    text: 'Générez des rapports PDF ou Excel prêts à envoyer aux partenaires ou à la hiérarchie.',
  },
  'module.territorial': {
    title: 'Zones géographiques',
    text: "Les régions, départements ou communes où le projet intervient. Rattacher les activités à des zones permet de voir ce qui se passe où.",
  },
  'module.messagerie': {
    title: 'Messagerie',
    text: "Échangez avec les membres de votre organisation sans passer par WhatsApp ou l'e-mail.",
  },

  /* ── Budget ───────────────────────────────────────────────────────── */
  'budget.planned': {
    title: 'Budget prévu',
    text: "L'enveloppe totale accordée au départ.",
  },
  'budget.committed': {
    title: 'Engagé',
    text: "L'argent déjà réservé : un bon de commande ou un contrat est signé, mais il n'est pas forcément encore payé.",
  },
  'budget.available': {
    title: 'Disponible',
    text: "Ce qu'on peut encore engager.\nCalcul : prévu − engagé.",
  },
  'budget.executed': {
    title: 'Exécuté',
    text: "L'argent réellement payé (décaissé).",
  },
  'budget.remaining': {
    title: 'Reste à payer',
    text: "Ce qui a été engagé mais pas encore payé.\nCalcul : engagé − exécuté.",
  },
  'budget.rate': {
    title: "Taux d'exécution",
    text: "La part du budget prévu qui a été réellement payée.\nCalcul : exécuté ÷ prévu × 100.",
  },

  /* ── Activités et validation ──────────────────────────────────────── */
  'activity.completion': {
    title: 'Taux de complétion',
    text: "L'avancement moyen des tâches de la checklist. Les tâches obligatoires comptent pour 70 %, les facultatives pour 30 %. Il faut atteindre 100 % pour soumettre l'activité à validation.",
  },
  'activity.physical': {
    title: 'Exécution physique',
    text: "L'avancement réel du travail sur le terrain, mesuré par les checklists des activités (et non par l'argent dépensé).",
  },
  'activity.checklist': {
    title: 'Checklist',
    text: "Les tâches qui composent l'activité. Indiquez l'avancement de chacune ; le taux de complétion se met à jour tout seul. Les tâches obligatoires pèsent plus lourd (70 %) que les facultatives (30 %).",
  },
  'activity.critical': {
    title: 'Activités critiques',
    text: 'Les activités de priorité haute ou critique qui ne sont pas encore clôturées.',
  },
  'activity.axis': {
    title: 'Axe',
    text: "Un grand thème du plan (ex. « Renforcement des capacités »). Il sert à ranger les activités qui vont ensemble.",
  },
  'activity.zones': {
    title: "Zones d'intervention",
    text: 'Les localités où se déroule le travail. Elles alimentent la vue par zone géographique.',
  },
  'activity.expectedResults': {
    title: 'Résultats attendus',
    text: "Ce qui doit avoir changé une fois le travail fini (ex. « 200 agents formés »), pas la liste des tâches.",
  },
  'validation.circuit': {
    title: 'Circuit de validation',
    text: "Les étapes qu'une activité terminée franchit avant d'être clôturée :\n1. Soumission\n2. Vérification hiérarchique (le supérieur)\n3. Validation technique\n4. Validation administrative (finances)\n5. Clôture\nUn rejet la renvoie au responsable pour correction.",
  },
  'validation.urgent': {
    title: 'Urgentes',
    text: "Les validations en attente dont l'activité a déjà dépassé sa date d'échéance.",
  },
  'validation.submission': {
    title: 'Soumission',
    text: "L'activité vient d'être envoyée par son responsable ; elle attend une première vérification.",
  },
  'validation.hierarchical': {
    title: 'Vérification hiérarchique',
    text: 'Le supérieur du responsable confirme que le travail est bien fait, avant les validations technique et administrative.',
  },

  /* ── Indicateurs et planification ─────────────────────────────────── */
  'indicator.baseline': {
    title: 'Valeur de base',
    text: "La situation au départ, avant le projet (ex. 120 femmes formées l'an dernier). Elle sert de point de comparaison.",
  },
  'indicator.target': {
    title: 'Cible',
    text: "La valeur que le projet s'engage à atteindre (ex. 500 femmes formées).",
  },
  'indicator.achieved': {
    title: 'Réalisé',
    text: 'La valeur atteinte à ce jour. Mettez-la à jour au fil des activités.',
  },
  'indicator.progress': {
    title: 'Progression',
    text: "Calcul : réalisé ÷ cible × 100.\nAtteint : 80 % ou plus · En risque : 50 à 79 % · En retard : moins de 50 %.",
  },
  'indicator.unit': {
    title: 'Unité de mesure',
    text: "Ce qu'on compte : personnes, %, km, ménages, FCFA…",
  },
  'plan.objective': {
    title: 'Objectif',
    text: "Le changement visé, en une phrase (ex. « Réduire la mortalité maternelle de 30 % »).",
  },
  'plan.results': {
    title: 'Résultats attendus',
    text: "Ce qui, concrètement, montrera que l'objectif avance (ex. « 80 % des femmes accouchent en structure de santé »).",
  },
  'plan.indicators': {
    title: 'Indicateurs de mesure',
    text: 'Les chiffres suivis pour savoir si les résultats sont atteints, avec une valeur de départ et une cible.',
  },
  'plan.resultsMatrix': {
    title: 'Matrice de résultats',
    text: "Le tableau qui relie chaque objectif à ses résultats attendus et aux indicateurs qui les mesurent. Les bailleurs la demandent souvent.",
  },
  'plan.strategicObjectives': {
    title: 'Objectifs stratégiques',
    text: 'Les grands buts du plan sur toute sa durée, en quelques lignes.',
  },

  /* ── Plaintes ─────────────────────────────────────────────────────── */
  'complaint.type': {
    title: 'Type',
    text: "Plainte : un tort subi (ex. exclu de la liste des bénéficiaires).\nRéclamation : une demande liée à un droit (ex. per diem non reçu).\nFeedback : un avis sur le projet.\nSuggestion : une idée d'amélioration.",
  },
  'complaint.severity': {
    title: 'Gravité',
    text: "Elle fixe le délai de réponse :\nCritique : 3 jours\nÉlevée : 7 jours\nMoyenne : 15 jours\nFaible : 30 jours",
  },
  'complaint.sensitive': {
    title: 'Plainte sensible',
    text: "Violences basées sur le genre, exploitation ou harcèlement sexuels, fraude et corruption. Seuls l'administrateur, le coordinateur et la personne assignée les voient, et elles n'apparaissent pas dans le journal d'activité. Délai : 7 jours maximum.",
  },
  'complaint.channel': {
    title: 'Canal de réception',
    text: "Comment la plainte est arrivée (téléphone, en personne, réunion communautaire, boîte à suggestions…). Utile pour savoir quels canaux les gens utilisent vraiment.",
  },
  'complaint.dueDate': {
    title: 'Délai de réponse',
    text: "La date limite pour répondre au plaignant, calculée selon la gravité à partir de la date de réception.",
  },
  'complaint.overdue': {
    title: 'En retard',
    text: "Les plaintes encore ouvertes dont la date limite de réponse est dépassée.",
  },
  'complaint.avgDelay': {
    title: 'Délai moyen',
    text: "Le nombre moyen de jours entre la réception d'une plainte et sa résolution.",
  },
  'complaint.onTime': {
    title: 'Réponses dans les délais',
    text: "La part des plaintes résolues avant leur date limite. Les bailleurs suivent souvent cet indicateur.",
  },
  'complaint.toProcess': {
    title: 'À traiter',
    text: 'Les plaintes reçues ou en traitement, pas encore résolues ni rejetées.',
  },
  'complaint.statuses': {
    title: 'Statuts',
    text: "Reçue → En traitement → Résolue ou Rejetée → Clôturée.\nPour résoudre ou rejeter, il faut écrire la réponse donnée au plaignant. On clôture une fois le plaignant informé.",
  },
  'complaint.internalNote': {
    title: 'Note interne',
    text: "Visible uniquement par l'équipe. Le plaignant ne la voit jamais sur sa page de suivi.",
  },
  'complaint.publicForm': {
    title: 'Formulaire public',
    text: "Une page où les bénéficiaires déposent eux-mêmes une plainte, sans compte, et anonymement s'ils le veulent. Ils reçoivent un numéro pour suivre la réponse. Partagez le lien ou imprimez le QR code.",
  },
  'complaint.reference': {
    title: 'Numéro de suivi',
    text: "Le code (PL-…) donné au plaignant. Avec lui, il voit où en est sa demande et lit la réponse, sans voir les notes internes.",
  },
  'complaint.attachment': {
    title: 'Rattachement',
    text: "Le plan d'action ou l'activité concernés. Cela permet de voir quelles activités suscitent le plus de plaintes.",
  },

  /* ── Participants ─────────────────────────────────────────────────── */
  'participant.origin': {
    title: 'Lieu de provenance',
    text: "La localité d'où vient le participant (commune, village, ville). Utile pour vérifier que toutes les zones sont représentées.",
  },
  'participant.structure': {
    title: 'Structure',
    text: "L'organisation que représente le participant : mairie, service technique, ONG, association, groupement…",
  },

  /* ── Passation de marchés ─────────────────────────────────────────── */
  'passation.ppm': {
    title: 'PPM (Plan de Passation des Marchés)',
    text: "La liste des achats prévus dans l'année : quoi acheter, pour combien, avec quelle méthode et à quel trimestre. Souvent exigée par les bailleurs.",
  },
  'passation.demande': {
    title: "Demande d'achat",
    text: "Le besoin exprimé par un service (ex. « 10 ordinateurs »), avec sa justification. Une fois approuvée, elle peut lancer une procédure.",
  },
  'passation.procedure': {
    title: 'Procédure de passation',
    text: "La mise en concurrence pour choisir un fournisseur : publication, dépôt des offres, évaluation, puis attribution.",
  },
  'passation.methode': {
    title: 'Méthode de passation',
    text: "La façon de choisir le fournisseur, selon le montant et l'urgence :\nAchat direct ou cotation : petits montants\nConsultation restreinte : quelques fournisseurs invités\nAppel d'offres ouvert : tout le monde peut répondre\nManifestation d'intérêt, sélection de consultant : prestations intellectuelles",
  },
  'passation.infructueuse': {
    title: 'Infructueuse',
    text: "Aucune offre valable n'a été reçue : la procédure doit être relancée.",
  },
  'passation.soumission': {
    title: 'Soumission',
    text: "L'offre déposée par un fournisseur en réponse à une procédure (prix et proposition technique).",
  },
  'passation.livrable': {
    title: 'Livrables',
    text: 'Ce que le fournisseur doit remettre (biens, rapport, travaux). On les réceptionne avant de payer.',
  },
  'passation.avenant': {
    title: 'Avenant',
    text: "Une modification signée du contrat (montant, délai ou contenu). Le montant révisé tient compte des avenants.",
  },
  'passation.blacklist': {
    title: 'Blacklister',
    text: "Exclure ce fournisseur des futurs marchés (fraude, travail non livré…). Le motif est conservé.",
  },
  'passation.trimestre': {
    title: 'Trimestre prévu',
    text: "La période où l'achat doit être lancé : T1 = janvier-mars, T2 = avril-juin, T3 = juillet-septembre, T4 = octobre-décembre.",
  },
  'passation.ligneBudgetaire': {
    title: 'Ligne budgétaire',
    text: "Le poste du budget sur lequel la dépense sera imputée (ex. « 2.3 Équipements »).",
  },

  /* ── Capitalisation et recommandations ───────────────────────────── */
  'capi.types': {
    title: 'Types de fiche',
    text: "Bonne pratique : une façon de faire qui a marché et peut être reprise.\nRécit de changement : l'histoire d'une personne ou d'une communauté dont la situation a changé grâce au projet.\nGuide : un mode d'emploi pas à pas.",
  },
  'capi.lessons': {
    title: 'Leçons apprises',
    text: "Ce que vous feriez autrement la prochaine fois, ou le conseil à donner à une autre équipe.",
  },
  'reco.source': {
    title: 'Source',
    text: "D'où vient la recommandation : audit, mission de supervision, visite de terrain, évaluation…",
  },
  'reco.validator': {
    title: 'Validateur',
    text: "La personne chargée de confirmer que la recommandation a bien été appliquée.",
  },
} satisfies Record<string, GlossaryEntry>;

export type GlossaryKey = keyof typeof GLOSSARY;

/** Explication du module affichée à côté du titre, selon l'adresse de la page. */
const MODULE_BY_PATH: [RegExp, GlossaryKey][] = [
  [/^\/dashboard$/, 'module.dashboard'],
  [/^\/plans$/, 'module.plans'],
  [/^\/activities$/, 'module.activities'],
  [/^\/validations$/, 'module.validations'],
  [/^\/recommendations$/, 'module.recommendations'],
  [/^\/indicators$/, 'module.indicators'],
  [/^\/participants$/, 'module.participants'],
  [/^\/plaintes$/, 'module.plaintes'],
  [/^\/capitalisation$/, 'module.capitalisation'],
  [/^\/planification$/, 'module.planification'],
  [/^\/planification\/results-matrix$/, 'plan.resultsMatrix'],
  [/^\/documents$/, 'module.documents'],
  [/^\/passation(\/dashboard)?$/, 'module.passation'],
  [/^\/passation\/ppm$/, 'passation.ppm'],
  [/^\/passation\/demandes$/, 'passation.demande'],
  [/^\/passation\/procedures$/, 'passation.procedure'],
  [/^\/budgets$/, 'module.budgets'],
  [/^\/reports$/, 'module.reports'],
  [/^\/dashboards\/territorial$/, 'module.territorial'],
  [/^\/messagerie$/, 'module.messagerie'],
];

export function moduleInfoFor(pathname: string | null): GlossaryKey | undefined {
  if (!pathname) return undefined;
  return MODULE_BY_PATH.find(([re]) => re.test(pathname))?.[1];
}
