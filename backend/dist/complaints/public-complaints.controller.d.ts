import { ComplaintsService } from './complaints.service';
import { PublicComplaintDto } from './dto/complaint.dto';
export declare class PublicComplaintsController {
    private readonly complaints;
    constructor(complaints: ComplaintsService);
    track(reference: string): Promise<{
        reference: string;
        organizationName: string;
        type: string;
        typeLabel: "Plainte" | "Réclamation" | "Feedback" | "Suggestion";
        status: string;
        statusLabel: "Rejetée" | "Reçue" | "En traitement" | "Résolue" | "Clôturée";
        receivedAt: Date;
        lastUpdate: Date;
        response: string | null;
        respondedAt: Date | null;
    }>;
    form(organizationId: string): Promise<{
        organization: {
            name: string;
            logoUrl: string | null;
            brandColor: string | null;
        };
        types: {
            readonly PLAINTE: "Plainte";
            readonly RECLAMATION: "Réclamation";
            readonly FEEDBACK: "Feedback";
            readonly SUGGESTION: "Suggestion";
        };
        categories: {
            [k: string]: "Ciblage / sélection des bénéficiaires" | "Qualité des services ou des travaux" | "Retards ou non-réalisation" | "Comportement du personnel" | "Foncier / indemnisation" | "Environnement, santé et sécurité" | "Paiements / per diem" | "Violences basées sur le genre, exploitation ou harcèlement sexuels" | "Fraude ou corruption" | "Autre";
        };
    }>;
    submit(organizationId: string, dto: PublicComplaintDto): Promise<{
        reference: string;
        organizationName: string;
    }>;
}
